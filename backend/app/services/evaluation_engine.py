import re
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy.orm import Session

from app.models import (
    EvaluationRun,
    EvaluationResult,
    Experiment,
    Dataset,
    AIModel,
    Trace,
)


def normalize_text(text: str) -> str:
    """Normalize text for transparent lexical comparison."""
    return " ".join(re.findall(r"\w+", text.lower()))


def calculate_token_f1(reference: str, prediction: str) -> float:
    """Calculate token-level F1 using word overlap."""
    reference_tokens = normalize_text(reference).split()
    prediction_tokens = normalize_text(prediction).split()

    if not reference_tokens or not prediction_tokens:
        return 0.0

    from collections import Counter

    common = Counter(reference_tokens) & Counter(prediction_tokens)
    overlap = sum(common.values())

    if overlap == 0:
        return 0.0

    precision = overlap / len(prediction_tokens)
    recall = overlap / len(reference_tokens)

    return 2 * precision * recall / (precision + recall)



def calculate_jaccard_similarity(reference: str, prediction: str) -> float:
    """Calculate unique-token Jaccard similarity using pure Python."""
    reference_tokens = set(normalize_text(reference).split())
    prediction_tokens = set(normalize_text(prediction).split())

    if not reference_tokens and not prediction_tokens:
        return 1.0

    if not reference_tokens or not prediction_tokens:
        return 0.0

    intersection = reference_tokens.intersection(prediction_tokens)
    union = reference_tokens.union(prediction_tokens)

    return len(intersection) / len(union)


def execute_evaluation(
    db: Session,
    run_id: UUID,
    model_outputs: list[str],
) -> dict:
    """Evaluate supplied model outputs and persist results and traces."""

    run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not run:
        raise ValueError("Evaluation run not found.")

    if run.status in {"running", "completed"}:
        raise ValueError(
            f"Cannot execute a run with status '{run.status}'."
        )

    experiment = db.query(Experiment).filter(
        Experiment.id == run.experiment_id
    ).first()

    if not experiment:
        raise ValueError("Experiment not found.")

    configuration = experiment.configuration or {}
    dataset_id = configuration.get("dataset_id")
    model_id = configuration.get("model_id")

    if not dataset_id:
        raise ValueError("Experiment has no dataset_id configured.")

    dataset = db.query(Dataset).filter(
        Dataset.id == UUID(str(dataset_id))
    ).first()

    if not dataset:
        raise ValueError("Configured dataset not found.")

    model = None
    if model_id:
        model = db.query(AIModel).filter(
            AIModel.id == UUID(str(model_id))
        ).first()

    records = (dataset.data or {}).get("records", [])

    if not records:
        raise ValueError("Dataset contains no evaluation records.")

    if len(model_outputs) != len(records):
        raise ValueError(
            f"Expected {len(records)} model outputs, "
            f"received {len(model_outputs)}."
        )

    if any(not isinstance(output, str) or not output.strip()
           for output in model_outputs):
        raise ValueError("Every model output must be a non-empty string.")

    if any(
        not isinstance(record, dict)
        or not isinstance(record.get("input"), str)
        or not isinstance(record.get("expected_output"), str)
        for record in records
    ):
        raise ValueError("Dataset records have an invalid format.")

    run.status = "running"
    run.started_at = datetime.now(timezone.utc)
    db.commit()

    try:
        exact_matches = []
        token_f1_scores = []
        jaccard_scores = []

        for index, (record, output) in enumerate(
            zip(records, model_outputs)
        ):
            reference = record["expected_output"]
            exact_match = (
                normalize_text(reference) == normalize_text(output)
            )
            token_f1 = calculate_token_f1(reference, output)
            jaccard_similarity = calculate_jaccard_similarity(
                reference, output
            )

            exact_matches.append(1.0 if exact_match else 0.0)
            token_f1_scores.append(token_f1)
            jaccard_scores.append(jaccard_similarity)

            db.add(
                Trace(
                    run_id=run.id,
                    trace_type="evaluation_record",
                    input_data={
                        "record_index": index,
                        "input": record["input"],
                        "expected_output": reference,
                    },
                    output_data={
                        "model_output": output,
                        "exact_match": exact_match,
                        "token_f1": token_f1,
                        "jaccard_similarity": jaccard_similarity,
                        "comparison_type": "lexical",
                    },
                    latency_ms=None,
                )
            )

        exact_match_rate = sum(exact_matches) / len(exact_matches)
        mean_token_f1 = sum(token_f1_scores) / len(token_f1_scores)
        mean_jaccard_similarity = sum(jaccard_scores) / len(jaccard_scores)

        db.add_all([
            EvaluationResult(
                run_id=run.id,
                metric_name="exact_match_rate",
                score=exact_match_rate,
                details={
                    "comparison_type": "normalized_exact_match",
                    "records_evaluated": len(records),
                },
            ),
            EvaluationResult(
                run_id=run.id,
                metric_name="mean_token_f1",
                score=mean_token_f1,
                details={
                    "comparison_type": "word_overlap",
                    "records_evaluated": len(records),
                },
            ),
            EvaluationResult(
                run_id=run.id,
                metric_name="mean_jaccard_similarity",
                score=mean_jaccard_similarity,
                details={
                    "comparison_type": "unique_token_set_overlap",
                    "records_evaluated": len(records),
                },
            ),
        ])

        run.status = "completed"
        run.completed_at = datetime.now(timezone.utc)
        db.commit()

        return {
            "run_id": str(run.id),
            "status": run.status,
            "model": model.name if model else "Unspecified model",
            "dataset": dataset.name,
            "records_evaluated": len(records),
            "metrics": {
                "exact_match_rate": round(exact_match_rate, 4),
                "mean_token_f1": round(mean_token_f1, 4),
                "mean_jaccard_similarity": round(mean_jaccard_similarity, 4),
            },
            "metric_interpretation": (
                "Lexical comparison only; Jaccard measures unique-token "
                "overlap, not semantic correctness."
            ),
        }

    except Exception:
        db.rollback()

        failed_run = db.query(EvaluationRun).filter(
            EvaluationRun.id == run_id
        ).first()

        if failed_run:
            failed_run.status = "failed"
            failed_run.completed_at = datetime.now(timezone.utc)
            db.commit()

        raise
