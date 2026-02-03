import pandas as pd
import random
from datetime import datetime, timedelta

# --- 1. GENERATE INVENTORY (1000 Rows) ---
def generate_inventory(n=1000):
    categories = ['Electronics', 'Furniture', 'Software', 'Office Supplies', 'Raw Materials', 'Machinery']
    items = {
        'Electronics': ['Server', 'Laptop', 'Monitor', 'Projector', 'Tablet'],
        'Furniture': ['Desk', 'Chair', 'Cabinet', 'Bookshelf', 'Table'],
        'Software': ['OS License', 'Antivirus', 'Office Suite', 'Design Tool', 'ERP Module'],
        'Office Supplies': ['Paper Ream', 'Toner', 'Binder', 'Pen Box', 'Stapler'],
        'Raw Materials': ['Steel', 'Wood', 'Plastic', 'Glass', 'Copper'],
        'Machinery': ['Drill', 'Saw', 'Lathe', 'Press', 'Cutter']
    }
    
    data = []
    for i in range(n):
        cat = random.choice(categories)
        item_name = random.choice(items[cat])
        row = {
            "ItemID": f"INV{10000+i}",
            "ItemName": f"{item_name} - {random.randint(100, 999)}",
            "Category": cat,
            "ValueOnHands": round(random.uniform(500, 50000), 2),
            "LastUpdated": (datetime(2023, 1, 1) + timedelta(days=random.randint(0, 365))).strftime("%Y-%m-%d")
        }
        data.append(row)
    
    df = pd.DataFrame(data)
    df.to_csv("Inventory.csv", index=False)
    print(f"✅ Generated Inventory.csv with {n} rows.")

# --- 2. GENERATE LIABILITIES (1000 Rows) ---
def generate_liabilities(n=1000):
    types = ['Bank Loan', 'Accounts Payable', 'Wages Payable', 'Interest Payable', 'Tax Payable', 'Notes Payable']
    statuses = ['Active', 'Pending', 'Overdue']
    
    data = []
    for i in range(n):
        row = {
            "LiabilityID": f"LIA{20000+i}",
            "Type": random.choice(types),
            "Amount": round(random.uniform(1000, 500000), 2),
            "DueDate": (datetime(2024, 1, 1) + timedelta(days=random.randint(0, 365))).strftime("%Y-%m-%d"),
            "Status": random.choice(statuses)
        }
        data.append(row)

    df = pd.DataFrame(data)
    df.to_csv("Liabilities.csv", index=False)
    print(f"✅ Generated Liabilities.csv with {n} rows.")

# Run Generators
if __name__ == "__main__":
    generate_inventory()
    generate_liabilities()