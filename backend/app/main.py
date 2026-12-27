from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.models import router as models_router
from app.api.v1.datasets import router as datasets_router
from app.database import check_database_connection
from app.api.v1.experiments import router as experiments_router
from app.api.v1.evaluation_runs import router as evaluation_runs_router
from app.api.v1.safety_tests import router as safety_tests_router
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


@app.get("/api/v1/db-health")
def database_health():
    try:
        result = check_database_connection()

        return {
            "status": "connected",
            "database": "Neon PostgreSQL",
            "test_query": result
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check backend configuration."
        )

from app.api.projects import router as projects_router
app.include_router(models_router)
app.include_router(datasets_router)
app.include_router(experiments_router)
app.include_router(evaluation_runs_router)
app.include_router(safety_tests_router)
app.include_router(projects_router)
