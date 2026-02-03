import os
import sqlite3
import pandas as pd
import numpy as np
import traceback
from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import google.generativeai as genai

# --- IMPORT AGENTS ---
from d3_agent import get_d3_visualization_config 
from kpi_manager import get_kpi_instructions

# ==========================================
# 1. CONFIGURATION
# ==========================================
load_dotenv()
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

# Use the stable model
model = genai.GenerativeModel('gemini-flash-latest')

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_NAME = "financial_data.db"

# ==========================================
# 2. DATABASE & CSV LOADER
# ==========================================
def init_db():
    conn = sqlite3.connect(DB_NAME)
    
    files_to_tables = {
        "ClientMaster.csv": "client_master",
        "CustomerPayments.csv": "customer_payments",
        "Invoices.csv": "invoices",
        "OtherExpenses.csv": "other_expenses",
        "ProjectMaster.csv": "project_master",
        "PurchaseOrders.csv": "purchase_orders",
        "RecurringExpenses.csv": "recurring_expenses",
        "VendorMaster.csv": "vendor_master",
        "VendorPayments.csv": "vendor_payments",
        "Inventory.csv": "inventory",
        "Liabilities.csv": "liabilities"
    }

    print("🔄 Checking Database Tables...")
    for csv_file, table_name in files_to_tables.items():
        if os.path.exists(csv_file):
            try:
                df = pd.read_csv(csv_file)
                df.columns = [c.strip().replace(" ", "") for c in df.columns]
                df.to_sql(table_name, conn, if_exists='replace', index=False)
                print(f"   ✅ Loaded {csv_file} -> '{table_name}' table")
            except Exception as e:
                print(f"   ⚠️ Error loading {csv_file}: {e}")
        else:
            print(f"   ❌ File not found: {csv_file} (Skipping)")
    
    conn.close()
    print("🚀 Database Ready!\n")

init_db()

# ==========================================
# 3. HELPER FUNCTIONS
# ==========================================
def execute_generated_python(code_str):
    header = "import pandas as pd\nimport sqlite3\nimport numpy as np\n"
    full_code = header + code_str
    execution_scope = {
        "pd": pd,
        "np": np,
        "sqlite3": sqlite3,
        "conn": sqlite3.connect(DB_NAME)
    }
    
    try:
        exec(full_code, execution_scope)
        if "final_data" in execution_scope:
            return execution_scope["final_data"]
        for var in ['ratio', 'result', 'value', 'answer', 'days']:
            if var in execution_scope and isinstance(execution_scope[var], (int, float)):
                return [{"label": "Result", "value": execution_scope[var]}]
        return {"error": "No 'final_data' variable found."}
    except Exception as e:
        return {"error": str(e), "traceback": traceback.format_exc()}

def get_table_schema_summary():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = cursor.fetchall()
    schema = ""
    for table in tables:
        t_name = table[0]
        cursor.execute(f"PRAGMA table_info({t_name})")
        cols = [col[1] for col in cursor.fetchall()]
        schema += f"- {t_name}: {', '.join(cols)}\n"
    conn.close()
    return schema

def generate_insights(question, data):
    """
    Asks AI to analyze the data and return 3 bullet points.
    """
    try:
        # Convert top 10 rows to string for context
        data_preview = str(data[:10])
        prompt = f"""
        User Question: "{question}"
        Data Results: {data_preview}
        
        Task: Provide 3 short, high-impact business insights based on this data.
        Format: HTML bullet points (<ul><li>...</li></ul>). Keep it brief.
        """
        response = model.generate_content(prompt)
        return response.text
    except Exception:
        return "<ul><li>No insights available for this dataset.</li></ul>"

# ==========================================
# 4. API ENDPOINTS
# ==========================================

class AnalysisRequest(BaseModel):
    question: str

class ExecuteRequest(BaseModel):
    sql: str
    viz_config: dict

@app.post("/analyze")
async def analyze_data(request: AnalysisRequest):
    print(f"📥 Received Question: {request.question}")
    
    schema_summary = get_table_schema_summary()
    kpi_context = get_kpi_instructions(request.question)
    
    # 1. Generate Python
    system_prompt = f"""
    You are a Lead Data Scientist. 
    USER QUESTION: "{request.question}"
    DATABASE: 'financial_data.db' (SQLite)
    SCHEMA: {schema_summary}
    {kpi_context}
    TASK: Write Python Pandas code. Assign result to `final_data`.
    OUTPUT: Only code.
    """

    try:
        response = model.generate_content(system_prompt)
        raw_text = response.text
        
        # Clean Code
        if "```python" in raw_text:
            clean_code = raw_text.split("```python")[1].split("```")[0].strip()
        elif "```" in raw_text:
            clean_code = raw_text.split("```")[1].split("```")[0].strip()
        else:
            clean_code = raw_text.strip()
            
        lines = clean_code.split('\n')
        code_lines = [line for line in lines if not line.lower().startswith(("here is", "note", "explanation", "import"))]
        final_code = "\n".join(code_lines)

        # 2. Execute Code
        data_result = execute_generated_python(final_code)
        
        if isinstance(data_result, dict) and "error" in data_result:
             raise Exception(data_result["error"])

        # 3. Generate Viz Config
        columns = list(data_result[0].keys()) if len(data_result) > 0 else []
        viz_config = get_d3_visualization_config(request.question, "Python Logic Used", columns)

        # 4. ✨ NEW: Generate Insights
        insights_html = generate_insights(request.question, data_result)
        
        return {
            "status": "success",
            "sql_query": final_code, 
            "viz_config": viz_config,
            "data": data_result,
            "insights": insights_html # <-- Sending this to Frontend
        }

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return {"status": "error", "detail": str(e)}

@app.post("/execute_sql")
async def execute_manual_code(request: ExecuteRequest):
    try:
        data_result = execute_generated_python(request.sql)
        if isinstance(data_result, dict) and "error" in data_result:
             raise Exception(data_result["error"])
        return { "status": "success", "data": data_result, "viz_config": request.viz_config }
    except Exception as e:
        return {"status": "error", "detail": str(e)}