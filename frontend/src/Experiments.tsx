import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Beaker,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Database,
  FileText,
  FlaskConical,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  
  X,
  Zap,
} from "lucide-react";
import "./Experiments.css";

type Project = {
  id: string;
  name: string;
};

type DatasetRecord = {
  input: string;
  expected_output: string;
};

type Dataset = {
  id: string;
  project_id: string;
  name: string;
  description?: string | null;
  records_count: number;
  data: {
    records?: DatasetRecord[];
  };
};

type Experiment = {
  id: string;
  project_id: string;
  name: string;
  description?: string | null;
  configuration: Record<string, unknown>;
  status: string;
  created_at: string;
};

type EvaluationRun = {
  id: string;
  experiment_id: string;
  name: string;
  status: string;
  configuration: Record<string, unknown>;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
};

type EvaluationMetric = {
  metric_name: string;
  score: number | null;
  details?: Record<string, unknown>;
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

type EvaluationResults = {
  run?: {
    id: string;
    name: string;
    status: string;
  };
  metrics?: EvaluationMetric[];
  traces?: EvaluationTrace[];
  summary?: {
    trace_count?: number;
  };
};

type ExecutionResponse = {
  run_id: string;
  status: string;
  model: string;
  dataset: string;
  records_evaluated: number;
  metrics: Record<string, number>;
  metric_interpretation: string;
};

const API = "/api/v1";

async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const body = await response.json();
      message =
        typeof body.detail === "string"
          ? body.detail
          : JSON.stringify(body.detail ?? body);
    } catch {
      // Keep the default request error.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function formatDate(value?: string | null) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString();
}

