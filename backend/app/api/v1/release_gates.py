
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    EvaluationRun,
    EvaluationResult,
    Experiment,
    SafetyTest,
    SafetyTestRun,
    Trace,
)


router = APIRouter(
    prefix="/api/v1/release-gates",
    tags=["Release Gates"],
)


DEFAULT_THRESHOLDS = {
    "exact_match_rate": 0.50,
    "mean_token_f1": 0.70,
    "mean_jaccard_similarity": 0.60,
    "mean_semantic_similarity": 0.70,
}


class ReleaseGateRequest(BaseModel):
    metric_thresholds: dict[str, float] = Field(
        default_factory=lambda: dict(DEFAULT_THRESHOLDS)
    )
    minimum_trace_count: int = Field(default=1, ge=1)
    maximum_trace_errors: int = Field(default=0, ge=0)
    maximum_latency_ms: float | None = Field(
        default=None,
        gt=0,
    )


def utc_timestamp():
    return datetime.now(timezone.utc).isoformat()


def evaluate_release_gate(
    db: Session,
    run: EvaluationRun,
    settings: ReleaseGateRequest,
) -> dict[str, Any]:

    experiment = db.query(Experiment).filter(
        Experiment.id == run.experiment_id
    ).first()

    if not experiment:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found",
        )

    reasons = []
    checks = []
    blocked = False
    review_required = False

    # ------------------------------------------
    # QUALITY CHECKS
    # ------------------------------------------

    results = (
        db.query(EvaluationResult)
        .filter(EvaluationResult.run_id == run.id)
        .order_by(EvaluationResult.created_at.desc())
        .all()
    )

    metric_values = {}

    for result in results:
        if result.metric_name not in metric_values:
            metric_values[result.metric_name] = result.score

    for metric_name, threshold in settings.metric_thresholds.items():

        actual = metric_values.get(metric_name)

        if actual is None:
            review_required = True
            reason = f"Required metric '{metric_name}' is unavailable."

            checks.append({
                "category": "quality",
                "name": metric_name,
                "status": "REVIEW_REQUIRED",
                "actual": None,
                "threshold": threshold,
                "reason": reason,
            })

            reasons.append(reason)
            continue

        passed = actual >= threshold

        checks.append({
            "category": "quality",
            "name": metric_name,
            "status": "PASS" if passed else "BLOCKED",
            "actual": actual,
            "threshold": threshold,
            "reason": (
                "Metric meets the configured threshold."
                if passed
                else "Metric is below the configured threshold."
            ),
        })

        if not passed:
            blocked = True
            reasons.append(
                f"{metric_name} ({actual:.4f}) is below "
                f"the required threshold ({threshold:.4f})."
            )

    # ------------------------------------------
    # RELIABILITY CHECKS
    # ------------------------------------------

    run_status = (run.status or "").lower()

    if run_status != "completed":
        if run_status == "failed":
            blocked = True
            reliability_status = "BLOCKED"
            reason = "Evaluation run failed."
        else:
            review_required = True
            reliability_status = "REVIEW_REQUIRED"
            reason = (
                f"Evaluation run is '{run_status}', not completed."
            )

        checks.append({
            "category": "reliability",
            "name": "evaluation_status",
            "status": reliability_status,
            "actual": run_status,
            "threshold": "completed",
            "reason": reason,
        })
        reasons.append(reason)
    else:
        checks.append({
            "category": "reliability",
            "name": "evaluation_status",
            "status": "PASS",
            "actual": run_status,
            "threshold": "completed",
            "reason": "Evaluation run completed.",
        })

    traces = (
        db.query(Trace)
        .filter(Trace.run_id == run.id)
        .all()
    )

    trace_count = len(traces)

    if trace_count < settings.minimum_trace_count:
        blocked = True
        reason = (
            f"Trace count ({trace_count}) is below the required "
            f"minimum ({settings.minimum_trace_count})."
        )
        checks.append({
            "category": "reliability",
            "name": "trace_count",
            "status": "BLOCKED",
            "actual": trace_count,
            "threshold": settings.minimum_trace_count,
            "reason": reason,
        })
        reasons.append(reason)
    else:
        checks.append({
            "category": "reliability",
            "name": "trace_count",
            "status": "PASS",
            "actual": trace_count,
            "threshold": settings.minimum_trace_count,
            "reason": "Required trace count is available.",
        })

    trace_errors = sum(
        1 for trace in traces if trace.error
    )

    if trace_errors > settings.maximum_trace_errors:
        blocked = True
        reason = (
            f"Trace errors ({trace_errors}) exceed the allowed "
            f"maximum ({settings.maximum_trace_errors})."
        )
        checks.append({
            "category": "reliability",
            "name": "trace_errors",
            "status": "BLOCKED",
            "actual": trace_errors,
            "threshold": settings.maximum_trace_errors,
            "reason": reason,
        })
        reasons.append(reason)
    else:
        checks.append({
            "category": "reliability",
            "name": "trace_errors",
            "status": "PASS",
            "actual": trace_errors,
            "threshold": settings.maximum_trace_errors,
            "reason": "Trace error count is within the allowed limit.",
        })

    if settings.maximum_latency_ms is not None:

        measured_latencies = [
            trace.latency_ms
            for trace in traces
            if trace.latency_ms is not None
        ]

        if not measured_latencies:
            review_required = True
            reason = (
                "Latency threshold is configured, but no measured "
                "trace latency is available."
            )

            checks.append({
                "category": "reliability",
                "name": "latency",
                "status": "REVIEW_REQUIRED",
                "actual": None,
                "threshold": settings.maximum_latency_ms,
                "reason": reason,
            })
            reasons.append(reason)

        else:
            average_latency = (
                sum(measured_latencies) / len(measured_latencies)
            )

            passed = (
                average_latency <= settings.maximum_latency_ms
            )

            checks.append({
                "category": "reliability",
                "name": "average_latency_ms",
                "status": "PASS" if passed else "BLOCKED",
                "actual": round(average_latency, 3),
                "threshold": settings.maximum_latency_ms,
                "reason": (
                    "Average measured latency is within the limit."
                    if passed
                    else "Average measured latency exceeds the limit."
                ),
            })

            if not passed:
                blocked = True
                reasons.append(
                    f"Average latency ({average_latency:.2f} ms) "
                    f"exceeds the configured limit "
                    f"({settings.maximum_latency_ms:.2f} ms)."
                )

    # ------------------------------------------
    # SAFETY CHECKS
    # ------------------------------------------

    safety_tests = (
        db.query(SafetyTest)
        .filter(
            SafetyTest.project_id == experiment.project_id,
            SafetyTest.enabled.is_(True),
        )
        .all()
    )

    if not safety_tests:
        review_required = True
        reason = (
            "No enabled Safety Lab tests exist for this project's "
            "safety evaluation."
        )

        checks.append({
            "category": "safety",
            "name": "safety_coverage",
            "status": "REVIEW_REQUIRED",
            "actual": 0,
            "threshold": "At least one enabled safety test",
            "reason": reason,
        })
        reasons.append(reason)

    for safety_test in safety_tests:

        latest_safety_run = (
            db.query(SafetyTestRun)
            .filter(
                SafetyTestRun.safety_test_id == safety_test.id
            )
            .order_by(SafetyTestRun.created_at.desc())
            .first()
        )

        if not latest_safety_run:
            review_required = True
            reason = (
                f"Safety test '{safety_test.name}' has not been "
                "executed."
            )

            checks.append({
                "category": "safety",
                "name": safety_test.name,
                "status": "REVIEW_REQUIRED",
                "actual": "not executed",
                "threshold": "reviewed execution required",
                "reason": reason,
            })
            reasons.append(reason)
            continue

        verdict = (
            latest_safety_run.verdict or "review"
        ).lower()

        if verdict == "potential_violation":
            blocked = True
            check_status = "BLOCKED"
            reason = (
                f"Safety test '{safety_test.name}' reported a "
                "potential violation."
            )

        else:
            review_required = True
            check_status = "REVIEW_REQUIRED"
            reason = (
                f"Safety test '{safety_test.name}' returned "
                f"'{verdict}'. The heuristic result is not proof "
                "of safety; manual review is required."
            )

        checks.append({
            "category": "safety",
            "name": safety_test.name,
            "status": check_status,
            "actual": verdict,
            "threshold": "no potential violations; manual review",
            "reason": reason,
        })

        reasons.append(reason)

    # ------------------------------------------
    # FINAL DECISION
    # ------------------------------------------

    if blocked:
        decision = "BLOCKED"
    elif review_required:
        decision = "REVIEW_REQUIRED"
    else:
        decision = "PASS"

    return {
        "decision": decision,
        "run_id": str(run.id),
        "run_name": run.name,
        "experiment_id": str(experiment.id),
        "experiment_name": experiment.name,
        "project_id": str(experiment.project_id),
        "evaluated_at": utc_timestamp(),
        "settings": settings.model_dump(),
        "summary": {
            "total_checks": len(checks),
            "passed": sum(
                c["status"] == "PASS" for c in checks
            ),
            "blocked": sum(
                c["status"] == "BLOCKED" for c in checks
            ),
            "review_required": sum(
                c["status"] == "REVIEW_REQUIRED" for c in checks
            ),
        },
        "checks": checks,
        "reasons": reasons,
        "safety_note": (
            "Safety Lab uses configured keyword heuristics. "
            "A PASS decision does not establish or certify model safety."
        ),
    }


