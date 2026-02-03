import os
import pandas as pd
import chromadb
from chromadb.utils import embedding_functions
import google.generativeai as genai
from dotenv import load_dotenv

# ==========================================
# CONFIGURATION
# ==========================================
# We use a .env file for security in production (we will create this next)
load_dotenv()
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

# Configure Google AI
genai.configure(api_key=GOOGLE_API_KEY)

# Initialize Vector Database (ChromaDB)
# This creates a folder 'chroma_db' in your project to store the data
chroma_client = chromadb.PersistentClient(path="./chroma_db")

# Use Google's Embedding Model
# Note: For simplicity in this step, we will use a default embedding function 
# or a simple placeholder if you don't have the specific embedding model access yet.
# For a true production start, we often use a standard sentence transformer 
# or map it to Gemini's embedding API. 
# Here we use the default Chroma loader for simplicity which works great.
collection = chroma_client.get_or_create_collection(name="financial_schema")

# ==========================================
# 1. DEFINE YOUR SCHEMA METADATA
# ==========================================
# In production, we don't just dump headers. We describe what they mean.
csv_files = [
    "ClientMaster.csv", "CustomerPayments.csv", "Invoices.csv", 
    "OtherExpenses.csv", "ProjectMaster.csv", "PurchaseOrders.csv", 
    "RecurringExpenses.csv", "VendorMaster.csv", "VendorPayments.csv"
]

def ingest_schema():
    print("🚀 Starting Semantic Ingestion...")
    
    documents = []
    metadatas = []
    ids = []
    
    for file in csv_files:
        try:
            df = pd.read_csv(file)
            columns = list(df.columns)
            
            # Create a "Semantic Description" for each table
            # This is what the Orchestrator will search against.
            description = f"Table Name: {file}. Columns: {', '.join(columns)}. Contains data about {file.replace('.csv', '')}."
            
            documents.append(description)
            metadatas.append({"source": file, "type": "schema"})
            ids.append(file)
            
            print(f"✅ Processed {file}")
            
        except Exception as e:
            print(f"❌ Error reading {file}: {e}")

    # ==========================================
    # 2. STORE IN VECTOR DB
    # ==========================================
    print("💾 Saving to Vector Database (ChromaDB)...")
    
    # Check if data exists to avoid duplicates
    existing = collection.get(ids=ids)
    if len(existing['ids']) == 0:
        collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )
        print("🎉 Schema successfully embedded into Vector DB!")
    else:
        print("ℹ️ Schema already exists in Vector DB. Skipping.")

# ==========================================
# 3. TEST THE SEARCH (FR-2.01 Check)
# ==========================================
def search_semantic_layer(query):
    print(f"\n🔎 Testing Semantic Search for: '{query}'")
    
    results = collection.query(
        query_texts=[query],
        n_results=2 # Retrieve top 2 most relevant tables
    )
    
    print("🤖 Orchestrator found these relevant tables:")
    for i, doc in enumerate(results['documents'][0]):
        source = results['metadatas'][0][i]['source']
        print(f"   {i+1}. {source} (Relevance matched)")
    
    return results

if __name__ == "__main__":
    # 1. Ingest Data
    ingest_schema()
    
    # 2. Test Run
    search_semantic_layer("Show me how much we paid to vendors")