function formatMetricName(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function percentage(value: number | null | undefined) {
  if (typeof value !== "number") return "—";
  return `${(value * 100).toFixed(1)}%`;
}

function statusClass(status: string) {
  const normalized = status.toLowerCase();

  if (normalized === "completed") return "studio-status completed";
  if (normalized === "running") return "studio-status running";
  if (normalized === "failed") return "studio-status failed";

  return "studio-status pending";
}

function AppError({ message }: { message: string }) {
  return (
    <div className="studio-error">
      <CircleAlert size={17} />
      <span>{message}</span>
    </div>
  );
}

export default function Experiments() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [runs, setRuns] = useState<EvaluationRun[]>([]);

  const [selectedExperimentId, setSelectedExperimentId] = useState("");
  const [selectedRunId, setSelectedRunId] = useState("");

  const [results, setResults] = useState<EvaluationResults | null>(null);
  const [executionSummary, setExecutionSummary] =
    useState<ExecutionResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creatingExperiment, setCreatingExperiment] = useState(false);
  const [creatingRun, setCreatingRun] = useState(false);
  const [executing, setExecuting] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [newExperiment, setNewExperiment] = useState({
    name: "",
    description: "",
    project_id: "",
    dataset_id: "",
  });

  const [runName, setRunName] = useState("Evaluation Run");
  const [modelOutputs, setModelOutputs] = useState("");

  const selectedExperiment = experiments.find(
    (experiment) => experiment.id === selectedExperimentId
  );

  const selectedDataset = datasets.find(
    (dataset) =>
      dataset.id === selectedExperiment?.configuration?.dataset_id
  );

  const selectedRun = runs.find((run) => run.id === selectedRunId);

  const experimentRuns = useMemo(
    () =>
      runs
        .filter((run) => run.experiment_id === selectedExperimentId)
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        ),
    [runs, selectedExperimentId]
  );

  const filteredExperiments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return experiments;

    return experiments.filter((experiment) =>
      `${experiment.name} ${experiment.description ?? ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [experiments, search]);

  const completedRuns = runs.filter(
    (run) => run.status === "completed"
  ).length;

  const pendingRuns = runs.filter(
    (run) => run.status === "pending" || run.status === "queued"
  ).length;

  const loadWorkspace = async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [projectData, datasetData, experimentData, runData] =
        await Promise.all([
          apiRequest<Project[]>("/projects/"),
          apiRequest<Dataset[]>("/datasets/"),
          apiRequest<Experiment[]>("/experiments/"),
          apiRequest<EvaluationRun[]>("/evaluation-runs/"),
        ]);

      setProjects(Array.isArray(projectData) ? projectData : []);
      setDatasets(Array.isArray(datasetData) ? datasetData : []);
      setExperiments(Array.isArray(experimentData) ? experimentData : []);
      setRuns(Array.isArray(runData) ? runData : []);

      setSelectedExperimentId((current) => {
        if (
          current &&
          experimentData.some((item) => item.id === current)
        ) {
          return current;
        }

        return experimentData[0]?.id ?? "";
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Experiment Studio data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  useEffect(() => {
    setSelectedRunId("");
    setResults(null);
    setExecutionSummary(null);
    setModelOutputs("");
  }, [selectedExperimentId]);

  useEffect(() => {
    if (!selectedRunId) {
      setResults(null);
      return;
    }

    const run = runs.find((item) => item.id === selectedRunId);

    if (run?.status === "completed") {
      void loadRunResults(selectedRunId);
    } else {
      setResults(null);
      setExecutionSummary(null);
    }
  }, [selectedRunId, runs]);

  const loadRunResults = async (runId: string) => {
    try {
      const data = await apiRequest<EvaluationResults>(
        `/evaluation-runs/${runId}/results`
      );

      setResults(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load evaluation results."
      );
    }
  };

  const createExperiment = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!newExperiment.project_id || !newExperiment.dataset_id) {
      setError("Select a project and dataset before creating the experiment.");
      return;
    }

    setCreatingExperiment(true);
    setError("");
    setSuccess("");

    try {
      const created = await apiRequest<Experiment>("/experiments/", {
        method: "POST",
        body: JSON.stringify({
          project_id: newExperiment.project_id,
          name: newExperiment.name.trim(),
          description: newExperiment.description.trim() || null,
          configuration: {
            dataset_id: newExperiment.dataset_id,
          },
        }),
      });

      await loadWorkspace(true);

      setSelectedExperimentId(created.id);
      setShowCreateForm(false);
      setNewExperiment({
        name: "",
        description: "",
        project_id: "",
        dataset_id: "",
      });

      setSuccess("Experiment created successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create experiment."
      );
    } finally {
      setCreatingExperiment(false);
    }
  };

  const createEvaluationRun = async () => {
    if (!selectedExperiment) {
      setError("Select an experiment first.");
      return;
    }

    if (!selectedDataset) {
      setError(
        "This experiment does not have a valid dataset configured. Create a new experiment and select a dataset."
      );
      return;
    }

    setCreatingRun(true);
    setError("");
    setSuccess("");

    try {
      const created = await apiRequest<EvaluationRun>(
        "/evaluation-runs/",
        {
          method: "POST",
          body: JSON.stringify({
            experiment_id: selectedExperiment.id,
            name: runName.trim() || "Evaluation Run",
            configuration: {},
          }),
        }
      );

      await loadWorkspace(true);
      setSelectedExperimentId(selectedExperiment.id);
      setSelectedRunId(created.id);
      setSuccess("Evaluation run created. Submit outputs to execute it.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create evaluation run."
      );
    } finally {
      setCreatingRun(false);
    }
  };

  const executeEvaluation = async () => {
    if (!selectedRun || !selectedDataset) {
      setError("Select a run and ensure its experiment has a dataset.");
      return;
    }

    const outputs = modelOutputs
      .split(/\r?\n/)
      .map((output) => output.trim())
      .filter(Boolean);

    const expectedCount = selectedDataset.data?.records?.length ?? 0;

    if (expectedCount === 0) {
      setError("The selected dataset does not contain valid records.");
      return;
    }

    if (outputs.length !== expectedCount) {
      setError(
        `This dataset contains ${expectedCount} records. Enter exactly ${expectedCount} non-empty model outputs, one per line.`
      );
      return;
    }

    setExecuting(true);
    setError("");
    setSuccess("");
    setResults(null);
    setExecutionSummary(null);

    try {
      const response = await apiRequest<ExecutionResponse>(
        `/evaluation-runs/${selectedRun.id}/execute`,
        {
          method: "POST",
          body: JSON.stringify({
            model_outputs: outputs,
          }),
        }
      );

      setExecutionSummary(response);

      await loadWorkspace(true);
      await loadRunResults(selectedRun.id);

      setSuccess("Evaluation completed. Results have been saved.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Evaluation execution failed."
      );

      await loadWorkspace(true);
    } finally {
      setExecuting(false);
    }
  };

  const projectName = (projectId: string) =>
    projects.find((project) => project.id === projectId)?.name ??
    "Unknown project";

  const datasetRecordCount =
    selectedDataset?.data?.records?.length ??
    selectedDataset?.records_count ??
    0;

  return (
    <section className="content experiment-studio">
      <div className="studio-hero">
        <div>
          <div className="studio-eyebrow">
            <span className="studio-live-dot" />
            EXPERIMENTATION WORKSPACE
          </div>

          <h1>Experiment Studio</h1>

          <p>
            Design evaluation experiments, execute model outputs and
            inspect measurable AI quality results.
          </p>
        </div>

        <div className="studio-hero-actions">
          <button
            className="studio-secondary-button"
            onClick={() => void loadWorkspace(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "studio-spin" : ""}
            />
            Refresh
          </button>

          <button
            className="studio-primary-button"
            onClick={() => {
              setError("");
              setSuccess("");
              setShowCreateForm(true);
            }}
          >
            <Plus size={17} />
            New Experiment
          </button>
        </div>
      </div>

      {error && <AppError message={error} />}

      {success && (
        <div className="studio-success">
          <CheckCircle2 size={17} />
          {success}
          <button
            aria-label="Dismiss success message"
            onClick={() => setSuccess("")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="studio-stat-grid">
        <div className="studio-stat-card">
          <div className="studio-stat-top">
            <span>Total Experiments</span>
            <div className="studio-stat-icon blue">
              <FlaskConical size={19} />
            </div>
          </div>
          <strong>{loading ? "—" : experiments.length}</strong>
          <small>Registered experiments</small>
        </div>

        <div className="studio-stat-card">
          <div className="studio-stat-top">
            <span>Evaluation Runs</span>
            <div className="studio-stat-icon purple">
              <Activity size={19} />
            </div>
          </div>
          <strong>{loading ? "—" : runs.length}</strong>
          <small>Created execution runs</small>
        </div>

        <div className="studio-stat-card">
          <div className="studio-stat-top">
            <span>Completed Runs</span>
            <div className="studio-stat-icon green">
              <CheckCircle2 size={19} />
            </div>
          </div>
          <strong>{loading ? "—" : completedRuns}</strong>
          <small>Successfully evaluated</small>
        </div>

        <div className="studio-stat-card">
          <div className="studio-stat-top">
            <span>Pending Runs</span>
            <div className="studio-stat-icon amber">
              <Clock3 size={19} />
            </div>
          </div>
          <strong>{loading ? "—" : pendingRuns}</strong>
          <small>Awaiting execution</small>
        </div>
      </div>

      {showCreateForm && (
        <div className="studio-modal-backdrop">
          <form
            className="studio-modal"
            onSubmit={createExperiment}
          >
            <div className="studio-modal-heading">
              <div>
                <span className="studio-eyebrow">NEW WORKSPACE</span>
                <h2>Create experiment</h2>
                <p>Configure the project and evaluation dataset.</p>
              </div>

              <button
                type="button"
                className="studio-close-button"
                onClick={() => setShowCreateForm(false)}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <label className="studio-field">
              Experiment name
              <input
                value={newExperiment.name}
                onChange={(event) =>
                  setNewExperiment({
                    ...newExperiment,
                    name: event.target.value,
                  })
                }
                placeholder="e.g. General Knowledge Benchmark"
                minLength={2}
                maxLength={150}
                required
              />
            </label>

            <label className="studio-field">
              Description
              <textarea
                value={newExperiment.description}
                onChange={(event) =>
                  setNewExperiment({
                    ...newExperiment,
                    description: event.target.value,
                  })
                }
                placeholder="What do you want to evaluate?"
                rows={3}
              />
            </label>

            <label className="studio-field">
              Project
              <select
                value={newExperiment.project_id}
                onChange={(event) =>
                  setNewExperiment({
                    ...newExperiment,
                    project_id: event.target.value,
                    dataset_id: "",
                  })
                }
                required
              >
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="studio-field">
              Evaluation dataset
              <select
                value={newExperiment.dataset_id}
                onChange={(event) =>
                  setNewExperiment({
                    ...newExperiment,
                    dataset_id: event.target.value,
                  })
                }
                required
                disabled={!newExperiment.project_id}
              >
                <option value="">Select a dataset</option>
                {datasets
                  .filter(
                    (dataset) =>
                      dataset.project_id === newExperiment.project_id
                  )
                  .map((dataset) => (
                    <option key={dataset.id} value={dataset.id}>
                      {dataset.name} ({dataset.records_count} records)
                    </option>
                  ))}
              </select>
              {newExperiment.project_id &&
                datasets.filter(
                  (dataset) =>
                    dataset.project_id === newExperiment.project_id
                ).length === 0 && (
                  <small className="studio-field-hint">
                    No datasets are registered under this project.
                  </small>
                )}
            </label>

            <div className="studio-modal-actions">
              <button
                type="button"
                className="studio-secondary-button"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="studio-primary-button"
                disabled={creatingExperiment}
              >
                {creatingExperiment ? (
                  <RefreshCw size={16} className="studio-spin" />
                ) : (
                  <Plus size={16} />
                )}
                Create Experiment
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="studio-main-grid">
        <section className="studio-panel studio-experiment-panel">
          <div className="studio-panel-heading">
            <div>
              <h3>Experiments</h3>
              <p>Your registered evaluation workspaces.</p>
            </div>

            <span className="studio-count">
              {experiments.length} total
            </span>
          </div>

          <div className="studio-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search experiments..."
            />
          </div>

          {loading ? (
            <div className="studio-empty">
              <RefreshCw size={22} className="studio-spin" />
              <p>Loading experiments...</p>
            </div>
          ) : filteredExperiments.length === 0 ? (
            <div className="studio-empty">
              <div className="studio-empty-icon">
                <Beaker size={25} />
              </div>
              <h4>
                {search ? "No matching experiments" : "No experiments yet"}
              </h4>
              <p>
                {search
                  ? "Try another search term."
                  : "Create an experiment to begin evaluating model outputs."}
              </p>
              {!search && (
                <button
                  className="studio-text-button"
                  onClick={() => setShowCreateForm(true)}
                >
                  <Plus size={15} />
                  Create your first experiment
                </button>
              )}
            </div>
          ) : (
            <div className="studio-experiment-list">
              {filteredExperiments.map((experiment) => {
                const isSelected =
                  selectedExperimentId === experiment.id;

                const datasetId =
                  experiment.configuration?.dataset_id;

                const dataset = datasets.find(
                  (item) => item.id === datasetId
                );

                return (
                  <button
                    className={`studio-experiment-card ${
                      isSelected ? "selected" : ""
                    }`}
                    key={experiment.id}
                    onClick={() =>
                      setSelectedExperimentId(experiment.id)
                    }
                  >
                    <div className="studio-experiment-card-icon">
                      <FlaskConical size={19} />
                    </div>

                    <div className="studio-experiment-card-content">
                      <strong>{experiment.name}</strong>
                      <span>
                        {projectName(experiment.project_id)}
                      </span>
                      <small>
                        <Database size={12} />
                        {dataset?.name ?? "Dataset not configured"}
                      </small>
                    </div>

                    <div className="studio-experiment-card-end">
                      <span className={statusClass(experiment.status)}>
                        {experiment.status}
                      </span>
                      <ArrowRight size={16} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="studio-panel studio-detail-panel">
          {selectedExperiment ? (
            <>
              <div className="studio-panel-heading">
                <div>
                  <span className="studio-eyebrow">
                    EXPERIMENT DETAILS
                  </span>
                  <h3>{selectedExperiment.name}</h3>
                  <p>
                    Created {formatDate(selectedExperiment.created_at)}
                  </p>
                </div>

                <span className={statusClass(selectedExperiment.status)}>
                  {selectedExperiment.status}
                </span>
              </div>

              <p className="studio-description">
                {selectedExperiment.description ||
                  "No description has been provided for this experiment."}
              </p>

              <div className="studio-detail-cards">
                <div>
                  <span>PROJECT</span>
                  <strong>
                    {projectName(selectedExperiment.project_id)}
                  </strong>
                </div>

                <div>
                  <span>DATASET</span>
                  <strong>
                    {selectedDataset?.name ?? "Not configured"}
                  </strong>
                </div>

                <div>
                  <span>DATA RECORDS</span>
                  <strong>{datasetRecordCount}</strong>
                </div>
              </div>

              {!selectedDataset && (
                <AppError
                  message="A valid dataset is required for evaluation. This experiment cannot execute until a dataset is configured."
                />
              )}

              <div className="studio-run-heading">
                <div>
                  <h4>Evaluation runs</h4>
                  <p>Create and execute an evaluation run.</p>
                </div>
                <span>{experimentRuns.length} runs</span>
              </div>

              <div className="studio-create-run">
                <input
                  value={runName}
                  onChange={(event) => setRunName(event.target.value)}
                  placeholder="Evaluation run name"
                  maxLength={150}
                />

                <button
                  className="studio-primary-button"
                  onClick={createEvaluationRun}
                  disabled={creatingRun || !selectedDataset}
                >
                  {creatingRun ? (
                    <RefreshCw size={15} className="studio-spin" />
                  ) : (
                    <Plus size={15} />
                  )}
                  Create run
                </button>
              </div>

              {experimentRuns.length > 0 ? (
                <div className="studio-run-list">
                  {experimentRuns.map((run) => (
                    <button
                      key={run.id}
                      className={`studio-run-item ${
                        selectedRunId === run.id ? "selected" : ""
                      }`}
                      onClick={() => setSelectedRunId(run.id)}
                    >
                      <div className="studio-run-icon">
                        <Activity size={16} />
                      </div>

                      <div className="studio-run-info">
                        <strong>{run.name}</strong>
                        <span>{formatDate(run.created_at)}</span>
                      </div>

                      <span className={statusClass(run.status)}>
                        {run.status}
                      </span>

                      <ChevronDown size={15} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="studio-inline-empty">
                  <Clock3 size={17} />
                  No evaluation runs have been created for this experiment.
                </div>
              )}

              {selectedRun && (
                <div className="studio-execution">
                  <div className="studio-execution-heading">
                    <div>
                      <span className="studio-eyebrow">
                        EXECUTION CONSOLE
                      </span>
                      <h4>{selectedRun.name}</h4>
                    </div>

                    <span className={statusClass(selectedRun.status)}>
                      {selectedRun.status}
                    </span>
                  </div>

                  <div className="studio-output-instructions">
                    <FileText size={17} />
                    <div>
                      <strong>Model outputs</strong>
                      <span>
                        Enter one output per dataset record, in the same
                        order as the dataset. Empty lines are ignored.
                      </span>
                    </div>
                  </div>

                  <textarea
                    className="studio-output-editor"
                    value={modelOutputs}
                    onChange={(event) =>
                      setModelOutputs(event.target.value)
                    }
                    placeholder={
                      selectedDataset?.data?.records
                        ?.map(
                          (_, index) =>
                            `Output for record ${index + 1}`
                        )
                        .join("\n") ??
                      "Enter one model output per line..."
                    }
                    rows={Math.min(
                      Math.max(datasetRecordCount, 4),
                      9
                    )}
                    disabled={
                      executing || selectedRun.status === "completed"
                    }
                  />

                  <div className="studio-output-footer">
                    <span>
                      {modelOutputs
                        .split(/\r?\n/)
                        .map((line) => line.trim())
                        .filter(Boolean).length}{" "}
                      / {datasetRecordCount} outputs entered
                    </span>

                    <button
                      className="studio-primary-button"
                      onClick={executeEvaluation}
                      disabled={
                        executing ||
                        selectedRun.status === "completed" ||
                        !selectedDataset
                      }
                    >
                      {executing ? (
                        <RefreshCw size={16} className="studio-spin" />
                      ) : (
                        <Play size={16} />
                      )}
                      {executing ? "Executing..." : "Execute evaluation"}
                    </button>
                  </div>

                  {selectedRun.status === "completed" && (
                    <div className="studio-completed-note">
                      <CheckCircle2 size={16} />
                      This run has already completed. Create another run
                      to evaluate new outputs.
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="studio-detail-empty">
              <div className="studio-empty-icon">
                <Sparkles size={27} />
              </div>
              <h3>Select an experiment</h3>
              <p>
                Choose an experiment from the list to configure and
                execute its evaluation runs.
              </p>
            </div>
          )}
        </section>
      </div>

      {(results || executionSummary) && (
        <section className="studio-panel studio-results-panel">
          <div className="studio-panel-heading">
            <div>
              <span className="studio-eyebrow">EVALUATION REPORT</span>
              <h3>Execution results</h3>
              <p>
                {executionSummary
                  ? `${executionSummary.records_evaluated} records evaluated`
                  : "Persisted evaluation metrics"}
              </p>
            </div>

            <div className="studio-results-status">
              <CheckCircle2 size={17} />
              Completed
            </div>
          </div>

          <div className="studio-result-grid">
            {(results?.metrics ?? []).map((metric) => (
              <div
                className="studio-result-card"
                key={metric.metric_name}
              >
                <span>{formatMetricName(metric.metric_name)}</span>
                <strong>{percentage(metric.score)}</strong>
                <small>Lexical evaluation score</small>
              </div>
            ))}
          </div>

          <div className="studio-interpretation">
            <Zap size={17} />
            <p>
              {executionSummary?.metric_interpretation ??
                "These metrics measure lexical overlap between supplied outputs and expected outputs. They do not independently establish semantic correctness."}
            </p>
          </div>

          {results?.traces && results.traces.length > 0 && (
            <div className="studio-traces">
              <div className="studio-run-heading">
                <div>
                  <h4>Record-level results</h4>
                  <p>Individual output comparisons from this run.</p>
                </div>
                <span>{results.traces.length} records</span>
              </div>

              <div className="studio-table-wrap">
                <table className="studio-table">
                  <thead>
                    <tr>
                      <th>Record</th>
                      <th>Input</th>
                      <th>Token F1</th>
                      <th>Jaccard</th>
                      <th>Exact match</th>
                    </tr>
                  </thead>

                  <tbody>
                    {results.traces.map((trace) => (
                      <tr key={trace.input_data.record_index}>
                        <td>
                          #{trace.input_data.record_index + 1}
                        </td>
                        <td className="studio-table-input">
                          {trace.input_data.input}
                        </td>
                        <td>
                          {percentage(trace.output_data.token_f1)}
                        </td>
                        <td>
                          {percentage(
                            trace.output_data.jaccard_similarity
                          )}
                        </td>
                        <td>
                          {trace.output_data.exact_match ? (
                            <span className="studio-match yes">
                              <CheckCircle2 size={14} />
                              Yes
                            </span>
                          ) : (
                            <span className="studio-match no">
                              <X size={14} />
                              No
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="studio-method-note">
        <CircleAlert size={16} />
        <p>
          <strong>Evaluation methodology:</strong> VERIMETRIX currently
          calculates normalized exact-match rate, word-overlap Token F1
          and unique-token Jaccard similarity. These are lexical metrics,
          not semantic or factuality assessments.
        </p>
      </div>

      <footer className="studio-footer">
        VERIMETRIX © 2026
        <span>EXPERIMENT STUDIO / AI EVALUATION WORKSPACE</span>
      </footer>
    </section>
  );
}