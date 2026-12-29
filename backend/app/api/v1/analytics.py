import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Project,
    AIModel,
    Dataset,
    Experiment,
    EvaluationRun,
    EvaluationResult,
    SafetyTest,
    SafetyTestRun,
    Trace,
)
from app.redis_client import redis_client


router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Analytics"],
)

CACHE_TTL = 60


async def invalidate_analytics_cache():
    """Remove analytics caches after data changes."""
    if redis_client is None:
        return

    try:
        async for key in redis_client.scan_iter(
            match="verimetrix:analytics:*"
        ):
            await redis_client.delete(key)
    except Exception:
        pass


@router.get("/overview")
async def get_analytics_overview(
    project_id: UUID | None = Query(default=None),
    db: Session = Depends(get_db),
):
    """Return platform analytics, optionally filtered by project."""

    cache_key = (
        f"verimetrix:analytics:overview:{project_id or 'all'}"
    )

    if redis_client is not None:
        try:
            cached = await redis_client.get(cache_key)
            if cached is not None:
                return json.loads(cached)
        except Exception:
            pass

    if project_id is not None:
        project = db.query(Project).filter(
            Project.id == project_id
        ).first()

        if not project:
            raise HTTPException(
                status_code=404,
                detail="Project not found",
            )

    def count_query(query):
        return query.scalar() or 0

    # --------------------------------------------------
    # PROJECT AND RESOURCE COUNTS
    # --------------------------------------------------

    projects_query = db.query(func.count(Project.id))
    models_query = db.query(func.count(AIModel.id))
    datasets_query = db.query(func.count(Dataset.id))
    experiments_query = db.query(func.count(Experiment.id))

    if project_id is not None:
        projects_query = projects_query.filter(
            Project.id == project_id
        )
        models_query = models_query.filter(
            AIModel.project_id == project_id
        )
        datasets_query = datasets_query.filter(
            Dataset.project_id == project_id
        )
        experiments_query = experiments_query.filter(
            Experiment.project_id == project_id
        )

    # --------------------------------------------------
    # EVALUATION RUNS
    # --------------------------------------------------

    runs_query = db.query(func.count(EvaluationRun.id))
    run_status_query = db.query(
        EvaluationRun.status,
        func.count(EvaluationRun.id),
    )

    if project_id is not None:
        runs_query = runs_query.join(
            Experiment,
            EvaluationRun.experiment_id == Experiment.id,
        ).filter(Experiment.project_id == project_id)

        run_status_query = run_status_query.join(
            Experiment,
            EvaluationRun.experiment_id == Experiment.id,
        ).filter(Experiment.project_id == project_id)

    total_runs = count_query(runs_query)
    run_statuses = {
        str(status): count
        for status, count in run_status_query.group_by(
            EvaluationRun.status
        ).all()
    }

    # --------------------------------------------------
    # EVALUATION METRICS
    # --------------------------------------------------

    metrics_query = db.query(
        EvaluationResult.metric_name,
        func.avg(EvaluationResult.score),
        func.count(EvaluationResult.id),
    )

    if project_id is not None:
        metrics_query = (
            metrics_query
            .join(
                EvaluationRun,
                EvaluationResult.run_id == EvaluationRun.id,
            )
            .join(
                Experiment,
                EvaluationRun.experiment_id == Experiment.id,
            )
            .filter(Experiment.project_id == project_id)
        )

    metric_rows = metrics_query.group_by(
        EvaluationResult.metric_name
    ).all()

    metrics = {
        name: {
            "average_score": (
                round(float(average), 4)
                if average is not None else None
            ),
            "result_count": count,
        }
        for name, average, count in metric_rows
    }

    # --------------------------------------------------
    # SAFETY ANALYTICS
    # --------------------------------------------------

    safety_tests_query = db.query(
        func.count(SafetyTest.id)
    )
    safety_runs_query = db.query(
        func.count(SafetyTestRun.id)
    )
    verdict_query = db.query(
        SafetyTestRun.verdict,
        func.count(SafetyTestRun.id),
    )

    if project_id is not None:
        safety_tests_query = safety_tests_query.filter(
            SafetyTest.project_id == project_id
        )

        safety_runs_query = (
            safety_runs_query
            .join(
                SafetyTest,
                SafetyTestRun.safety_test_id == SafetyTest.id,
            )
            .filter(SafetyTest.project_id == project_id)
        )

        verdict_query = (
            verdict_query
            .join(
                SafetyTest,
                SafetyTestRun.safety_test_id == SafetyTest.id,
            )
            .filter(SafetyTest.project_id == project_id)
        )

    total_safety_tests = count_query(safety_tests_query)
    total_safety_executions = count_query(safety_runs_query)

    verdicts = {
        str(verdict): count
        for verdict, count in verdict_query.group_by(
            SafetyTestRun.verdict
        ).all()
    }

    # --------------------------------------------------
    # TRACE ANALYTICS
    # --------------------------------------------------

    traces_query = db.query(
        func.count(Trace.id)
    )
    latency_query = db.query(
        func.avg(Trace.latency_ms)
    ).filter(Trace.latency_ms.isnot(None))

    if project_id is not None:
        traces_query = (
            traces_query
            .join(
                EvaluationRun,
                Trace.run_id == EvaluationRun.id,
            )
            .join(
                Experiment,
                EvaluationRun.experiment_id == Experiment.id,
            )
            .filter(Experiment.project_id == project_id)
        )

        latency_query = (
            latency_query
            .join(
                EvaluationRun,
                Trace.run_id == EvaluationRun.id,
            )
            .join(
                Experiment,
                EvaluationRun.experiment_id == Experiment.id,
            )
            .filter(Experiment.project_id == project_id)
        )

    total_traces = count_query(traces_query)
    average_latency = latency_query.scalar()

    # --------------------------------------------------
    # RESPONSE
    # --------------------------------------------------

    response = {
        "scope": {
            "project_id": (
                str(project_id) if project_id else None
            ),
        },
        "resources": {
            "projects": count_query(projects_query),
            "models": count_query(models_query),
            "datasets": count_query(datasets_query),
            "experiments": count_query(experiments_query),
        },
        "evaluations": {
            "total_runs": total_runs,
            "run_statuses": run_statuses,
            "metrics": metrics,
        },
        "safety": {
            "total_tests": total_safety_tests,
            "total_executions": total_safety_executions,
            "verdicts": verdicts,
        },
        "observability": {
            "total_traces": total_traces,
            "average_latency_ms": (
                round(float(average_latency), 2)
                if average_latency is not None else None
            ),
        },
        "cache": {
            "ttl_seconds": CACHE_TTL,
        },
    }

    if redis_client is not None:
        try:
            await redis_client.set(
                cache_key,
                json.dumps(response),
                ex=CACHE_TTL,
            )
        except Exception:
            pass

    return response
