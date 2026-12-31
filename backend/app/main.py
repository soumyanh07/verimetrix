from app.api.v1.release_gates import router as release_gates_router
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.redis_client import (
    check_redis_connection,
    close_redis_connection,
)

from app.database import check_database_connection

from app.api.v1.models import router as models_router
from app.api.v1.datasets import router as datasets_router
from app.api.v1.experiments import router as experiments_router
from app.api.v1.evaluation_runs import router as evaluation_runs_router
from app.api.v1.safety_tests import router as safety_tests_router
from app.api.v1.analytics import router as analytics_router
from app.api.projects import router as projects_router
from app.api.v1.model_comparison import router as model_comparison_router


# --------------------------------------------------
# APPLICATION LIFECYCLE
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manage application startup and shutdown.
    Redis is closed gracefully when the application stops.
    """
    yield

    await close_redis_connection()


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="VERIMETRIX API",
    description=(
        "AI Model Trust, Evaluation & Observability Platform"
    ),
    version="1.0.0",
    lifespan=lifespan,
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict before production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# ROOT ENDPOINT
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "project": "VERIMETRIX",
        "message": "AI Evaluation Platform is running",
        "status": "operational",
    }


# --------------------------------------------------
# GENERAL API HEALTH
# --------------------------------------------------

@app.get("/api/v1/health")
def health():
    return {
        "status": "healthy",
        "service": "VERIMETRIX API",
    }


# --------------------------------------------------
# POSTGRESQL DATABASE HEALTH
# --------------------------------------------------

@app.get("/api/v1/db-health")
def database_health():
    try:
        result = check_database_connection()

        return {
            "status": "connected",
            "database": "Neon PostgreSQL",
            "test_query": result,
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail=(
                "Database connection failed. "
                "Check backend configuration."
            ),
        )


# --------------------------------------------------
# REDIS HEALTH
# --------------------------------------------------

@app.get("/api/v1/redis-health")
async def redis_health():
    try:
        result = await check_redis_connection()

        return {
            "status": "connected",
            "service": "Redis",
            "ping": result,
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail=(
                "Redis connection unavailable. "
                "Check Redis configuration."
            ),
        )


# --------------------------------------------------
# API ROUTER REGISTRATION
# --------------------------------------------------

app.include_router(models_router)
app.include_router(datasets_router)
app.include_router(experiments_router)
app.include_router(evaluation_runs_router)
app.include_router(safety_tests_router)
app.include_router(analytics_router)
app.include_router(projects_router)
app.include_router(model_comparison_router)
app.include_router(release_gates_router)
