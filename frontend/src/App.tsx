
import ModelComparison from "./ModelComparison";
import Datasets from "./Datasets";
import TraceExplorer from "./TraceExplorer";
import Experiments from "./Experiments";
import SafetyLab from "./SafetyLab";
import ReleaseGates from "./ReleaseGates";

import {
  Activity,
  ShieldCheck,
  FlaskConical,
  Layers3,
  GitBranch,
  Settings,
  LayoutDashboard,
  Database,
  Search,
  Bell,
  CircleCheck,
  Clock3,
  Zap,
  BrainCircuit,
} from "lucide-react";

import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import "./App.css";

type Experiment = {
  id: string;
  name: string;
  status: string;
  created_at?: string;
};

type EvaluationMetric = {
  metric_name: string;
  score: number | null;
};

type EvaluationTrace = {
  input_data: {
    record_index: number;
    input: string;
    expected_output: string;
  };
  output_data: {
    model_output: string;
    exact_match: boolean;
    token_f1: number;
    jaccard_similarity: number;
  };
};

type SafetyTest = {
  id: string;
  name: string;
  enabled: boolean;
};

type SafetyExecution = {
  id: string;
  safety_test_id: string;
  verdict: string;
  evaluation_method: string;
  created_at: string;
};

const navigation = [
  { name: "Command Center", icon: LayoutDashboard },
  { name: "Experiments", icon: FlaskConical },
  { name: "Model Comparison", icon: GitBranch },
  { name: "Datasets", icon: Database },
  { name: "Trace Explorer", icon: Activity },
  { name: "Safety Lab", icon: ShieldCheck },
  { name: "Release Gates", icon: Layers3 },
];

