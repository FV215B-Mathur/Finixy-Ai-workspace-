import sqlite3

# Connect to database
conn = sqlite3.connect("financial_data.db")
cursor = conn.cursor()

# Get list of all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = cursor.fetchall()

print("📊 DATABASE SCHEMA REPORT")
print("=========================")

for table in tables:
    table_name = table[0]
    print(f"\n📂 Table: {table_name}")
    
    # Get columns for this table
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = cursor.fetchall()
    
    # Print columns
    col_names = [col[1] for col in columns]
    print(f"   └── Columns: {', '.join(col_names)}")

conn.close()