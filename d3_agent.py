# d3_agent.py
import google.generativeai as genai
import json
import os
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

model = genai.GenerativeModel('gemini-1.5-flash')

def get_d3_visualization_config(user_question, sql_query, columns_preview):
    """
    Decides the visualization strategy with STRICT rules for Financial KPIs.
    """
    q_lower = user_question.lower()
    
    # --- 1. LIQUIDITY & SOLVENCY RULES (Priority) ---
    
    # RULE A: Ratios -> GAUGES 🌡️
    # We check for these EXACT phrases to force a Gauge.
    gauge_keywords = [
        "current ratio", "quick ratio", "acid test", 
        "cash ratio", "working capital ratio", "solvency", "margin"
    ]
    if any(kw in q_lower for kw in gauge_keywords):
        return {
            "type": "gauge",
            "title": "Liquidity Health Score",
            "prefix": "x", 
            "suffix": ""   
        }

    # RULE B: Survival / Runway -> BIG NUMBER 💳
    if any(x in q_lower for x in ["survive", "survival", "days left", "runway", "defensive interval"]):
        return {
            "type": "big_number",
            "title": "Survival Runway (Days)",
            "prefix": "",
            "suffix": " Days"
        }

    # RULE C: Working Capital -> WATERFALL 🌊
    if "working capital" in q_lower and "ratio" not in q_lower:
        return {
            "type": "waterfall",
            "title": "Net Working Capital Breakdown",
            "prefix": "$",
            "color_scheme": "green_red"
        }

    # --- 2. STANDARD RULES ---
    
    if "cash flow" in q_lower or "waterfall" in q_lower or "net profit" in q_lower:
        return { "type": "waterfall", "title": "Cash Flow Analysis", "prefix": "$" }
        
    if "breakdown" in q_lower or "concentration" in q_lower or "distribution" in q_lower:
        return { "type": "treemap" if "expense" in q_lower else "donut", "title": "Composition Breakdown", "prefix": "$" }
        
    if "trend" in q_lower or "growth" in q_lower or "over time" in q_lower:
        return { "type": "area", "title": "Historical Trend", "prefix": "$" }

    if "vs" in q_lower or "correlation" in q_lower or "scatter" in q_lower:
        return { "type": "scatter", "title": "Correlation Analysis", "prefix": "$" }
        
    if "gauge" in q_lower or "utilization" in q_lower:
        return { "type": "gauge", "title": "KPI Performance", "prefix": "%" }

    # Fallback AI Decision
    system_prompt = f"""
    You are a Data Viz Expert. Select the best D3 chart.
    User Question: "{user_question}"
    Columns: {columns_preview}
    
    OPTIONS: 'bar', 'big_number'.
    
    OUTPUT JSON: {{ "type": "...", "title": "...", "prefix": "$" }}
    """
    
    try:
        response = model.generate_content(system_prompt)
        clean_json = response.text.replace("```json", "").replace("```", "").strip()
        return json.loads(clean_json)
    except:
        return {"type": "bar", "title": "Data Analysis", "prefix": ""}