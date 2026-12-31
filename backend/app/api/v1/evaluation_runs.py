
import asyncio
from time import perf_counter
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db

from app.models import (
    AIModel,
    Dataset,
    EvaluationRun,
    Experiment,
    EvaluationResult,
    Trace,
)

from app.services.evaluation_engine import execute_evaluation

from app.services.gemini_service import (
    generate_gemini_response,
    GEMINI_MODEL,
)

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
    experiment = (
        db.query(Experiment)
        .filter(Experiment.id == payload.experiment_id)
        .first()
    )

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
    return (
        db.query(EvaluationRun)
        .order_by(EvaluationRun.created_at.desc())
        .all()
    )


# --------------------------------------------------
# GET ALL TRACES ACROSS EVALUATION RUNS
# IMPORTANT: Keep this above /{run_id}
# --------------------------------------------------

@router.get("/traces")
def get_all_traces(
    db: Session = Depends(get_db),
):
    traces = (
        db.query(Trace, EvaluationRun)
        .join(
            EvaluationRun,
            Trace.run_id == EvaluationRun.id,
        )
        .order_by(Trace.created_at.desc())
        .all()
    )

    return [
        {
            "id": str(trace.id),
            "run_id": str(trace.run_id),
            "run_name": run.name,
            "run_status": run.status,
            "trace_type": trace.trace_type,
            "input_data": trace.input_data or {},
            "output_data": trace.output_data or {},
            "latency_ms": trace.latency_ms,
            "error": trace.error,
            "created_at": trace.created_at,
        }
        for trace, run in traces
    ]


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
    evaluation_run = (
        db.query(EvaluationRun)
        .filter(EvaluationRun.id == run_id)
        .first()
    )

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
    evaluation_run = (
        db.query(EvaluationRun)
        .filter(EvaluationRun.id == run_id)
        .first()
    )

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found",
        )

    updates = payload.model_dump(exclude_unset=True)

    if "status" in updates:
        requested_status = updates["status"]
        current_status = evaluation_run.status

        allowed_statuses = {
            "pending",
            "running",
            "completed",
            "failed",
            "cancelled",
        }

        if requested_status not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid evaluation run status.",
            )

        if requested_status == current_status:
            updates.pop("status")

        elif (
            current_status == "pending"
            and requested_status == "cancelled"
        ):
            evaluation_run.status = "cancelled"
            evaluation_run.completed_at = datetime.now(
                timezone.utc
            )

            updates.pop("status")

        else:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Cannot manually change evaluation run "
                    f"status from '{current_status}' to "
                    f"'{requested_status}'. "
                    "Only pending runs can be cancelled manually."
                ),
            )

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
    evaluation_run = (
        db.query(EvaluationRun)
        .filter(EvaluationRun.id == run_id)
        .first()
    )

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
# EXECUTE MANUAL EVALUATION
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

    except Exception as exc:
        print(f"Evaluation execution failed: {exc}")

        raise HTTPException(
            status_code=500,
            detail=(
                "Evaluation execution failed. "
                "Check backend logs."
            ),
        )


# --------------------------------------------------
# EXECUTE LIVE GEMINI EVALUATION
# --------------------------------------------------

