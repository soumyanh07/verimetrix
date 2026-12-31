import { useCallback, useEffect, useState } from "react";
import "./ReleaseGates.css";

interface EvaluationRun {
  id: string;
  name: string;
  status: string;
  experiment_id?: string;
  experiment_name?: string;
}

interface GateCheck {
  category: string;
  name: string;
  status: "PASS" | "BLOCKED" | "REVIEW_REQUIRED";
  actual: unknown;
  threshold: unknown;
  reason: string;
}

interface GateDecision {
  decision: "PASS" | "BLOCKED" | "REVIEW_REQUIRED";
  run_id: string;
  run_name: string;
  experiment_name?: string;
  evaluated_at: string;
  summary: {
    total_checks: number;
    passed: number;
    blocked: number;
    review_required: number;
  };
  checks: GateCheck[];
  reasons: string[];
  safety_note?: string;
}

export default function ReleaseGates() {
  const [runs, setRuns] = useState<EvaluationRun[]>([]);
  const [history, setHistory] = useState<GateDecision[]>([]);
  const [selectedRun, setSelectedRun] = useState("");
  const [decision, setDecision] = useState<GateDecision | null>(null);

  const [thresholds, setThresholds] = useState({
    exact_match_rate: 0.5,
    mean_token_f1: 0.7,
    mean_jaccard_similarity: 0.6,
    mean_semantic_similarity: 0.7,
  });

  const [minimumTraceCount, setMinimumTraceCount] = useState(1);
  const [maximumTraceErrors, setMaximumTraceErrors] = useState(0);
  const [maximumLatency, setMaximumLatency] = useState("");

  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [runsResponse, historyResponse] = await Promise.all([
        fetch("/api/v1/evaluation-runs/"),
        fetch("/api/v1/release-gates/history"),
      ]);

      if (!runsResponse.ok) {
        throw new Error("Unable to load evaluation runs.");
      }

      if (!historyResponse.ok) {
        throw new Error("Unable to load release-gate history.");
      }

      const runsData = await runsResponse.json();
      const historyData = await historyResponse.json();

      const runList: EvaluationRun[] = Array.isArray(runsData)
        ? runsData
        : runsData.items ?? runsData.runs ?? [];

      const historyList: GateDecision[] = Array.isArray(historyData)
        ? historyData
        : historyData.history ?? historyData.items ?? [];

      setRuns(runList);
      setHistory(historyList);

      if (runList.length > 0) {
        setSelectedRun((current) =>
          current && runList.some((run) => run.id === current)
            ? current
            : runList[0].id
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const evaluateRelease = async () => {
    if (!selectedRun) {
      setError("Select an evaluation run first.");
      return;
    }

    setEvaluating(true);
    setError("");
    setDecision(null);

    try {
      const response = await fetch(
        `/api/v1/release-gates/${selectedRun}/evaluate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            metric_thresholds: thresholds,
            minimum_trace_count: minimumTraceCount,
            maximum_trace_errors: maximumTraceErrors,
            maximum_latency_ms: maximumLatency
              ? Number(maximumLatency)
              : null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Release-gate evaluation failed."
        );
      }

      setDecision(data);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to evaluate release gate."
      );
    } finally {
      setEvaluating(false);
    }
  };

  const formatDate = (value: string) => {
    if (!value) return "—";
    return new Date(value).toLocaleString();
  };

  const formatValue = (value: unknown) => {
    if (value === null || value === undefined) return "Unavailable";
    if (typeof value === "number") return value.toFixed(4);
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

  const selectedRunName =
    runs.find((run) => run.id === selectedRun)?.name ?? "Selected run";

  return (
    <section className="release-page">
      <div className="release-heading">
        <div>
          <span className="release-eyebrow">MODEL GOVERNANCE</span>
          <h1>Release Gates</h1>
          <p>
            Validate model quality, reliability and safety before approving
            an evaluation run for release.
          </p>
        </div>

        <button
          className="release-refresh"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && <div className="release-error">{error}</div>}

      <div className="release-overview">
        <div className="release-stat">
          <span>Evaluation Runs</span>
          <strong>{runs.length}</strong>
          <small>Available for validation</small>
        </div>

        <div className="release-stat">
          <span>Gate Evaluations</span>
          <strong>{history.length}</strong>
          <small>Saved evaluation decisions</small>
        </div>

        <div className="release-stat">
          <span>Latest Decision</span>
          <strong className={`decision-text ${history[0]?.decision ?? ""}`}>
            {history[0]?.decision ?? "Not evaluated"}
          </strong>
          <small>Most recent saved result</small>
        </div>
      </div>

      <div className="release-panel">
        <div className="release-panel-heading">
          <div>
            <span className="release-eyebrow">CONFIGURATION</span>
            <h2>Run Release Validation</h2>
            <p>Choose an evaluation run and define its release requirements.</p>
          </div>
        </div>

        <div className="release-field">
          <label htmlFor="release-run">Evaluation Run</label>
          <select
            id="release-run"
            value={selectedRun}
            onChange={(event) => {
              setSelectedRun(event.target.value);
              setDecision(null);
            }}
          >
            {runs.length === 0 && (
              <option value="">No evaluation runs available</option>
            )}

            {runs.map((run) => (
              <option key={run.id} value={run.id}>
                {run.name} — {run.status}
              </option>
            ))}
          </select>
        </div>

        <div className="release-section-label">QUALITY THRESHOLDS</div>

        <div className="release-threshold-grid">
          {(
            [
              ["exact_match_rate", "Exact Match Rate"],
              ["mean_token_f1", "Mean Token F1"],
              ["mean_jaccard_similarity", "Jaccard Similarity"],
              ["mean_semantic_similarity", "Semantic Similarity"],
            ] as const
          ).map(([key, label]) => (
            <div className="release-field" key={key}>
              <label htmlFor={key}>{label}</label>
              <input
                id={key}
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={thresholds[key]}
                onChange={(event) =>
                  setThresholds((current) => ({
                    ...current,
                    [key]: Number(event.target.value),
                  }))
                }
              />
              <small>Required score: 0 to 1</small>
            </div>
          ))}
        </div>

        <div className="release-section-label">RELIABILITY REQUIREMENTS</div>

        <div className="release-threshold-grid">
          <div className="release-field">
            <label htmlFor="minimum-traces">Minimum Trace Count</label>
            <input
              id="minimum-traces"
              type="number"
              min="0"
              value={minimumTraceCount}
              onChange={(event) =>
                setMinimumTraceCount(Math.max(0, Number(event.target.value)))
              }
            />
          </div>

          <div className="release-field">
            <label htmlFor="maximum-errors">Maximum Trace Errors</label>
            <input
              id="maximum-errors"
              type="number"
              min="0"
              value={maximumTraceErrors}
              onChange={(event) =>
                setMaximumTraceErrors(Math.max(0, Number(event.target.value)))
              }
            />
          </div>

          <div className="release-field">
            <label htmlFor="maximum-latency">
              Maximum Average Latency (ms)
            </label>
            <input
              id="maximum-latency"
              type="number"
              min="0"
              placeholder="Optional"
              value={maximumLatency}
              onChange={(event) => setMaximumLatency(event.target.value)}
            />
            <small>Leave empty to skip the latency limit.</small>
          </div>
        </div>

        <div className="release-action-row">
          <span>
            Selected: <strong>{selectedRunName}</strong>
          </span>

          <button
            className="release-evaluate-button"
            onClick={evaluateRelease}
            disabled={!selectedRun || evaluating}
          >
            {evaluating ? "Evaluating..." : "Run Release Evaluation"}
          </button>
        </div>
      </div>

      {decision && (
        <div className="release-panel release-result">
          <div className="release-result-heading">
            <div>
              <span className="release-eyebrow">EVALUATION RESULT</span>
              <h2>{decision.run_name}</h2>
              <p>Evaluated {formatDate(decision.evaluated_at)}</p>
            </div>

            <span className={`release-decision ${decision.decision}`}>
              {decision.decision.replace("_", " ")}
            </span>
          </div>

          <div className="release-summary-grid">
            <div>
              <span>Total Checks</span>
              <strong>{decision.summary.total_checks}</strong>
            </div>
            <div>
              <span>Passed</span>
              <strong className="pass-value">{decision.summary.passed}</strong>
            </div>
            <div>
              <span>Blocked</span>
              <strong className="blocked-value">
                {decision.summary.blocked}
              </strong>
            </div>
            <div>
              <span>Review Required</span>
              <strong className="review-value">
                {decision.summary.review_required}
              </strong>
            </div>
          </div>

          <h3 className="release-subheading">Validation Checks</h3>

          <div className="release-check-list">
            {decision.checks.map((check, index) => (
              <div className="release-check" key={`${check.name}-${index}`}>
                <div className="release-check-main">
                  <div>
                    <span className="release-category">{check.category}</span>
                    <strong>{check.name}</strong>
                    <p>{check.reason}</p>
                  </div>
                  <span className={`release-check-status ${check.status}`}>
                    {check.status.replace("_", " ")}
                  </span>
                </div>

                <div className="release-check-values">
                  <span>
                    Actual: <strong>{formatValue(check.actual)}</strong>
                  </span>
                  <span>
                    Threshold: <strong>{formatValue(check.threshold)}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {decision.reasons?.length > 0 && (
            <>
              <h3 className="release-subheading">Decision Reasons</h3>
              <ul className="release-reasons">
                {decision.reasons.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            </>
          )}

          {decision.safety_note && (
            <div className="release-safety-note">
              <strong>Safety limitation</strong>
              <p>{decision.safety_note}</p>
            </div>
          )}
        </div>
      )}

      <div className="release-panel">
        <div className="release-panel-heading">
          <div>
            <span className="release-eyebrow">AUDIT TRAIL</span>
            <h2>Release Gate History</h2>
            <p>Previously saved decisions from evaluation runs.</p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="release-empty">
            No release-gate evaluations have been saved yet.
          </div>
        ) : (
          <div className="release-history-list">
            {history.map((item, index) => (
              <button
                className="release-history-item"
                key={`${item.run_id}-${item.evaluated_at}-${index}`}
                onClick={async () => {
                  try {
                    const response = await fetch(
                      `/api/v1/release-gates/${item.run_id}`
                    );
                    if (!response.ok) {
                      throw new Error("Unable to load this decision.");
                    }
                    setDecision(await response.json());
                    setSelectedRun(item.run_id);
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : "Unable to load decision."
                    );
                  }
                }}
              >
                <div>
                  <strong>{item.run_name}</strong>
                  <small>{formatDate(item.evaluated_at)}</small>
                </div>
                <span className={`release-decision ${item.decision}`}>
                  {item.decision.replace("_", " ")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}