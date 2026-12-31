
import { useEffect, useMemo, useState } from "react";
import {
  Activity, BarChart3, CheckCircle2, ChevronDown, Cpu, Database,
  Gauge, Layers3, Play, RefreshCw, ShieldCheck, Sparkles, Trophy, Zap
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";
import "./ModelComparison.css";

const API = "/api/v1";

interface Dataset {
  id: string;
  name: string;
  records_count?: number;
}

interface AIModel {
  id: string;
  name: string;
  provider: string;
  model_identifier: string;
}

interface ModelMetrics {
  [key: string]: number | null | undefined;
}

interface ModelResult {
  model_id: string;
  model_name: string;
  provider: string;
  model_identifier: string;
  has_completed_run: boolean;
  message?: string;
  records_evaluated?: number;
  metrics?: ModelMetrics | null;
  run?: { id?: string; name?: string; status?: string } | null;
}

interface ComparisonResponse {
  dataset: { id: string; name: string };
  comparison_count: number;
  comparison_method?: string;
  metric_interpretation?: string;
  best_per_metric?: Record<string, {
    best_score?: number | null;
    winners?: unknown[];
  } | null>;
  comparisons: ModelResult[];
}

const metricLabels: Record<string, string> = {
  exact_match_rate: "Exact Match",
  mean_token_f1: "Token F1",
  mean_jaccard_similarity: "Jaccard Similarity",
  mean_semantic_similarity: "Semantic Similarity",
  mean_generation_latency_ms: "Generation Latency"
};

const metricDescriptions: Record<string, string> = {
  exact_match_rate: "Percentage of predictions matching the reference exactly.",
  mean_token_f1: "Token-level precision and recall balance.",
  mean_jaccard_similarity: "Lexical overlap between generated and reference text.",
  mean_semantic_similarity: "Embedding-based semantic similarity score.",
  mean_generation_latency_ms: "Average response generation time in milliseconds."
};

const modelColors = ["#55d6b0", "#8b83ff", "#46b8ed", "#e9b56b", "#ec83b3"];

function metricName(key: string) {
  return metricLabels[key] ||
    key.replace(/^mean_/, "").replaceAll("_", " ")
      .replace(/\b\w/g, c => c.toUpperCase());
}

function displayMetric(key: string, value: number) {
  return key.includes("latency")
    ? `${value.toFixed(2)} ms`
    : `${value.toFixed(2)}%`;
}

function providerClass(provider = "") {
  const name = provider.toLowerCase();
  if (name.includes("google")) return "google";
  if (name.includes("openai")) return "openai";
  if (name.includes("anthropic")) return "anthropic";
  return "other";
}

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2)
    .map(part => part[0] || "").join("").toUpperCase() || "AI";
}

async function getError(response: Response) {
  try {
    const body = await response.json();
    return typeof body.detail === "string"
      ? body.detail
      : `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

function normaliseList(data: unknown): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const value = data as Record<string, unknown>;
    if (Array.isArray(value.items)) return value.items;
    if (Array.isArray(value.value)) return value.value;
    if (Array.isArray(value.results)) return value.results;
  }
  return [];
}

function winnerName(winner: unknown, comparisons: ModelResult[]) {
  if (typeof winner === "string") {
    return comparisons.find(m =>
      m.model_id === winner || m.model_name === winner
    )?.model_name || winner;
  }

  if (winner && typeof winner === "object") {
    const item = winner as Record<string, unknown>;
    const id = item.model_id ?? item.id;
    const name = item.model_name ?? item.name;

    if (typeof id === "string") {
      return comparisons.find(m => m.model_id === id)?.model_name ||
        (typeof name === "string" ? name : id);
    }
    if (typeof name === "string") {
      return comparisons.find(m => m.model_name === name)?.model_name || name;
    }
  }

  return "";
}

function GaugeScore({
  score,
  color,
  label
}: {
  score: number | null;
  color: string;
  label: string;
}) {
  const safeScore = score === null ? 0 : Math.max(0, Math.min(100, score));

  return (
    <div className="mi-gauge-wrap">
      <div
        className="mi-gauge"
        style={{
          background: `conic-gradient(${color} ${safeScore * 3.6}deg, #202d42 0deg)`
        }}
      >
        <div className="mi-gauge-inner">
          <strong>{score === null ? "—" : score.toFixed(1)}</strong>
          <small>{score === null ? "N/A" : "%"}</small>
        </div>
      </div>
      <span>{label}</span>
    </div>
  );
}

