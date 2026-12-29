
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    EvaluationRun,
    Experiment,
    EvaluationResult,
    Trace,
)
from app.services.evaluation_engine import execute_evaluation
from app.schemas import (
    EvaluationRunCreate,
    EvaluationRunUpdate,
    EvaluationRunResponse,
    EvaluationExecutionRequest,
    EvaluationResultResponse,
    EvaluationTraceResponse,
)
from app.api.v1.analytics import invalidate_analytics_cache


router = APIRouter(
    prefix="/api/v1/evaluation-runs",
    tags=["Evaluation Runs"],
)


# --------------------------------------------------
# CREATE EVALUATION RUN
# --------------------------------------------------

@router.post(
    "/",
    response_model=EvaluationRunResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_evaluation_run(
    payload: EvaluationRunCreate,
    db: Session = Depends(get_db),
):
    experiment = db.query(Experiment).filter(
        Experiment.id == payload.experiment_id
    ).first()

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    evaluation_run = EvaluationRun(
        experiment_id=payload.experiment_id,
        name=payload.name,
        configuration=payload.configuration,
        status="pending",
    )

    db.add(evaluation_run)
    db.commit()
    db.refresh(evaluation_run)

    await invalidate_analytics_cache()

    return evaluation_run


# --------------------------------------------------
# GET ALL EVALUATION RUNS
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[EvaluationRunResponse],
)
def get_evaluation_runs(
    db: Session = Depends(get_db),
):
    return db.query(EvaluationRun).order_by(
        EvaluationRun.created_at.desc()
    ).all()


# --------------------------------------------------
# GET INDIVIDUAL EVALUATION RUN
# --------------------------------------------------

@router.get(
    "/{run_id}",
    response_model=EvaluationRunResponse,
)
def get_evaluation_run(
    run_id: UUID,
    db: Session = Depends(get_db),
):
    evaluation_run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found",
        )

    return evaluation_run


# --------------------------------------------------
# UPDATE EVALUATION RUN
# --------------------------------------------------

@router.put(
    "/{run_id}",
    response_model=EvaluationRunResponse,
)
async def update_evaluation_run(
    run_id: UUID,
    payload: EvaluationRunUpdate,
    db: Session = Depends(get_db),
):
    evaluation_run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found",
        )

    updates = payload.model_dump(exclude_unset=True)

    if "status" in updates:
        allowed_statuses = {
            "pending",
            "running",
            "completed",
            "failed",
            "cancelled",
        }

        if updates["status"] not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid evaluation run status",
            )

        if (
            updates["status"] == "running"
            and not evaluation_run.started_at
        ):
            evaluation_run.started_at = datetime.now(timezone.utc)

        if updates["status"] in {
            "completed",
            "failed",
            "cancelled",
        }:
            evaluation_run.completed_at = datetime.now(timezone.utc)

    for field, value in updates.items():
        setattr(evaluation_run, field, value)

    db.commit()
    db.refresh(evaluation_run)

    await invalidate_analytics_cache()

    return evaluation_run


# --------------------------------------------------
# DELETE EVALUATION RUN
# --------------------------------------------------

@router.delete(
    "/{run_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_evaluation_run(
    run_id: UUID,
    db: Session = Depends(get_db),
):
    evaluation_run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found",
        )

    db.delete(evaluation_run)
    db.commit()

    await invalidate_analytics_cache()

    return None


# --------------------------------------------------
# EXECUTE EVALUATION
# --------------------------------------------------

@router.post("/{run_id}/execute")
async def run_evaluation(
    run_id: UUID,
    payload: EvaluationExecutionRequest,
    db: Session = Depends(get_db),
):
    try:
        result = execute_evaluation(
            db=db,
            run_id=run_id,
            model_outputs=payload.model_outputs,
        )

        await invalidate_analytics_cache()

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail=(
                "Evaluation execution failed. "
                "Check backend logs."
            ),
        )


# --------------------------------------------------
# GET EVALUATION RESULTS AND TRACES
# --------------------------------------------------

@router.get("/{run_id}/results")
def get_evaluation_run_results(
    run_id: UUID,
    db: Session = Depends(get_db),
):
    evaluation_run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found",
        )

    results = db.query(EvaluationResult).filter(
        EvaluationResult.run_id == run_id
    ).order_by(
        EvaluationResult.created_at.asc()
    ).all()

    traces = db.query(Trace).filter(
        Trace.run_id == run_id
    ).order_by(
        Trace.created_at.asc()
    ).all()

    return {
        "run": {
            "id": str(evaluation_run.id),
            "name": evaluation_run.name,
            "status": evaluation_run.status,
            "started_at": evaluation_run.started_at,
            "completed_at": evaluation_run.completed_at,
        },
        "metrics": [
            EvaluationResultResponse.model_validate(
                item
            ).model_dump(mode="json")
            for item in results
        ],
        "traces": [
            EvaluationTraceResponse.model_validate(
                item
            ).model_dump(mode="json")
            for item in traces
        ],
        "summary": {
            "metric_count": len(results),
            "trace_count": len(traces),
        },
    }
