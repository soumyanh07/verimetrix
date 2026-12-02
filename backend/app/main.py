
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="VERIMETRIX API",
    description="AI Model Trust, Evaluation & Observability Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict this before production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "project": "VERIMETRIX",
        "message": "AI Evaluation Platform is running",
        "status": "operational"
    }

@app.get("/api/v1/health")
def health():
    return {
        "status": "healthy",
        "service": "VERIMETRIX API"
    }