export default function ModelComparison() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [models, setModels] = useState<AIModel[]>([]);
  const [datasetId, setDatasetId] = useState("");
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [result, setResult] = useState<ComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWorkspace() {
      setLoading(true);
      setError("");

      try {
        const [datasetResponse, modelResponse] = await Promise.all([
          fetch(`${API}/datasets/`),
          fetch(`${API}/models/`)
        ]);

        if (!datasetResponse.ok) throw new Error(await getError(datasetResponse));
        if (!modelResponse.ok) throw new Error(await getError(modelResponse));

        const datasetData = normaliseList(await datasetResponse.json()) as Dataset[];
        const modelData = normaliseList(await modelResponse.json()) as AIModel[];

        setDatasets(datasetData);
        setModels(modelData);
        if (datasetData.length) setDatasetId(datasetData[0].id);
        setSelectedModels(modelData.slice(0, 2).map(model => model.id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load workspace.");
      } finally {
        setLoading(false);
      }
    }

    loadWorkspace();
  }, []);

  const selectedDataset = datasets.find(d => d.id === datasetId);

  const completedModels = useMemo(
    () => result?.comparisons.filter(m =>
      m.has_completed_run && m.metrics
    ) || [],
    [result]
  );

  const metricKeys = useMemo(() => {
    if (!result) return [];
    return Array.from(new Set(
      result.comparisons.flatMap(model =>
        model.metrics ? Object.keys(model.metrics) : []
      )
    )).filter(key =>
      result.comparisons.some(model =>
        typeof model.metrics?.[key] === "number"
      )
    );
  }, [result]);

  const scoreKeys = metricKeys.filter(key => !key.includes("latency"));
  const totalRecords = Math.max(
    0,
    ...completedModels.map(model => model.records_evaluated || 0)
  );

  const overallLeader = useMemo(() => {
    if (!scoreKeys.length || !completedModels.length) return null;

    const ranked = completedModels.map(model => {
      const values = scoreKeys
        .map(key => model.metrics?.[key])
        .filter((value): value is number => typeof value === "number");
      return {
        model,
        average: values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : -1
      };
    }).filter(item => item.average >= 0)
      .sort((a, b) => b.average - a.average);

    if (!ranked.length) return null;
    if (ranked.length > 1 &&
        Math.abs(ranked[0].average - ranked[1].average) < 0.0001) {
      return { name: "Tie", subtitle: "No overall leader", score: ranked[0].average };
    }
    return {
      name: ranked[0].model.model_name,
      subtitle: "Highest average benchmark score",
      score: ranked[0].average
    };
  }, [completedModels, scoreKeys]);

  const chartData = scoreKeys.map(key => {
    const row: Record<string, string | number> = { metric: metricName(key) };
    completedModels.forEach(model => {
      const value = model.metrics?.[key];
      if (typeof value === "number") row[model.model_name] = value;
    });
    return row;
  });

  async function runComparison() {
    if (!datasetId || selectedModels.length < 2) return;

    setComparing(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API}/model-comparison/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataset_id: datasetId,
          model_ids: selectedModels
        })
      });

      if (!response.ok) throw new Error(await getError(response));
      setResult(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Comparison failed.");
    } finally {
      setComparing(false);
    }
  }

  function toggleModel(id: string) {
    setSelectedModels(current => {
      if (current.includes(id)) return current.filter(item => item !== id);
      if (current.length >= 10) return current;
      return [...current, id];
    });
    setResult(null);
  }

  if (loading) {
    return (
      <main className="mi-page">
        <div className="mi-loading">
          <RefreshCw size={20} className="mi-spin" />
          Loading model intelligence workspace...
        </div>
      </main>
    );
  }

  return (
    <main className="mi-page">
      <header className="mi-header">
        <div>
          <div className="mi-breadcrumb">
            VERIMETRIX <span>/</span> MODEL INTELLIGENCE
          </div>
          <div className="mi-title-line">
            <div className="mi-title-icon"><Layers3 size={23} /></div>
            <div>
              <h1>Model Benchmark</h1>
              <p>Compare model quality, evaluation metrics and performance.</p>
            </div>
          </div>
        </div>
        <div className="mi-live-indicator">
          <span className="mi-live-dot" /> LIVE WORKSPACE
        </div>
      </header>

      <section className="mi-overview-grid">
        <article className="mi-overview-card">
          <div className="mi-overview-top">
            <span>Registered models</span><Cpu size={17} />
          </div>
          <strong>{models.length.toString().padStart(2, "0")}</strong>
          <small>Available in workspace</small>
        </article>
        <article className="mi-overview-card">
          <div className="mi-overview-top">
            <span>Benchmark datasets</span><Database size={17} />
          </div>
          <strong>{datasets.length.toString().padStart(2, "0")}</strong>
          <small>Available evaluation datasets</small>
        </article>
        <article className="mi-overview-card">
          <div className="mi-overview-top">
            <span>Completed evaluations</span><Activity size={17} />
          </div>
          <strong>{completedModels.length.toString().padStart(2, "0")}</strong>
          <small>In the latest report</small>
        </article>
        <article className="mi-overview-card mi-overview-highlight">
          <div className="mi-overview-top">
            <span>Overall leader</span><Trophy size={17} />
          </div>
          <strong className="mi-top-model-value">{overallLeader?.name || "—"}</strong>
          <small>{overallLeader?.subtitle || "Awaiting benchmark results"}</small>
        </article>
      </section>

      <section className="mi-config-panel">
        <div className="mi-panel-heading">
          <div>
            <div className="mi-section-overline">BENCHMARK CONFIGURATION</div>
            <h2>Configure your comparison</h2>
            <p>Run the same benchmark dataset against multiple registered models.</p>
          </div>
          <div className="mi-config-symbol"><Gauge size={22} /></div>
        </div>

        <div className="mi-config-grid">
          <div className="mi-dataset-field">
            <label htmlFor="mi-dataset">Evaluation dataset</label>
            <div className="mi-select-wrap">
              <select
                id="mi-dataset"
                value={datasetId}
                onChange={event => {
                  setDatasetId(event.target.value);
                  setResult(null);
                }}
              >
                {datasets.map(dataset => (
                  <option key={dataset.id} value={dataset.id}>{dataset.name}</option>
                ))}
              </select>
              <ChevronDown size={16} />
            </div>
            <div className="mi-dataset-meta">
              <Database size={13} />
              {selectedDataset?.records_count ?? "—"} benchmark records
            </div>
          </div>

          <div className="mi-model-field">
            <div className="mi-model-field-heading">
              <label>Models to benchmark</label>
              <span>{selectedModels.length} / 10 selected</span>
            </div>
            <div className="mi-model-select-grid">
              {models.map(model => {
                const selected = selectedModels.includes(model.id);
                return (
                  <button
                    type="button"
                    key={model.id}
                    className={`mi-model-choice ${selected ? "is-selected" : ""}`}
                    onClick={() => toggleModel(model.id)}
                    aria-pressed={selected}
                  >
                    <span className={`mi-provider-mark ${providerClass(model.provider)}`}>
                      {initials(model.provider)}
                    </span>
                    <span className="mi-model-choice-copy">
                      <strong>{model.name}</strong>
                      <small>{model.provider} · {model.model_identifier}</small>
                    </span>
                    <span className="mi-choice-check">
                      {selected && <CheckCircle2 size={17} />}
                    </span>
                  </button>
                );
              })}
              {!models.length && <p>No models registered yet.</p>}
            </div>
          </div>
        </div>

        <div className="mi-config-footer">
          <div className="mi-config-hint">
            <ShieldCheck size={15} />
            Select at least two models to run a fair comparison.
          </div>
          <button
            type="button"
            className="mi-run-button"
            onClick={runComparison}
            disabled={!datasetId || selectedModels.length < 2 || comparing}
          >
            {comparing
              ? <RefreshCw size={16} className="mi-spin" />
              : <Play size={15} />}
            {comparing ? "Running benchmark..." : "Run model comparison"}
          </button>
        </div>
      </section>

      {error && (
        <div className="mi-error">
          <strong>Benchmark error</strong><p>{error}</p>
        </div>
      )}

      {result ? (
        <>
          <section className="mi-results-heading">
            <div>
              <div className="mi-section-overline">LATEST BENCHMARK REPORT</div>
              <h2>Performance analysis</h2>
              <p>{result.dataset?.name || "Selected dataset"} · {completedModels.length} completed evaluation(s)</p>
            </div>
            <span className="mi-report-badge"><CheckCircle2 size={15} /> REPORT READY</span>
          </section>

          <section className="mi-result-summary">
            <div><span>Models compared</span><strong>{result.comparison_count}</strong></div>
            <div><span>Completed evaluations</span><strong>{completedModels.length}</strong></div>
            <div><span>Records evaluated</span><strong>{totalRecords || "—"}</strong></div>
            <div><span>Metrics available</span><strong>{metricKeys.length}</strong></div>
          </section>

          <section className="mi-model-results">
            <div className="mi-section-heading">
              <div>
                <h2>Model performance benchmark</h2>
                <p>Performance overview across the selected evaluation dataset.</p>
              </div>
              <span className="mi-section-tag"><Activity size={13} /> LIVE DATA</span>
            </div>

            <div className="mi-performance-grid">
              {result.comparisons.map((model, index) => {
                const color = modelColors[index % modelColors.length];
                const mainScore = scoreKeys.length
                  ? model.metrics?.[scoreKeys[0]]
                  : undefined;
                return (
                  <article className="mi-performance-card" key={model.model_id}>
                    <div className="mi-performance-card-header">
                      <div className={`mi-provider-mark large ${providerClass(model.provider)}`}>
                        {initials(model.provider)}
                      </div>
                      <div className="mi-performance-name">
                        <h3>{model.model_name}</h3>
                        <p>{model.provider} · {model.model_identifier}</p>
                      </div>
                      <span className={model.has_completed_run ? "mi-status-complete" : "mi-status-pending"}>
                        {model.has_completed_run ? "Completed" : "Pending"}
                      </span>
                    </div>

                    <div className="mi-gauge-section">
                      <GaugeScore
                        score={typeof mainScore === "number" ? mainScore : null}
                        color={color}
                        label={scoreKeys[0] ? metricName(scoreKeys[0]) : "Main score"}
                      />
                      <div className="mi-model-stat">
                        <span>Records evaluated</span>
                        <strong>{model.records_evaluated ?? "—"}</strong>
                        <span>Evaluation status</span>
                        <strong>{model.has_completed_run ? "Complete" : "Not available"}</strong>
                      </div>
                    </div>

                    <div className="mi-performance-divider" />
                    <div className="mi-metric-list">
                      {metricKeys.map(key => {
                        const value = model.metrics?.[key];
                        const isLatency = key.includes("latency");
                        const width = typeof value === "number" && !isLatency
                          ? Math.max(0, Math.min(100, value)) : 0;
                        return (
                          <div className="mi-metric-item" key={key}>
                            <div className="mi-metric-label-row">
                              <span>{metricName(key)}</span>
                              <strong>{typeof value === "number" ? displayMetric(key, value) : "—"}</strong>
                            </div>
                            {!isLatency && typeof value === "number" && (
                              <div className="mi-meter-track">
                                <div
                                  className="mi-meter-fill"
                                  style={{ width: `${width}%`, background: color }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {!model.has_completed_run && (
                      <p className="mi-no-evaluation">
                        {model.message || "No completed evaluation run is available."}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {chartData.length > 0 && (
            <section className="mi-chart-panel">
              <div className="mi-section-heading">
                <div>
                  <h2>Performance comparison</h2>
                  <p>Side-by-side benchmark scores across completed models.</p>
                </div>
                <BarChart3 size={21} />
              </div>
              <div className="mi-chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 12, right: 12, left: -18, bottom: 4 }}>
                    <CartesianGrid stroke="#25344a" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fill: "#a4b3c9", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#8190a8", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: "#101a2b", border: "1px solid #34445f",
                        borderRadius: 9, color: "#e9effa", fontSize: 12
                      }}
                      formatter={(value) => [`${Number(value).toFixed(2)}%`, "Score"]}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, color: "#aab8cd" }} />
                    {completedModels.map((model, index) => (
                      <Bar
                        key={model.model_id}
                        dataKey={model.model_name}
                        fill={modelColors[index % modelColors.length]}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={35}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mi-chart-footnote">
                Scores are percentages. Generation latency is reported separately in milliseconds.
              </div>
            </section>
          )}

          <section className="mi-leaders-panel">
            <div className="mi-section-heading">
              <div>
                <h2>Benchmark leaderboard</h2>
                <p>Metric leaders calculated from the returned evaluation scores.</p>
              </div>
              <Trophy size={21} />
            </div>

            <div className="mi-leader-table">
              <div className="mi-leader-row mi-leader-head">
                <span>METRIC</span>
                <span>LEADING MODEL</span>
                <span>BEST SCORE</span>
              </div>
              {metricKeys.map(key => {
                const best = result.best_per_metric?.[key];
                const backendWinners = (best?.winners || [])
                  .map(winner => winnerName(winner, result.comparisons))
                  .filter(Boolean);

                const ranked = completedModels
                  .filter(model => typeof model.metrics?.[key] === "number")
                  .sort((a, b) => {
                    const av = a.metrics?.[key] ?? 0;
                    const bv = b.metrics?.[key] ?? 0;
                    return key.includes("latency") ? av - bv : bv - av;
                  });

                const bestValue = typeof best?.best_score === "number"
                  ? best.best_score
                  : ranked[0]?.metrics?.[key];

                const tiedModels = typeof bestValue === "number"
                  ? ranked.filter(model =>
                      Math.abs((model.metrics?.[key] ?? 0) - bestValue) < 0.0001
                    )
                  : [];

                const names = backendWinners.length > 0
                  ? [...new Set(backendWinners)]
                  : tiedModels.map(model => model.model_name);

                return (
                  <div className="mi-leader-row" key={key}>
                    <div className="mi-leader-metric">
                      <span className="mi-leader-icon"><Zap size={14} /></span>
                      <div>
                        <strong>{metricName(key)}</strong>
                        <small>{metricDescriptions[key] || "Benchmark evaluation metric."}</small>
                      </div>
                    </div>
                    <div className="mi-leader-winner">
                      <Trophy size={14} />
                      <strong>{names.length > 1 ? `Tie · ${names.join(" / ")}` : names[0] || "No winner"}</strong>
                    </div>
                    <span className="mi-leader-score">
                      {typeof bestValue === "number" ? displayMetric(key, bestValue) : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mi-method-panel">
            <div className="mi-method-icon"><ShieldCheck size={19} /></div>
            <div>
              <h3>Evaluation methodology & transparency</h3>
              <p>{result.metric_interpretation ||
                "Scores are derived from completed evaluation runs associated with the selected models and dataset."}</p>
              <small>
                Method: {result.comparison_method || "Latest completed evaluation"}
                {" · "}Lexical overlap metrics do not independently establish semantic correctness.
              </small>
            </div>
          </section>
        </>
      ) : (
        <section className="mi-empty-state">
          <div className="mi-empty-visual">
            <div className="mi-empty-ring"><BarChart3 size={28} /></div>
            <span className="mi-empty-spark spark-one"><Sparkles size={15} /></span>
            <span className="mi-empty-spark spark-two"><Activity size={15} /></span>
          </div>
          <div className="mi-section-overline">MODEL INTELLIGENCE</div>
          <h2>Your benchmark workspace is ready</h2>
          <p>Select a dataset and at least two AI models to generate a performance report.</p>
          <div className="mi-empty-features">
            <span><CheckCircle2 size={14} /> Model benchmarking</span>
            <span><CheckCircle2 size={14} /> Metric analysis</span>
            <span><CheckCircle2 size={14} /> Performance insights</span>
          </div>
        </section>
      )}
    </main>
  );
}
