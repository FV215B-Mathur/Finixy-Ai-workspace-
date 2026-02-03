# kpi_manager.py
# Maps User's "Business Terms" to "Python/Pandas Logic"

KPI_LIBRARY = {
    # LIQUIDITY & SOLVENCY
    "current_ratio": {
        "name": "Current Ratio",
        "keywords": ["current ratio", "solvency", "liquidity", "working capital ratio"],
        "formula": "Current Assets / Current Liabilities",
        "sql_hints": """
        1. Load 'inventory' and 'liabilities' tables.
        2. Calculate Current Assets = Sum(ValueOnHands) + (Cash is assumed 0 if not tracked).
        3. Calculate Current Liabilities = Sum(Amount) where Status='Pending' or 'Active'.
        4. Safe Division: ratio = assets / liabilities if liabilities > 0 else 0.
        5. CRITICAL: final_data = [{"label": "Current Ratio", "value": ratio}]
        """
    },
    "quick_ratio": {
        "name": "Quick Ratio",
        "keywords": ["quick ratio", "acid test"],
        "formula": "(Current Assets - Inventory) / Current Liabilities",
        "sql_hints": """
        1. Load 'inventory' and 'liabilities'.
        2. Assets = Sum(ValueOnHands). Inventory = Sum(ValueOnHands).
        3. Better Logic: Assume 'Invoices' (Unpaid) are also Assets.
        4. Load 'invoices'. UnpaidInvoices = Sum(InvoiceAmount) - Sum(Paid).
        5. Liabilities = Sum(Amount) from 'liabilities'.
        6. ratio = UnpaidInvoices / Liabilities.
        7. CRITICAL: final_data = [{"label": "Quick Ratio", "value": ratio}]
        """
    },
    "cash_ratio": {
        "name": "Cash Ratio",
        "keywords": ["cash ratio"],
        "formula": "Cash / Current Liabilities",
        "sql_hints": """
        1. Load 'customer_payments' (Cash In) and 'vendor_payments' (Cash Out).
        2. Cash = Sum(AmountReceived) - Sum(AmountPaid).
        3. Liabilities = Sum(Amount) from 'liabilities'.
        4. ratio = Cash / Liabilities.
        5. CRITICAL: final_data = [{"label": "Cash Ratio", "value": ratio}]
        """
    },
    "survival_days": {
        "name": "Survival Days (Runway)",
        "keywords": ["survive", "survival", "runway", "days left", "defensive interval"],
        "formula": "Cash / Daily Burn Rate",
        "sql_hints": """
        1. Calculate Cash (In - Out).
        2. Calculate Daily Burn: Sum(All Expenses) / 365.
        3. Days = Cash / Daily Burn.
        4. CRITICAL: final_data = [{"label": "Days", "value": int(Days)}]
        """
    },
    # EXISTING METRICS
    "net_working_capital": {
        "name": "Net Working Capital",
        "keywords": ["working capital", "nwc"],
        "formula": "Current Assets - Current Liabilities",
        "sql_hints": """
        1. Assets = Sum(Unpaid Invoices) + Sum(Inventory).
        2. Liabilities = Sum(Liabilities).
        3. final_data = [{'Label': 'Assets', 'Value': Assets}, {'Label': 'Liabilities', 'Value': -Liabilities}, {'Label': 'Net', 'Value': Assets-Liabilities}]
        """
    }
}

def get_kpi_instructions(user_question):
    user_question = user_question.lower()
    instructions = ""
    for key, data in KPI_LIBRARY.items():
        if any(kw in user_question for kw in data.get("keywords", [])):
            instructions += f"\n--- 💡 EXPERT LOGIC: {data['name']} ---\n{data['sql_hints']}\n"
    return instructions