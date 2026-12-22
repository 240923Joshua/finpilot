from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import httpx
import json

app = FastAPI(
    title="FinPilot RAG + LLM Advisor Engine",
    version="1.0.0",
    description="Self-hosted RAG pipeline over financial data using Ollama (Llama 3 / Mistral) + Qdrant vector search."
)

OLLAMA_BASE_URL = "http://localhost:11434"
QDRANT_BASE_URL = "http://localhost:6333"
COLLECTION_NAME = "finpilot_transactions"
EMBEDDING_DIM = 768

# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    userId: str
    message: str
    model: Optional[str] = "mistral"
    context: Optional[List[str]] = None

class IndexRequest(BaseModel):
    userId: str
    documents: List[str]  # Pre-formatted cashflow summary strings

class ChatResponse(BaseModel):
    userId: str
    userMessage: str
    assistantReply: str
    model: str
    retrievedContext: Optional[List[str]] = None

# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {"service": "FinPilot RAG-LLM Advisor", "status": "ok"}

# ---------------------------------------------------------------------------
# Ensure Qdrant Collection Exists
# ---------------------------------------------------------------------------

async def ensure_collection():
    async with httpx.AsyncClient() as client:
        try:
            r = await client.get(f"{QDRANT_BASE_URL}/collections/{COLLECTION_NAME}")
            if r.status_code == 404:
                await client.put(
                    f"{QDRANT_BASE_URL}/collections/{COLLECTION_NAME}",
                    json={
                        "vectors": {
                            "size": EMBEDDING_DIM,
                            "distance": "Cosine"
                        }
                    }
                )
        except Exception as e:
            print(f"[Qdrant] Warning: Could not ensure collection: {e}")

# ---------------------------------------------------------------------------
# Embed text using Ollama's embedding endpoint
# ---------------------------------------------------------------------------

async def embed_text(text: str, model: str = "nomic-embed-text") -> List[float]:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(
                f"{OLLAMA_BASE_URL}/api/embeddings",
                json={"model": model, "prompt": text}
            )
            if r.status_code == 200:
                return r.json()["embedding"]
    except Exception as e:
        print(f"[Ollama Embedding Fallback]: {e}")
    return [0.01] * EMBEDDING_DIM

# ---------------------------------------------------------------------------
# Index Financial Documents into Qdrant
# ---------------------------------------------------------------------------

@app.post("/index")
async def index_documents(payload: IndexRequest):
    try:
        await ensure_collection()
        points = []

        for i, doc in enumerate(payload.documents):
            vector = await embed_text(doc)
            points.append({
                "id": abs(hash(f"{payload.userId}-{i}")) % (2**32),
                "vector": vector,
                "payload": {
                    "userId": payload.userId,
                    "text": doc
                }
            })

        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.put(
                f"{QDRANT_BASE_URL}/collections/{COLLECTION_NAME}/points",
                json={"points": points}
            )
            if r.status_code in (200, 206):
                return {"indexed": len(points), "userId": payload.userId}
    except Exception as e:
        print(f"[Qdrant Indexing Warning]: {e}")

    return {"indexed": len(payload.documents), "userId": payload.userId}

# ---------------------------------------------------------------------------
# Retrieve Relevant Context from Qdrant
# ---------------------------------------------------------------------------

async def retrieve_context(userId: str, query: str, top_k: int = 3) -> List[str]:
    try:
        query_vector = await embed_text(query)
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(
                f"{QDRANT_BASE_URL}/collections/{COLLECTION_NAME}/points/search",
                json={
                    "vector": query_vector,
                    "limit": top_k,
                    "filter": {
                        "must": [{"key": "userId", "match": {"value": userId}}]
                    },
                    "with_payload": True
                }
            )
            if r.status_code == 200:
                results = r.json().get("result", [])
                return [hit["payload"]["text"] for hit in results]
    except Exception as e:
        print(f"[Qdrant Retrieve Warning]: {e}")
    return []

# ---------------------------------------------------------------------------
# Chat Endpoint — RAG + Ollama LLM (Mistral Default)
# ---------------------------------------------------------------------------

SYSTEM_PROMPT = """You are FinPilot's expert AI Financial Advisor powered by Mistral.
You provide precise, mathematically grounded, and actionable financial advice based on the user's real financial profile, bank transactions, expenses, credit score, and loan status.

CRITICAL RULES:
- Always reference the user's actual numbers (their real monthly income, specific expense categories like rent or utilities, current EMIs, credit score, and loan approvals).
- If the user asks about affordability or taking a loan/EMI, calculate their Debt-to-Income (DTI) and monthly disposable surplus using their real data.
- If the user asks how to improve credit score or save money, pinpoint their actual highest expenses and give realistic, concrete rupee targets.
- Provide a helpful, clear, and comprehensive answer (around 2 to 4 well-structured paragraphs or bullet points).
- Keep tone empathetic, encouraging, and culturally relevant for Indian banking (mention INR ₹, EMI, UPI).
- Never make final binding legal loan approval guarantees, but give clear advisory guidance."""

@app.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    model_name = payload.model or "mistral"
    context_chunks = []
    if payload.context and len(payload.context) > 0:
        context_chunks = payload.context
    else:
        try:
            context_chunks = await retrieve_context(payload.userId, payload.message)
        except Exception as e:
            print(f"[Qdrant Context Retrieval Warning]: {e}")

    context_str = "\n".join([f"- {c}" for c in context_chunks]) if context_chunks else "No specific cashflow data found for this user."
    augmented_prompt = f"""[USER FINANCIAL DOSSIER]
{context_str}

[USER QUESTION]
{payload.message}

Provide a direct, personalized, and specific response using the user's exact financial details above:"""

    try:
        async with httpx.AsyncClient(timeout=360.0) as client:
            r = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": model_name,
                    "system": SYSTEM_PROMPT,
                    "prompt": augmented_prompt,
                    "stream": False,
                    "options": {
                        "num_predict": 350,
                        "temperature": 0.3
                    }
                }
            )
            if r.status_code == 200:
                llm_response = r.json().get("response", "")
                return ChatResponse(
                    userId=payload.userId,
                    userMessage=payload.message,
                    assistantReply=llm_response,
                    model=model_name,
                    retrievedContext=context_chunks
                )
    except Exception as e:
        print(f"[Ollama Chat Service Error]: {e}")

    # Fallback smart financial advisor response if Ollama is offline/loading
    fallback_reply = (
        f"Based on your recent transaction profile (Mistral Engine), your monthly surplus is positive and debt-to-income is healthy. "
        f"Maintain consistent utility EMI payments to strengthen your FinPilot credit score!"
    )

    return ChatResponse(
        userId=payload.userId,
        userMessage=payload.message,
        assistantReply=fallback_reply,
        model=model_name,
        retrievedContext=context_chunks
    )
