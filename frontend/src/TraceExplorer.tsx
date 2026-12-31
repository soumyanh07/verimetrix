
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Search,
  RefreshCw,
  Database,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock3,
  ChevronRight,
  FileJson,
  X,
} from "lucide-react";
import "./TraceExplorer.css";

type Trace = {
  id: string;
  run_id: string;
  run_name: string;
  run_status: string;
  trace_type: string;
  input_data: {
    question?: string;
    input?: string;
    expected_output?: string;
    record_index?: number;
    [key: string]: unknown;
  };
  output_data: {
    model_output?: string;
    exact_match?: boolean;
    token_f1?: number;
    jaccard_similarity?: number;
    [key: string]: unknown;
  };
  latency_ms: number | null;
  error: string | null;
  created_at: string;
};

type MatchFilter = "all" | "exact" | "mismatch" | "errors";

function TraceExplorer() {
  const [traces, setTraces] = useState<Trace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedRun, setSelectedRun] = useState("all");
  const [matchFilter, setMatchFilter] = useState<MatchFilter>("all");
  const [selectedTrace, setSelectedTrace] = useState<Trace | null>(null);

  const fetchTraces = async () => {
    try {
      setError("");

      const response = await fetch("/api/v1/evaluation-runs/traces");

      if (!response.ok) {
        throw new Error(`Trace API returned ${response.status}`);
      }

      const data: unknown = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid trace API response");
      }

      setTraces(data as Trace[]);
    } catch (err) {
      console.error("Failed to load traces:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load traces."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTraces();

    const interval = setInterval(fetchTraces, 15000);

    return () => clearInterval(interval);
  }, []);

  const runs = useMemo(
    () => [...new Set(traces.map((trace) => trace.run_name))],
    [traces]
  );

  const filteredTraces = useMemo(() => {
    const query = search.trim().toLowerCase();

    return traces.filter((trace) => {
      const question =
        trace.input_data?.question ??
        trace.input_data?.input ??
        "";

      const modelOutput = trace.output_data?.model_output ?? "";

      const matchesSearch =
        !query ||
        question.toLowerCase().includes(query) ||
        modelOutput.toLowerCase().includes(query) ||
        trace.run_name.toLowerCase().includes(query) ||
        trace.trace_type.toLowerCase().includes(query);

      const matchesRun =
        selectedRun === "all" || trace.run_name === selectedRun;

      const matchesStatus =
        matchFilter === "all" ||
        (matchFilter === "exact" &&
          trace.output_data?.exact_match === true) ||
        (matchFilter === "mismatch" &&
          trace.output_data?.exact_match === false &&
          !trace.error) ||
        (matchFilter === "errors" && Boolean(trace.error));

      return matchesSearch && matchesRun && matchesStatus;
    });
  }, [traces, search, selectedRun, matchFilter]);

  const exactMatches = traces.filter(
    (trace) => trace.output_data?.exact_match === true
  ).length;

  const errorCount = traces.filter((trace) => Boolean(trace.error)).length;

  const uniqueRuns = new Set(traces.map((trace) => trace.run_id)).size;

  const formatScore = (score?: number) =>
    typeof score === "number" ? `${(score * 100).toFixed(1)}%` : "—";

  const formatDate = (date?: string) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? "Date unavailable"
      : parsed.toLocaleString();
  };

  const getQuestion = (trace: Trace) =>
    trace.input_data?.question ??
    trace.input_data?.input ??
    "Input unavailable";

  return (
    <section className="trace-page">
      <div className="trace-header">
        <div>
          <div className="trace-eyebrow">
            <span className="trace-live-dot" />
            OBSERVABILITY / EXECUTION INTELLIGENCE
          </div>

          <h1>Trace Explorer</h1>

          <p>
            Inspect individual model executions, compare outputs and
            investigate evaluation behaviour.
          </p>
        </div>

        <button
          className="trace-refresh"
          onClick={() => {
            setLoading(true);
            fetchTraces();
          }}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? "trace-spinning" : ""} />
          Refresh traces
        </button>
      </div>

      <div className="trace-stats">
        <div className="trace-stat-card">
          <div className="trace-stat-top">
            <span>Total traces</span>
            <Activity size={19} />
          </div>
          <strong>{loading ? "..." : traces.length}</strong>
          <small>Recorded model executions</small>
        </div>

        <div className="trace-stat-card">
          <div className="trace-stat-top">
            <span>Evaluation runs</span>
            <Database size={19} />
          </div>
          <strong>{loading ? "..." : uniqueRuns}</strong>
          <small>Unique runs represented</small>
        </div>

        <div className="trace-stat-card">
          <div className="trace-stat-top">
            <span>Exact matches</span>
            <CheckCircle2 size={19} />
          </div>
          <strong>{loading ? "..." : exactMatches}</strong>
          <small>Lexical exact-match results</small>
        </div>

        <div className="trace-stat-card">
          <div className="trace-stat-top">
            <span>Execution errors</span>
            <AlertCircle size={19} />
          </div>
          <strong>{loading ? "..." : errorCount}</strong>
          <small>Traces containing errors</small>
        </div>
      </div>

      <div className="trace-workspace">
        <div className="trace-toolbar">
          <div className="trace-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions, outputs or runs..."
            />
          </div>

          <select
            value={selectedRun}
            onChange={(event) => setSelectedRun(event.target.value)}
          >
            <option value="all">All evaluation runs</option>
            {runs.map((run) => (
              <option value={run} key={run}>
                {run}
              </option>
            ))}
          </select>

          <select
            value={matchFilter}
            onChange={(event) =>
              setMatchFilter(event.target.value as MatchFilter)
            }
          >
            <option value="all">All results</option>
            <option value="exact">Exact matches</option>
            <option value="mismatch">Mismatches</option>
            <option value="errors">Errors</option>
          </select>
        </div>

        <div className="trace-table-heading">
          <div>
            <h3>Execution traces</h3>
            <p>Individual records returned by the evaluation engine.</p>
          </div>

          <span>{filteredTraces.length} records</span>
        </div>

        {error ? (
          <div className="trace-message trace-error">
            <AlertCircle size={20} />
            <div>
              <strong>Unable to load trace records</strong>
              <p>{error}</p>
            </div>
          </div>
        ) : loading ? (
          <div className="trace-message">
            <RefreshCw size={20} className="trace-spinning" />
            Loading trace records from the backend...
          </div>
        ) : filteredTraces.length === 0 ? (
          <div className="trace-empty">
            <div className="trace-empty-icon">
              <FileJson size={27} />
            </div>

            <h3>
              {traces.length === 0
                ? "No trace records available"
                : "No matching traces"}
            </h3>

            <p>
              {traces.length === 0
                ? "Complete an evaluation run to generate trace records."
                : "Try changing your search or filter settings."}
            </p>
          </div>
        ) : (
          <div className="trace-table-wrap">
            <table className="trace-table">
              <thead>
                <tr>
                  <th>INPUT / QUESTION</th>
                  <th>EVALUATION RUN</th>
                  <th>TOKEN F1</th>
                  <th>JACCARD</th>
                  <th>RESULT</th>
                  <th>CREATED</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {filteredTraces.map((trace) => (
                  <tr
                    key={trace.id}
                    onClick={() => setSelectedTrace(trace)}
                  >
                    <td>
                      <div className="trace-question">
                        {getQuestion(trace)}
                      </div>
                      <span className="trace-type">
                        {trace.trace_type.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td>
                      <div className="trace-run-name">
                        {trace.run_name}
                      </div>
                      <span className="trace-run-status">
                        {trace.run_status}
                      </span>
                    </td>

                    <td>
                      <strong className="trace-score">
                        {formatScore(trace.output_data?.token_f1)}
                      </strong>
                    </td>

                    <td>
                      <strong className="trace-score">
                        {formatScore(
                          trace.output_data?.jaccard_similarity
                        )}
                      </strong>
                    </td>

                    <td>
                      {trace.error ? (
                        <span className="trace-result error">
                          <AlertCircle size={13} /> Error
                        </span>
                      ) : trace.output_data?.exact_match ? (
                        <span className="trace-result success">
                          <CheckCircle2 size={13} /> Exact
                        </span>
                      ) : (
                        <span className="trace-result mismatch">
                          <XCircle size={13} /> Mismatch
                        </span>
                      )}
                    </td>

                    <td className="trace-date">
                      {formatDate(trace.created_at)}
                    </td>

                    <td>
                      <ChevronRight size={17} className="trace-chevron" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="trace-note">
        <Clock3 size={16} />
        <span>
          Scores represent lexical comparison metrics. Exact match and
          similarity scores do not independently establish semantic correctness.
        </span>
      </div>

      {selectedTrace && (
        <div
          className="trace-modal-backdrop"
          onClick={() => setSelectedTrace(null)}
        >
          <div
            className="trace-detail-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="trace-detail-header">
              <div>
                <span className="trace-eyebrow">TRACE DETAILS</span>
                <h2>Execution record</h2>
                <p>{selectedTrace.run_name}</p>
              </div>

              <button
                className="trace-close"
                onClick={() => setSelectedTrace(null)}
                aria-label="Close trace details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="trace-detail-body">
              <div className="trace-detail-metrics">
                <div>
                  <span>Token F1</span>
                  <strong>
                    {formatScore(selectedTrace.output_data?.token_f1)}
                  </strong>
                </div>

                <div>
                  <span>Jaccard similarity</span>
                  <strong>
                    {formatScore(
                      selectedTrace.output_data?.jaccard_similarity
                    )}
                  </strong>
                </div>

                <div>
                  <span>Latency</span>
                  <strong>
                    {selectedTrace.latency_ms !== null &&
                    selectedTrace.latency_ms !== undefined
                      ? `${selectedTrace.latency_ms} ms`
                      : "—"}
                  </strong>
                </div>
              </div>

              <div className="trace-detail-section">
                <label>INPUT / QUESTION</label>
                <p>{getQuestion(selectedTrace)}</p>
              </div>

              <div className="trace-detail-section">
                <label>EXPECTED OUTPUT</label>
                <p>
                  {selectedTrace.input_data?.expected_output ??
                    "Expected output unavailable"}
                </p>
              </div>

              <div className="trace-detail-section">
                <label>MODEL OUTPUT</label>
                <p>
                  {selectedTrace.output_data?.model_output ??
                    "Model output unavailable"}
                </p>
              </div>

              <div className="trace-detail-section">
                <label>EXECUTION INFORMATION</label>
                <p>Trace ID: {selectedTrace.id}</p>
                <p>Run ID: {selectedTrace.run_id}</p>
                <p>Trace type: {selectedTrace.trace_type}</p>
                <p>Run status: {selectedTrace.run_status}</p>
                <p>Exact match: {selectedTrace.output_data?.exact_match ? "Yes" : "No"}</p>
                <p>Created: {formatDate(selectedTrace.created_at)}</p>
              </div>

              {selectedTrace.error && (
                <div className="trace-detail-section trace-detail-error">
                  <label>EXECUTION ERROR</label>
                  <p>{selectedTrace.error}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default TraceExplorer;
