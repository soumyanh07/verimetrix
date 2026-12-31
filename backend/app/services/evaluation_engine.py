
import re
from datetime import datetime, timezone
from uuid import UUID
from collections import Counter

from sqlalchemy.orm import Session

from app.models import (
    EvaluationRun,
    EvaluationResult,
    Experiment,
    Dataset,
    AIModel,
    Trace,
)

from app.services.gemini_embedding_service import generate_embeddings



def normalize_text(text: str) -> str:
    return " ".join(re.findall(r"\w+", text.lower()))


def calculate_token_f1(reference: str, prediction: str) -> float:
    reference_tokens = normalize_text(reference).split()
    prediction_tokens = normalize_text(prediction).split()

    if not reference_tokens or not prediction_tokens:
        return 0.0

    common = Counter(reference_tokens) & Counter(prediction_tokens)
    overlap = sum(common.values())

    if overlap == 0:
        return 0.0

    precision = overlap / len(prediction_tokens)
    recall = overlap / len(reference_tokens)

    return 2 * precision * recall / (precision + recall)


def calculate_jaccard_similarity(reference: str, prediction: str) -> float:
    reference_tokens = set(normalize_text(reference).split())
    prediction_tokens = set(normalize_text(prediction).split())

    if not reference_tokens and not prediction_tokens:
        return 1.0

    if not reference_tokens or not prediction_tokens:
        return 0.0

    return len(reference_tokens & prediction_tokens) / len(
        reference_tokens | prediction_tokens
    )


def calculate_cosine_similarity(
    vector_a: list[float],
    vector_b: list[float],
) -> float:
    if not vector_a or not vector_b:
        raise ValueError("Embedding vectors cannot be empty.")

    if len(vector_a) != len(vector_b):
        raise ValueError("Embedding dimensions must match.")

    dot_product = sum(a * b for a, b in zip(vector_a, vector_b))
    magnitude_a = sum(a * a for a in vector_a) ** 0.5
    magnitude_b = sum(b * b for b in vector_b) ** 0.5

    if magnitude_a == 0 or magnitude_b == 0:
        raise ValueError("Embedding vector magnitude cannot be zero.")

    return max(
        -1.0,
        min(1.0, dot_product / (magnitude_a * magnitude_b)),
    )


def execute_evaluation(
    db: Session,
    run_id: UUID,
    model_outputs: list[str],
    generation_latencies_ms: list[float] | None = None,
) -> dict:

    run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not run:
        raise ValueError("Evaluation run not found.")

    if run.status in {"running", "completed", "cancelled"}:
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
        raise ValueError("Model output count does not match dataset.")

    if any(
        not isinstance(output, str) or not output.strip()
        for output in model_outputs
    ):
        raise ValueError("Every model output must be a non-empty string.")

    if any(
        not isinstance(record, dict)
        or not isinstance(record.get("input"), str)
        or not isinstance(record.get("expected_output"), str)
        for record in records
    ):
        raise ValueError("Dataset records have an invalid format.")

    if generation_latencies_ms is not None:
        if (
            len(generation_latencies_ms) != len(records)
            or any(
                not isinstance(value, (int, float))
                or isinstance(value, bool)
                or value < 0
                for value in generation_latencies_ms
            )
        ):
            raise ValueError("Invalid generation latency values.")

    run.status = "running"
    run.started_at = datetime.now(timezone.utc)
    db.commit()

    try:
        references = [
            record["expected_output"] for record in records
        ]

        embedding_texts = [
            text
            for pair in zip(references, model_outputs)
            for text in pair
        ]

        embeddings = generate_embeddings(embedding_texts)

        exact_matches = []
        token_f1_scores = []
        jaccard_scores = []
        semantic_scores = []
        latency_scores = []

        for index, (record, output) in enumerate(
            zip(records, model_outputs)
        ):
            reference = record["expected_output"]

            exact_match = (
                normalize_text(reference) == normalize_text(output)
            )

            token_f1 = calculate_token_f1(reference, output)

            jaccard = calculate_jaccard_similarity(reference, output)

            semantic_similarity = calculate_cosine_similarity(
                embeddings[index * 2],
                embeddings[index * 2 + 1],
            )

            latency = (
                generation_latencies_ms[index]
                if generation_latencies_ms is not None
                else None
            )

            exact_matches.append(float(exact_match))
            token_f1_scores.append(token_f1)
            jaccard_scores.append(jaccard)
            semantic_scores.append(semantic_similarity)

            if latency is not None:
                latency_scores.append(latency)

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
                        "jaccard_similarity": jaccard,
                        "semantic_similarity": round(
                            semantic_similarity, 4
                        ),
                        "comparison_type": "lexical_and_semantic",
                    },
                    latency_ms=latency,
                )
            )

        exact_match_rate = sum(exact_matches) / len(exact_matches)
        mean_token_f1 = sum(token_f1_scores) / len(token_f1_scores)
        mean_jaccard = sum(jaccard_scores) / len(jaccard_scores)
        mean_semantic = sum(semantic_scores) / len(semantic_scores)

        metric_results = [
            ("exact_match_rate", exact_match_rate),
            ("mean_token_f1", mean_token_f1),
            ("mean_jaccard_similarity", mean_jaccard),
            ("mean_semantic_similarity", mean_semantic),
        ]

        for metric_name, score in metric_results:
            db.add(
                EvaluationResult(
                    run_id=run.id,
                    metric_name=metric_name,
                    score=score,
                    details={
                        "comparison_type": metric_name,
                        "records_evaluated": len(records),
                    },
                )
            )

        mean_generation_latency = (
            sum(latency_scores) / len(latency_scores)
            if latency_scores
            else None
        )

        if mean_generation_latency is not None:
            db.add(
                EvaluationResult(
                    run_id=run.id,
                    metric_name="mean_generation_latency_ms",
                    score=mean_generation_latency,
                    details={
                        "measurement": "model_generation_only",
                        "records_evaluated": len(latency_scores),
                    },
                )
            )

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
                "mean_jaccard_similarity": round(mean_jaccard, 4),
                "mean_semantic_similarity": round(mean_semantic, 4),
                "mean_generation_latency_ms": (
                    round(mean_generation_latency, 2)
                    if mean_generation_latency is not None
                    else None
                ),
            },
            "metric_interpretation": (
                "Lexical metrics measure word overlap. Semantic "
                "similarity measures embedding cosine similarity. "
                "Latency is measured separately during generation."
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