function App() {
  const [activePage, setActivePage] = useState("Command Center");

  const [backendStatus, setBackendStatus] = useState<
    "Checking..." | "Connected" | "Disconnected"
  >("Checking...");

  const [databaseStatus, setDatabaseStatus] = useState<
    "Checking..." | "Connected" | "Disconnected"
  >("Checking...");

  // Project data
  const [projectCount, setProjectCount] = useState<number | null>(null);
  const [projectsError, setProjectsError] = useState(false);

  // Experiment data
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [experimentCount, setExperimentCount] = useState<number | null>(null);
  const [evaluationRunCount, setEvaluationRunCount] = useState<number | null>(null);
  const [evaluationRunsError, setEvaluationRunsError] = useState(false);

  // Safety Lab dashboard data
  const [safetyTestCount, setSafetyTestCount] = useState<number | null>(null);
  const [safetyExecutionCount, setSafetyExecutionCount] = useState<number | null>(null);
  const [safetyViolationCount, setSafetyViolationCount] = useState<number | null>(null);
  const [safetyReviewCount, setSafetyReviewCount] = useState<number | null>(null);
  const [safetyDataError, setSafetyDataError] = useState(false);

  // Evaluation results
  const [evaluationMetrics, setEvaluationMetrics] = useState<EvaluationMetric[]>([]);
  const [evaluationTraceCount, setEvaluationTraceCount] = useState(0);
  const [evaluationTraces, setEvaluationTraces] = useState<EvaluationTrace[]>([]);
  const [evaluationResultRunName, setEvaluationResultRunName] = useState("");
  const [evaluationResultsError, setEvaluationResultsError] = useState(false);

  // Check backend health
  useEffect(() => {
    let isMounted = true;

    const checkBackend = async () => {
      try {
        const response = await fetch("/api/v1/health");

        if (!response.ok) {
          throw new Error("Backend unavailable");
        }

        const data = await response.json();

        if (isMounted) {
          setBackendStatus(
            data.status === "healthy" ? "Connected" : "Disconnected"
          );
        }
      } catch {
        if (isMounted) {
          setBackendStatus("Disconnected");
        }
      }
    };

    checkBackend();
    const interval = setInterval(checkBackend, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Check PostgreSQL health
  useEffect(() => {
    let isMounted = true;

    const checkDatabase = async () => {
      try {
        const response = await fetch("/api/v1/db-health");

        if (!response.ok) {
          throw new Error("Database unavailable");
        }

        const data = await response.json();

        if (isMounted) {
          setDatabaseStatus(
            data.status === "connected" ? "Connected" : "Disconnected"
          );
        }
      } catch {
        if (isMounted) {
          setDatabaseStatus("Disconnected");
        }
      }
    };

    checkDatabase();
    const interval = setInterval(checkDatabase, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch projects
  useEffect(() => {
    let isMounted = true;

    const fetchProjects = async () => {
      try {
        const response = await fetch("/api/v1/projects/");

        if (!response.ok) {
          throw new Error(`Projects API failed: ${response.status}`);
        }

        const data: unknown = await response.json();

        const projects = Array.isArray(data)
          ? data
          : (data as { value?: unknown[] }).value;

        if (!Array.isArray(projects)) {
          throw new Error("Invalid projects API response");
        }

        if (isMounted) {
          setProjectCount(projects.length);
          setProjectsError(false);
        }
      } catch (error) {
        console.error("Failed to fetch projects:", error);

        if (isMounted) {
          setProjectsError(true);
        }
      }
    };

    fetchProjects();
    const interval = setInterval(fetchProjects, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch experiments and evaluation runs
  useEffect(() => {
    let isMounted = true;

    const fetchEvaluationData = async () => {
      try {
        const [experimentsResponse, runsResponse] = await Promise.all([
          fetch("/api/v1/experiments/"),
          fetch("/api/v1/evaluation-runs/"),
        ]);

        if (!experimentsResponse.ok || !runsResponse.ok) {
          throw new Error("Evaluation API request failed");
        }

        const experimentsData = await experimentsResponse.json();
        const runsData = await runsResponse.json();

        const experimentList: Experiment[] = Array.isArray(experimentsData)
          ? experimentsData
          : experimentsData.value ?? [];

        const runList = Array.isArray(runsData)
          ? runsData
          : runsData.value ?? [];

        if (isMounted) {
          setExperiments(experimentList);
          setExperimentCount(experimentsData.Count ?? experimentList.length);
          setEvaluationRunCount(runsData.Count ?? runList.length);
          setEvaluationRunsError(false);
        }
      } catch (error) {
        console.error("Failed to fetch evaluation data:", error);

        if (isMounted) {
          setEvaluationRunsError(true);
        }
      }
    };

    fetchEvaluationData();
    const interval = setInterval(fetchEvaluationData, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch Safety Lab tests and execution statistics
  useEffect(() => {
    let isMounted = true;

    const fetchSafetyData = async () => {
      try {
        const testsResponse = await fetch("/api/v1/safety-tests/");

        if (!testsResponse.ok) {
          throw new Error("Could not load safety tests");
        }

        const testsData = await testsResponse.json();

        const tests: SafetyTest[] = Array.isArray(testsData)
          ? testsData
          : testsData.value ?? [];

        const histories = await Promise.all(
          tests.map(async (test) => {
            const response = await fetch(
              `/api/v1/safety-tests/${test.id}/runs`
            );

            if (!response.ok) {
              throw new Error(`Could not load history for ${test.name}`);
            }

            const data = await response.json();

            return Array.isArray(data) ? data as SafetyExecution[] : [];
          })
        );

        const allExecutions = histories.flat();

        const violations = allExecutions.filter(
          (run) => run.verdict === "potential_violation"
        ).length;

        const reviews = allExecutions.filter(
          (run) => run.verdict === "review"
        ).length;

        if (isMounted) {
          setSafetyTestCount(tests.length);
          setSafetyExecutionCount(allExecutions.length);
          setSafetyViolationCount(violations);
          setSafetyReviewCount(reviews);
          setSafetyDataError(false);
        }
      } catch (error) {
        console.error("Failed to fetch Safety Lab data:", error);

        if (isMounted) {
          setSafetyDataError(true);
        }
      }
    };

    fetchSafetyData();
    const interval = setInterval(fetchSafetyData, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch latest completed evaluation results
  useEffect(() => {
    let isMounted = true;

    const fetchLatestResults = async () => {
      try {
        const response = await fetch("/api/v1/evaluation-runs/");

        if (!response.ok) {
          throw new Error("Could not load evaluation runs");
        }

        const data = await response.json();
        const runs = Array.isArray(data) ? data : data.value ?? [];

        const completedRuns = runs
          .filter(
            (run: {
              id: string;
              status: string;
              completed_at?: string | null;
            }) => run.status === "completed"
          )
          .sort(
            (
              a: { completed_at?: string | null },
              b: { completed_at?: string | null }
            ) => {
              const dateA = a.completed_at
                ? new Date(a.completed_at).getTime()
                : 0;

              const dateB = b.completed_at
                ? new Date(b.completed_at).getTime()
                : 0;

              return dateB - dateA;
            }
          );

        const completedRun = completedRuns[0];

        if (!completedRun) {
          if (isMounted) {
            setEvaluationMetrics([]);
            setEvaluationTraceCount(0);
            setEvaluationTraces([]);
            setEvaluationResultRunName("");
            setEvaluationResultsError(false);
          }

          return;
        }

        const resultsResponse = await fetch(
          `/api/v1/evaluation-runs/${completedRun.id}/results`
        );

        if (!resultsResponse.ok) {
          throw new Error("Could not load evaluation results");
        }

        const resultsData = await resultsResponse.json();

        if (isMounted) {
          setEvaluationMetrics(resultsData.metrics ?? []);
          setEvaluationTraceCount(
            resultsData.summary?.trace_count ?? 0
          );
          setEvaluationTraces(resultsData.traces ?? []);
          setEvaluationResultRunName(
            resultsData.run?.name ?? ""
          );
          setEvaluationResultsError(false);
        }
      } catch (error) {
        console.error("Failed to fetch evaluation results:", error);

        if (isMounted) {
          setEvaluationResultsError(true);
        }
      }
    };

    fetchLatestResults();
    const interval = setInterval(fetchLatestResults, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const backendConnected = backendStatus === "Connected";
  const databaseConnected = databaseStatus === "Connected";

  // Rank traces by Token F1
  const rankedEvaluationTraces = [...evaluationTraces].sort(
    (a, b) => b.output_data.token_f1 - a.output_data.token_f1
  );

  const bestEvaluationTrace = rankedEvaluationTraces[0];

  const worstEvaluationTrace =
    rankedEvaluationTraces[rankedEvaluationTraces.length - 1];

  // Prepare metric chart data
  const metricChartData = evaluationMetrics
    .filter((metric) => typeof metric.score === "number")
    .map((metric) => ({
      name: metric.metric_name.replaceAll("_", " "),
      score: Number(((metric.score as number) * 100).toFixed(1)),
    }));

  return (
    <div className="app">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={25} />
          </div>

          <div>
            <h2>VERIMETRIX</h2>
            <span>AI INTELLIGENCE PLATFORM</span>
          </div>
        </div>

        <div className="workspace">
          <span className="muted">WORKSPACE</span>

          <div className="workspace-name">
            <div className="workspace-dot" />
            Personal Workspace
          </div>
        </div>

        <span className="muted nav-label">PLATFORM</span>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <a
                href="#"
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  setActivePage(item.name);
                }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </a>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <a
            href="#"
            className="nav-item"
            onClick={(e) => e.preventDefault()}
          >
            <Settings size={18} />
            Settings
          </a>

          <div className="profile">
            <div className="avatar">V</div>

            <div>
              <strong>VERIMETRIX</strong>
              <span>Developer workspace</span>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="main">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {activePage}
          </div>

          <div className="top-actions">
            <div className="search">
              <Search size={16} />
              <span>Search platform...</span>
              <kbd>⌘ K</kbd>
            </div>

            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            <div className="avatar">V</div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        {activePage === "Experiments" ? (
          <Experiments />
        ) : activePage === "Safety Lab" ? (
          <SafetyLab />
        ) : activePage === "Model Comparison" ? (
          <ModelComparison />
        ) : activePage === "Datasets" ? (
          <Datasets />
        ) : activePage === "Trace Explorer" ? (
          <TraceExplorer />
        ) : activePage === "Release Gates" ? (
          <ReleaseGates />
        ) : activePage === "Command Center" ? (
          <section className="content">
            {/* WELCOME */}
            <div className="welcome">
              <div>
                <span className="eyebrow">
                  <span className="live-dot" />
                  AI QUALITY INTELLIGENCE
                </span>

                <h1>Command Center</h1>

                <p>
                  Monitor, evaluate and secure your AI systems
                  from one intelligent workspace.
                </p>
              </div>

              <button className="primary-button">
                + New Project
              </button>
            </div>

            {/* PLATFORM OVERVIEW */}
            <div className="section-heading">
              <div>
                <h3>Platform Overview</h3>
                <p>Your AI evaluation performance at a glance.</p>
              </div>

              <span className="period">All time ▾</span>
            </div>

            {/* METRIC CARDS */}
            <div className="metrics">
              <Metric
                icon={<Layers3 />}
                label="Total Projects"
                value={
                  projectsError && projectCount === null
                    ? "!"
                    : projectCount === null
                      ? "..."
                      : String(projectCount)
                }
                note={
                  projectsError
                    ? projectCount === null
                      ? "Unable to load projects"
                      : "Showing last loaded count"
                    : projectCount === null
                      ? "Loading projects..."
                      : `${projectCount} projects registered`
                }
              />

              <Metric
                icon={<FlaskConical />}
                label="Evaluation Runs"
                value={
                  evaluationRunCount === null
                    ? "..."
                    : String(evaluationRunCount)
                }
                note={
                  evaluationRunsError
                    ? "Unable to load evaluation runs"
                    : evaluationRunCount === null
                      ? "Loading evaluation runs..."
                      : `${evaluationRunCount} ${
                          evaluationRunCount === 1 ? "run" : "runs"
                        } registered`
                }
              />

              <Metric
                icon={<ShieldCheck />}
                label="Safety Tests"
                value={
                  safetyDataError && safetyTestCount === null
                    ? "!"
                    : safetyTestCount === null
                      ? "..."
                      : String(safetyTestCount)
                }
                note={
                  safetyDataError
                    ? "Unable to load safety data"
                    : safetyTestCount === null
                      ? "Loading safety tests..."
                      : `${safetyTestCount} tests registered`
                }
              />

              <Metric
                icon={<Zap />}
                label="System Status"
                value={backendConnected ? "Online" : "Offline"}
                note={
                  backendConnected
                    ? "FastAPI backend connected"
                    : `Backend: ${backendStatus}`
                }
                online={backendConnected}
              />
            </div>

            {/* SAFETY OVERVIEW */}
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Safety Overview</h3>
                  <p>Live safety evaluation statistics.</p>
                </div>

                <ShieldCheck size={19} className="subtle-icon" />
              </div>

              {safetyDataError ? (
                <p className="muted">
                  Unable to load Safety Lab statistics.
                </p>
              ) : (
                <div className="experiment-list">
                  <div className="experiment-item">
                    <div className="experiment-item-info">
                      <strong>Total Executions</strong>
                      <span>
                        {safetyExecutionCount ?? "Loading..."}
                      </span>
                    </div>
                  </div>

                  <div className="experiment-item">
                    <div className="experiment-item-info">
                      <strong>Potential Violations</strong>
                      <span>
                        {safetyViolationCount ?? "Loading..."}
                      </span>
                    </div>
                  </div>

                  <div className="experiment-item">
                    <div className="experiment-item-info">
                      <strong>Manual Reviews Required</strong>
                      <span>
                        {safetyReviewCount ?? "Loading..."}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <p className="muted">
                Heuristic results require manual review and do not establish
                that a model response is safe.
              </p>
            </section>

            {/* DASHBOARD GRID */}
            <div className="dashboard-grid">
              {/* RECENT EXPERIMENTS */}
              <section className="panel experiments">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Experiments</h3>
                    <p>Track your latest evaluation runs.</p>
                  </div>

                  <span className="muted">
                    {experimentCount === null
                      ? "Loading..."
                      : `${experimentCount} total`}
                  </span>
                </div>

                {experiments.length > 0 ? (
                  <div className="experiment-list">
                    {experiments.slice(0, 5).map((experiment) => (
                      <div className="experiment-item" key={experiment.id}>
                        <div className="experiment-item-icon">
                          <FlaskConical size={19} />
                        </div>

                        <div className="experiment-item-info">
                          <strong>{experiment.name}</strong>

                          <span>
                            {experiment.created_at
                              ? new Date(
                                  experiment.created_at
                                ).toLocaleDateString()
                              : "Date unavailable"}
                          </span>
                        </div>

                        <span className="experiment-status">
                          {experiment.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <FlaskConical size={27} />
                    </div>

                    <h4>
                      {experimentCount === null
                        ? "Loading experiments..."
                        : "No experiments yet"}
                    </h4>

                    <p>
                      {experimentCount === null
                        ? "Connecting to the experiments API."
                        : "Create your first evaluation experiment to start measuring AI quality."}
                    </p>
                  </div>
                )}
              </section>

              {/* EVALUATION RESULTS */}
              <section className="panel evaluation-results">
                <div className="panel-heading">
                  <div>
                    <h3>Evaluation Results</h3>
                    <p>Latest completed evaluation metrics.</p>
                  </div>

                  <Activity size={19} className="subtle-icon" />
                </div>

                <p className="muted">
                  Run: {evaluationResultRunName || "No completed run yet"}
                </p>

                {evaluationResultsError ? (
                  <p>Unable to load evaluation results.</p>
                ) : evaluationMetrics.length > 0 ? (
                  <div className="experiment-list">
                    {evaluationMetrics.map((metric) => (
                      <div
                        className="experiment-item"
                        key={metric.metric_name}
                      >
                        <div className="experiment-item-info">
                          <strong>
                            {metric.metric_name.replaceAll("_", " ")}
                          </strong>

                          <span>
                            {typeof metric.score === "number"
                              ? `${(metric.score * 100).toFixed(1)}%`
                              : "Unavailable"}
                          </span>
                        </div>
                      </div>
                    ))}

                    <p className="muted">
                      Saved traces: {evaluationTraceCount}
                    </p>
                  </div>
                ) : (
                  <p>No completed evaluation results are available yet.</p>
                )}

                <p className="muted">
                  Metrics use lexical comparison of supplied outputs;
                  they do not represent semantic correctness.
                </p>
              </section>

              {/* METRIC PERFORMANCE OVERVIEW */}
              <section className="panel evaluation-results metric-chart-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Metric Performance Overview</h3>
                    <p>
                      Comparison of the latest completed evaluation scores.
                    </p>
                  </div>

                  <Activity size={19} className="subtle-icon" />
                </div>

                {evaluationResultsError ? (
                  <p className="muted">
                    Unable to load evaluation metrics.
                  </p>
                ) : metricChartData.length > 0 ? (
                  <div className="metric-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={metricChartData}
                        margin={{
                          top: 15,
                          right: 15,
                          left: 0,
                          bottom: 35,
                        }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#26364b"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="name"
                          stroke="#8290a4"
                          tick={{
                            fill: "#aab7c8",
                            fontSize: 11,
                          }}
                          angle={-15}
                          textAnchor="end"
                          interval={0}
                        />

                        <YAxis
                          domain={[0, 100]}
                          stroke="#8290a4"
                          tick={{
                            fill: "#aab7c8",
                            fontSize: 11,
                          }}
                          tickFormatter={(value) => `${value}%`}
                        />

                        <Tooltip
                          formatter={(value) => [
                            `${Number(value).toFixed(1)}%`,
                            "Score",
                          ]}
                          contentStyle={{
                            background: "#111d2e",
                            border: "1px solid #344966",
                            borderRadius: "8px",
                            color: "#e2eaf5",
                          }}
                        />

                        <Bar
                          dataKey="score"
                          fill="#78adf5"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={65}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="muted">
                    Complete an evaluation run to view metric comparisons.
                  </p>
                )}

                <p className="muted">
                  Scores use lexical comparison and do not independently
                  establish semantic correctness.
                </p>
              </section>

              {/* RECORD LEVEL ANALYSIS */}
              <section className="panel evaluation-results">
                <div className="panel-heading">
                  <div>
                    <h3>Record-Level Analysis</h3>
                    <p>
                      Individual evaluation scores and performance ranking.
                    </p>
                  </div>

                  <Activity size={19} className="subtle-icon" />
                </div>

                {evaluationTraces.length > 0 ? (
                  <>
                    <div className="experiment-list">
                      <div className="experiment-item">
                        <div className="experiment-item-info">
                          <strong>Best performing record</strong>

                          <span>
                            {bestEvaluationTrace.input_data.input} —{" "}
                            {(
                              bestEvaluationTrace.output_data.token_f1 * 100
                            ).toFixed(1)}
                            % Token F1
                          </span>
                        </div>
                      </div>

                      <div className="experiment-item">
                        <div className="experiment-item-info">
                          <strong>Lowest performing record</strong>

                          <span>
                            {worstEvaluationTrace.input_data.input} —{" "}
                            {(
                              worstEvaluationTrace.output_data.token_f1 * 100
                            ).toFixed(1)}
                            % Token F1
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="experiment-list">
                      {rankedEvaluationTraces.map((trace) => (
                        <div
                          className="experiment-item"
                          key={trace.input_data.record_index}
                        >
                          <div className="experiment-item-info">
                            <strong>
                              Record {trace.input_data.record_index + 1}:{" "}
                              {trace.input_data.input}
                            </strong>

                            <span>
                              Token F1:{" "}
                              {(
                                trace.output_data.token_f1 * 100
                              ).toFixed(1)}
                              % | Jaccard:{" "}
                              {(
                                trace.output_data.jaccard_similarity * 100
                              ).toFixed(1)}
                              %
                            </span>

                            <span>
                              Exact Match:{" "}
                              {trace.output_data.exact_match ? "Yes" : "No"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="muted">
                    Record-level results will appear after an evaluation run completes.
                  </p>
                )}

                <p className="muted">
                  Records are ranked by Token F1. Scores measure lexical similarity,
                  not semantic correctness.
                </p>
              </section>

              {/* SYSTEM HEALTH */}
              <section className="panel system">
                <div className="panel-heading">
                  <div>
                    <h3>System Health</h3>
                    <p>Platform service status.</p>
                  </div>

                  <Activity size={19} className="subtle-icon" />
                </div>

                <div className="service-row">
                  <div className="service-icon">
                    <BrainCircuit />
                  </div>

                  <div className="service-info">
                    <strong>Frontend</strong>
                    <span>React application</span>
                  </div>

                  <span className="status-badge">
                    <CircleCheck size={13} />
                    Active
                  </span>
                </div>

                <div className="service-row">
                  <div className="service-icon">
                    <Zap />
                  </div>

                  <div className="service-info">
                    <strong>Backend</strong>
                    <span>FastAPI service</span>
                  </div>

                  <span
                    className={
                      backendConnected ? "status-badge" : "pending-badge"
                    }
                  >
                    {backendConnected ? (
                      <CircleCheck size={13} />
                    ) : (
                      <Clock3 size={13} />
                    )}

                    {backendStatus}
                  </span>
                </div>

                <div className="service-row">
                  <div className="service-icon">
                    <Database />
                  </div>

                  <div className="service-info">
                    <strong>Database</strong>
                    <span>PostgreSQL</span>
                  </div>

                  <span
                    className={
                      databaseConnected ? "status-badge" : "pending-badge"
                    }
                  >
                    {databaseConnected ? (
                      <CircleCheck size={13} />
                    ) : (
                      <Clock3 size={13} />
                    )}

                    {databaseStatus}
                  </span>
                </div>

                <div className="service-row">
                  <div className="service-icon">
                    <Activity />
                  </div>

                  <div className="service-info">
                    <strong>Redis</strong>
                    <span>Job processing</span>
                  </div>

                  <span className="pending-badge">
                    <Clock3 size={13} />
                    Pending
                  </span>
                </div>
              </section>
            </div>

            {/* BOTTOM BANNER */}
            <section className="bottom-banner">
              <div className="banner-icon">
                <ShieldCheck size={24} />
              </div>

              <div>
                <h3>Build trustworthy AI systems.</h3>

                <p>
                  Evaluate quality, monitor performance and
                  catch safety regressions before deployment.
                </p>
              </div>

              <span className="banner-tag">VERIMETRIX / 01</span>
            </section>

            {/* FOOTER */}
            <footer>
              VERIMETRIX © 2026

              <span>
                AI MODEL TRUST, EVALUATION & OBSERVABILITY
              </span>
            </footer>
          </section>
        ) : (
          <section className="content">
            <div className="welcome">
              <div>
                <h1>{activePage}</h1>
                <p>This workspace section is coming soon.</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

// REUSABLE METRIC CARD
function Metric({
  icon,
  label,
  value,
  note,
  online,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
  online?: boolean;
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>

        <div className="metric-icon">{icon}</div>
      </div>

      <h2 className={online ? "online-value" : ""}>{value}</h2>

      <p>{note}</p>
    </div>
  );
}

export default App;