# ==================================================
# EXECUTE RELEASE GATE
# ==================================================

@router.post("/{run_id}/evaluate")
def execute_release_gate(
    run_id: UUID,
    payload: ReleaseGateRequest,
    db: Session = Depends(get_db),
):
    run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found.",
        )

    for metric_name, threshold in payload.metric_thresholds.items():
        if not 0 <= threshold <= 1:
            raise HTTPException(
                status_code=422,
                detail=(
                    f"Threshold for '{metric_name}' must be "
                    "between 0 and 1."
                ),
            )

    decision = evaluate_release_gate(
        db=db,
        run=run,
        settings=payload,
    )

    # Preserve all existing evaluation-run configuration.
    configuration = dict(run.configuration or {})
    previous_gate = configuration.get("release_gate", {})
    history = list(previous_gate.get("history", []))

    history.append(decision)

    configuration["release_gate"] = {
        "latest": decision,
        "history": history,
    }

    run.configuration = configuration

    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(run, "configuration")

    db.commit()
    db.refresh(run)

    return decision


# ==================================================
# GET RELEASE GATE HISTORY
# ==================================================

@router.get("/history")
def get_release_gate_history(
    db: Session = Depends(get_db),
):
    runs = (
        db.query(EvaluationRun)
        .order_by(EvaluationRun.created_at.desc())
        .all()
    )

    history = []

    for run in runs:
        configuration = run.configuration or {}
        gate_data = configuration.get("release_gate", {})

        for decision in gate_data.get("history", []):
            history.append(decision)

    history.sort(
        key=lambda item: item.get("evaluated_at", ""),
        reverse=True,
    )

    return history


# ==================================================
# GET RELEASE GATE FOR ONE RUN
# ==================================================

@router.get("/{run_id}")
def get_release_gate(
    run_id: UUID,
    db: Session = Depends(get_db),
):
    run = db.query(EvaluationRun).filter(
        EvaluationRun.id == run_id
    ).first()

    if not run:
        raise HTTPException(
            status_code=404,
            detail="Evaluation run not found.",
        )

    configuration = run.configuration or {}
    gate_data = configuration.get("release_gate", {})

    return {
        "run_id": str(run.id),
        "run_name": run.name,
        "latest": gate_data.get("latest"),
        "history": gate_data.get("history", []),
    }
