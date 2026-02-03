import pandas as pd
import sqlite3
import os

# 1. Setup Database Name
db_name = "financial_data.db"
if os.path.exists(db_name):
    os.remove(db_name)  # Clean start to prevent duplicates
    print(f"Removed old {db_name}")

conn = sqlite3.connect(db_name)
cursor = conn.cursor()

# 2. List of CSVs and their Table Names
csv_files = {
    "ClientMaster.csv": "clients",
    "CustomerPayments.csv": "customer_payments",
    "Invoices.csv": "invoices",
    "OtherExpenses.csv": "other_expenses",
    "ProjectMaster.csv": "projects",
    "PurchaseOrders.csv": "purchase_orders",
    "RecurringExpenses.csv": "recurring_expenses",
    "VendorMaster.csv": "vendors",
    "VendorPayments.csv": "vendor_payments"
}

print("🚀 Starting Data Ingestion...")

# 3. Load each CSV into SQLite
for filename, table_name in csv_files.items():
    if os.path.exists(filename):
        try:
            # Read CSV
            df = pd.read_csv(filename)
            
            # Clean Column Names (Remove spaces to avoid SQL errors)
            df.columns = [c.strip().replace(" ", "") for c in df.columns]
            
            # --- DATA CLEANING (The Fix for the "Comma Bug") ---
            # Automatically find columns that might be money and fix them
            for col in df.columns:
                # Check if column name suggests money
                if 'Amount' in col or 'Price' in col or 'Cost' in col or 'Total' in col or 'Balance' in col:
                    # Check if it's currently text (has commas or symbols)
                    if df[col].dtype == 'object':
                        print(f"   ...Cleaning currency column: {col} in {filename}")
                        # Remove commas, dollar signs, and spaces
                        df[col] = df[col].astype(str).str.replace(',', '').str.replace('$', '').str.strip()
                        # Convert to number, turn errors (like 'nan') into 0
                        df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)

            # Write to SQL
            df.to_sql(table_name, conn, if_exists='replace', index=False)
            
            print(f"✅ Loaded {filename} -> Table: '{table_name}' ({len(df)} rows)")
            
        except Exception as e:
            print(f"❌ Error loading {filename}: {e}")
    else:
        print(f"⚠️ Warning: File {filename} not found.")

# 4. Verify Tables
print("\n📊 Verifying Tables in Database:")
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = cursor.fetchall()
for t in tables:
    print(f" - {t[0]}")

conn.close()
print(f"\n✨ Success! Database '{db_name}' is ready.")