@router.post("/{run_id}/execute-gemini")
async def execute_gemini_evaluation(
    run_id: UUID,
    db: Session = Depends(get_db),
):
    evaluation_run = (
        db.query(EvaluationRun)
        .filter(EvaluationRun.id == run_id)
        .first()
    )

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found.",
        )

    if evaluation_run.status in {
        "running",
        "completed",
        "cancelled",
    }:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot execute a run with status "
                f"'{evaluation_run.status}'."
            ),
        )

    experiment = (
        db.query(Experiment)
        .filter(
            Experiment.id == evaluation_run.experiment_id
        )
        .first()
    )

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found.",
        )

    configuration = experiment.configuration or {}

    model_id = configuration.get("model_id")
    dataset_id = configuration.get("dataset_id")

    if not model_id or not dataset_id:
        raise HTTPException(
            status_code=400,
            detail=(
                "Experiment configuration must contain "
                "model_id and dataset_id."
            ),
        )

    try:
        model_uuid = UUID(str(model_id))
        dataset_uuid = UUID(str(dataset_id))

    except (ValueError, TypeError):
        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid model_id or dataset_id "
                "in experiment configuration."
            ),
        )

    model = (
        db.query(AIModel)
        .filter(AIModel.id == model_uuid)
        .first()
    )

    if not model:
        raise HTTPException(
            status_code=404,
            detail="Configured AI model not found.",
        )

    if (
        model.provider.strip().lower() != "google"
        or model.model_identifier != GEMINI_MODEL
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "This endpoint requires the configured "
                "Google Gemini model."
            ),
        )

    dataset = (
        db.query(Dataset)
        .filter(Dataset.id == dataset_uuid)
        .first()
    )

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Configured dataset not found.",
        )

    if dataset.project_id != experiment.project_id:
        raise HTTPException(
            status_code=400,
            detail=(
                "The configured dataset and experiment "
                "must belong to the same project."
            ),
        )

    records = (dataset.data or {}).get("records", [])

    if not isinstance(records, list) or not records:
        raise HTTPException(
            status_code=400,
            detail="Dataset contains no valid evaluation records.",
        )

    for index, record in enumerate(records):
        if not isinstance(record, dict):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid dataset record at index {index}.",
            )

        prompt = record.get("input")
        expected_output = record.get("expected_output")

        if not isinstance(prompt, str) or not prompt.strip():
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Dataset record {index + 1} "
                    "has an invalid input."
                ),
            )

        if (
            not isinstance(expected_output, str)
            or not expected_output.strip()
        ):
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Dataset record {index + 1} "
                    "has an invalid expected_output."
                ),
            )

    # Generate Gemini responses and measure individual latency.

    model_outputs = []
    generation_latencies_ms = []

    try:
        for index, record in enumerate(records):

            print(
                f"Generating Gemini response "
                f"{index + 1}/{len(records)}..."
            )

            start_time = perf_counter()

            response = await asyncio.to_thread(
                generate_gemini_response,
                record["input"],
            )

            latency_ms = (
                perf_counter() - start_time
            ) * 1000

            if not isinstance(response, str) or not response.strip():
                raise RuntimeError(
                    f"Gemini returned an empty response "
                    f"for record {index + 1}."
                )

            model_outputs.append(response.strip())
            generation_latencies_ms.append(
                round(latency_ms, 2)
            )

        print(
            f"Successfully generated "
            f"{len(model_outputs)} Gemini responses."
        )

    except Exception as exc:
        print(f"Gemini API generation error: {exc}")

        raise HTTPException(
            status_code=502,
            detail=(
                "Gemini response generation failed. "
                "Check the backend terminal. "
                "The evaluation engine was not executed."
            ),
        )

    # Execute semantic and lexical evaluation.

    try:
        result = execute_evaluation(
            db=db,
            run_id=run_id,
            model_outputs=model_outputs,
            generation_latencies_ms=generation_latencies_ms,
        )

        await invalidate_analytics_cache()

        return {
            "message": (
                "Live Gemini evaluation completed successfully."
            ),
            "generation_mode": "live_gemini_api",
            "provider": model.provider,
            "model": model.model_identifier,
            "dataset": dataset.name,
            "responses_generated": len(model_outputs),
            "generation_latencies_ms": generation_latencies_ms,
            "evaluation": result,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        print(f"Gemini evaluation execution error: {exc}")

        raise HTTPException(
            status_code=500,
            detail=(
                "Gemini responses were generated, "
                "but evaluation execution failed. "
                "Check backend logs."
            ),
        )


# --------------------------------------------------
# GET EVALUATION RESULTS AND TRACES FOR ONE RUN
# --------------------------------------------------

@router.get("/{run_id}/results")
def get_evaluation_run_results(
    run_id: UUID,
    db: Session = Depends(get_db),
):
    evaluation_run = (
        db.query(EvaluationRun)
        .filter(EvaluationRun.id == run_id)
        .first()
    )

    if not evaluation_run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found",
        )

    results = (
        db.query(EvaluationResult)
        .filter(EvaluationResult.run_id == run_id)
        .order_by(EvaluationResult.created_at.asc())
        .all()
    )

    traces = (
        db.query(Trace)
        .filter(Trace.run_id == run_id)
        .order_by(Trace.created_at.asc())
        .all()
    )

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
