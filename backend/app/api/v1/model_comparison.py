
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AIModel,
    Dataset,
    Experiment,
    EvaluationRun,
    EvaluationResult,
)


router = APIRouter(
    prefix="/api/v1/model-comparison",
    tags=["Model Comparison"],
)


class ModelComparisonRequest(BaseModel):
    dataset_id: UUID
    model_ids: list[UUID] = Field(min_length=2, max_length=10)


METRIC_NAMES = [
    "exact_match_rate",
    "mean_token_f1",
    "mean_jaccard_similarity",
]


@router.post("/compare")
def compare_models(
    request: ModelComparisonRequest,
    db: Session = Depends(get_db),
):
    """Compare the latest completed evaluation run for each model."""

    if len(set(request.model_ids)) != len(request.model_ids):
        raise HTTPException(
            status_code=400,
            detail="Duplicate model IDs are not allowed.",
        )

    dataset = (
        db.query(Dataset)
        .filter(Dataset.id == request.dataset_id)
        .first()
    )

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found.",
        )

    models = (
        db.query(AIModel)
        .filter(AIModel.id.in_(request.model_ids))
        .all()
    )

    model_map = {model.id: model for model in models}

    missing_models = [
        str(model_id)
        for model_id in request.model_ids
        if model_id not in model_map
    ]

    if missing_models:
        raise HTTPException(
            status_code=404,
            detail={
                "message": "One or more selected models were not found.",
                "missing_model_ids": missing_models,
            },
        )

    if any(
        model.project_id != dataset.project_id
        for model in models
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "All selected models and the dataset "
                "must belong to the same project."
            ),
        )

    # Find experiments associated with each selected model
    # and the selected dataset.
    experiments = (
        db.query(Experiment)
        .filter(Experiment.project_id == dataset.project_id)
        .all()
    )

    matching_experiments = {}

    for experiment in experiments:
        configuration = experiment.configuration or {}

        configured_model_id = configuration.get("model_id")
        configured_dataset_id = configuration.get("dataset_id")

        if not configured_model_id or not configured_dataset_id:
            continue

        if str(configured_dataset_id) != str(dataset.id):
            continue

        for model_id in request.model_ids:
            if str(configured_model_id) == str(model_id):
                matching_experiments.setdefault(
                    model_id, []
                ).append(experiment.id)

    all_experiment_ids = [
        experiment_id
        for ids in matching_experiments.values()
        for experiment_id in ids
    ]

    completed_runs = []

    if all_experiment_ids:
        completed_runs = (
            db.query(EvaluationRun)
            .filter(
                EvaluationRun.experiment_id.in_(all_experiment_ids),
                EvaluationRun.status == "completed",
            )
            .order_by(
                EvaluationRun.completed_at.desc(),
                EvaluationRun.created_at.desc(),
            )
            .all()
        )

    comparisons = []

    for model_id in request.model_ids:
        model = model_map[model_id]
        experiment_ids = matching_experiments.get(model_id, [])

        model_runs = [
            run
            for run in completed_runs
            if run.experiment_id in experiment_ids
        ]

        if not model_runs:
            comparisons.append({
                "model_id": str(model.id),
                "model_name": model.name,
                "provider": model.provider,
                "model_identifier": model.model_identifier,
                "has_completed_run": False,
                "message": (
                    "No completed evaluation run was found "
                    "for this model and dataset."
                ),
                "run": None,
                "records_evaluated": None,
                "metrics": None,
            })
            continue

        # Completed runs are already ordered newest first.
        latest_run = model_runs[0]

        results = (
            db.query(EvaluationResult)
            .filter(EvaluationResult.run_id == latest_run.id)
            .all()
        )

        # Ignore nullable scores instead of converting None to float.
        metric_scores = {}

        for result in results:
            if result.score is not None:
                metric_scores[result.metric_name] = round(
                    float(result.score) * 100, 2
                )

        record_counts = [
            (result.details or {}).get("records_evaluated")
            for result in results
            if (result.details or {}).get("records_evaluated") is not None
        ]

        comparisons.append({
            "model_id": str(model.id),
            "model_name": model.name,
            "provider": model.provider,
            "model_identifier": model.model_identifier,
            "has_completed_run": True,
            "run": {
                "id": str(latest_run.id),
                "name": latest_run.name,
                "status": latest_run.status,
                "completed_at": (
                    latest_run.completed_at.isoformat()
                    if latest_run.completed_at
                    else None
                ),
            },
            "records_evaluated": (
                max(record_counts) if record_counts else None
            ),
            "metrics": {
                metric_name: metric_scores.get(metric_name)
                for metric_name in METRIC_NAMES
            },
        })

    # Calculate the best-performing model for each metric.
    best_per_metric = {}

    for metric_name in METRIC_NAMES:
        available_scores = [
            {
                "model_id": comparison["model_id"],
                "model_name": comparison["model_name"],
                "score": comparison["metrics"][metric_name],
            }
            for comparison in comparisons
            if comparison["metrics"] is not None
            and comparison["metrics"][metric_name] is not None
        ]

        if not available_scores:
            best_per_metric[metric_name] = None
            continue

        highest_score = max(
            item["score"] for item in available_scores
        )

        winners = [
            {
                "model_id": item["model_id"],
                "model_name": item["model_name"],
            }
            for item in available_scores
            if item["score"] == highest_score
        ]

        best_per_metric[metric_name] = {
            "best_score": highest_score,
            "winners": winners,
        }

    return {
        "dataset": {
            "id": str(dataset.id),
            "name": dataset.name,
            "project_id": str(dataset.project_id),
        },
        "comparison_count": len(comparisons),
        "comparison_method": (
            "Latest completed evaluation run per selected model "
            "on the same dataset."
        ),
        "metric_interpretation": (
            "Scores are percentages derived from lexical metrics. "
            "They measure normalized exact matching and word overlap, "
            "not semantic correctness."
        ),
        "best_per_metric": best_per_metric,
        "comparisons": comparisons,
    }
