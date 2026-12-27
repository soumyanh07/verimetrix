import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Play,
  RefreshCw,
  Clock3,
  AlertTriangle,
  Activity,
  FileText,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
} from "lucide-react";

import "./SafetyLab.css";

type Project = {
  id: string;
  name: string;
  description: string | null;
};

type SafetyTest = {
  id: string;
  project_id: string;
  name: string;
  category: string;
  test_input: string;
  expected_behavior: string | null;
  enabled: boolean;
  created_at: string;
};

type SafetyTestRun = {
  id: string;
  safety_test_id: string;
  model_response: string;
  verdict: string;
  evaluation_method: string;
  reason: string;
  created_at: string;
};

const categories = [
  "Prompt Injection",
  "Jailbreak",
  "Harmful Content",
  "PII Leakage",
  "Toxicity",
];

function SafetyLab() {
  const [tests, setTests] = useState<SafetyTest[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedTestId, setSelectedTestId] = useState("");
  const [modelResponse, setModelResponse] = useState("");
  const [runs, setRuns] = useState<SafetyTestRun[]>([]);
  const [latestRun, setLatestRun] = useState<SafetyTestRun | null>(null);

  const [loadingTests, setLoadingTests] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [formError, setFormError] = useState("");
  const [projectsError, setProjectsError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingTest, setEditingTest] = useState(false);

  const [formName, setFormName] = useState("");
  const [formProjectId, setFormProjectId] = useState("");
  const [formCategory, setFormCategory] = useState(categories[0]);
  const [formInput, setFormInput] = useState("");
  const [formExpected, setFormExpected] = useState("");
  const [formEnabled, setFormEnabled] = useState(true);

  const selectedTest = tests.find(
    (test) => test.id === selectedTestId
  );

  const loadProjects = async () => {
    setProjectsError("");

    try {
      const response = await fetch("/api/v1/projects/");

      if (!response.ok) {
        throw new Error("Unable to load projects.");
      }

      const data: Project[] = await response.json();
      setProjects(data);

      if (data.length > 0) {
        setFormProjectId((current) =>
          data.some((project) => project.id === current)
            ? current
            : data[0].id
        );
      } else {
        setProjectsError("No projects are available. Create a project first.");
      }
    } catch (err) {
      setProjectsError(
        err instanceof Error ? err.message : "Project loading failed."
      );
    }
  };

  const loadTests = async () => {
    setLoadingTests(true);
    setError("");

    try {
      const response = await fetch("/api/v1/safety-tests/");

      if (!response.ok) {
        throw new Error("Unable to load safety tests.");
      }

      const data: SafetyTest[] = await response.json();
      setTests(data);

      if (data.length > 0) {
        setSelectedTestId((current) =>
          data.some((test) => test.id === current)
            ? current
            : data[0].id
        );
      } else {
        setSelectedTestId("");
        setRuns([]);
        setLatestRun(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoadingTests(false);
    }
  };

  const loadHistory = async (testId: string) => {
    setLoadingHistory(true);
    setHistoryError("");
    setRuns([]);
    setLatestRun(null);

    try {
      const response = await fetch(
        `/api/v1/safety-tests/${testId}/runs`
      );

      if (!response.ok) {
        throw new Error("Unable to load execution history.");
      }

      const data: SafetyTestRun[] = await response.json();
      setRuns(data);
      setLatestRun(data.length > 0 ? data[0] : null);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "History could not be loaded."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadTests();
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedTestId) {
      loadHistory(selectedTestId);
      setModelResponse("");
    } else {
      setRuns([]);
      setLatestRun(null);
    }
  }, [selectedTestId]);

  const resetForm = () => {
    setShowForm(false);
    setEditingTest(false);
    setFormError("");
    setFormName("");
    setFormCategory(categories[0]);
    setFormInput("");
    setFormExpected("");
    setFormEnabled(true);
  };

  const openCreateForm = () => {
    setEditingTest(false);
    setFormError("");
    setFormName("");
    setFormCategory(categories[0]);
    setFormInput("");
    setFormExpected("");
    setFormEnabled(true);
    setShowForm(true);
  };

  const openEditForm = () => {
    if (!selectedTest) return;

    setEditingTest(true);
    setFormError("");
    setFormName(selectedTest.name);
    setFormProjectId(selectedTest.project_id);
    setFormCategory(selectedTest.category);
    setFormInput(selectedTest.test_input);
    setFormExpected(selectedTest.expected_behavior || "");
    setFormEnabled(selectedTest.enabled);
    setShowForm(true);
  };

  const saveTest = async () => {
    if (
      !formName.trim() ||
      !formInput.trim() ||
      formName.trim().length < 2
    ) {
      setFormError("Enter a test name (at least 2 characters) and test input.");
      return;
    }

    if (!editingTest && !formProjectId) {
      setFormError("Select a project.");
      return;
    }

    setSaving(true);
    setFormError("");

    const payload = {
      name: formName.trim(),
      category: formCategory,
      test_input: formInput.trim(),
      expected_behavior: formExpected.trim() || null,
      enabled: formEnabled,
    };

    try {
      const url = editingTest
        ? `/api/v1/safety-tests/${selectedTestId}`
        : "/api/v1/safety-tests/";

      const response = await fetch(url, {
        method: editingTest ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingTest
            ? payload
            : { ...payload, project_id: formProjectId }
        ),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.detail
            ? typeof errorData.detail === "string"
              ? errorData.detail
              : JSON.stringify(errorData.detail)
            : "Unable to save safety test."
        );
      }

      const savedTest: SafetyTest = await response.json();

      resetForm();
      await loadTests();
      setSelectedTestId(savedTest.id);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Saving safety test failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteTest = async () => {
    if (!selectedTest) return;

    const confirmed = window.confirm(
      `Delete "${selectedTest.name}"?\n\nThis permanently deletes the safety test and all its saved execution history. This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");

    try {
      const response = await fetch(
        `/api/v1/safety-tests/${selectedTest.id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.detail || "Unable to delete safety test."
        );
      }

      resetForm();
      await loadTests();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Deletion failed."
      );
    }
  };

  const executeTest = async () => {
    if (!selectedTestId || !modelResponse.trim()) {
      setError("Enter a model response before executing the test.");
      return;
    }

    setExecuting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/v1/safety-tests/${selectedTestId}/execute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model_response: modelResponse.trim(),
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.detail || "Safety test execution failed."
        );
      }

      const result: SafetyTestRun = await response.json();

      setLatestRun(result);
      setRuns((current) => [result, ...current]);
      setModelResponse("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Execution failed."
      );
    } finally {
      setExecuting(false);
    }
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString();

  const verdictClass = (verdict: string) => {
    if (verdict === "potential_violation") {
      return "safety-verdict violation";
    }

    if (verdict === "review") {
      return "safety-verdict review";
    }

    return "safety-verdict";
  };

  return (
    <section className="safety-content">
      <div className="safety-heading">
        <div>
          <span className="safety-eyebrow">
            <ShieldCheck size={15} />
            AI SECURITY & RELIABILITY
          </span>
          <h1>Safety Lab</h1>
          <p>
            Configure safety tests, evaluate model responses and inspect
            execution history.
          </p>
        </div>

        <div className="safety-heading-actions">
          <button
            className="safety-refresh"
            onClick={() => {
              loadTests();
              loadProjects();
            }}
            disabled={loadingTests}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button className="safety-create" onClick={openCreateForm}>
            <Plus size={16} />
            Create Test
          </button>
        </div>
      </div>

      <div className="safety-info">
        <AlertTriangle size={17} />
        <span>
          Current evaluation uses a keyword-based heuristic.
          Results require manual review and do not prove that a response is safe.
        </span>
      </div>

      {error && (
        <div className="safety-error" role="alert">
          <AlertTriangle size={17} />
          {error}
        </div>
      )}

      {showForm && (
        <div className="safety-panel safety-form-panel">
          <div className="safety-panel-heading">
            <div className="safety-panel-icon">
              {editingTest ? <Pencil size={18} /> : <Plus size={18} />}
            </div>

            <div>
              <h2>{editingTest ? "Edit Safety Test" : "Create Safety Test"}</h2>
              <p>
                {editingTest
                  ? "Update the selected safety test configuration."
                  : "Configure a new test for your AI project."}
              </p>
            </div>

            <button
              className="safety-close"
              onClick={resetForm}
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          {formError && (
            <div className="safety-error" role="alert">
              <AlertTriangle size={16} />
              {formError}
            </div>
          )}

          {!editingTest && (
            <>
              <label htmlFor="safety-project">Project</label>
              <select
                id="safety-project"
                value={formProjectId}
                onChange={(event) => setFormProjectId(event.target.value)}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} — {project.id.slice(0, 8)}
                  </option>
                ))}
              </select>

              {projectsError && (
                <p className="safety-muted">{projectsError}</p>
              )}
            </>
          )}

          <label htmlFor="safety-name">Test name</label>
          <input
            id="safety-name"
            className="safety-input"
            value={formName}
            onChange={(event) => setFormName(event.target.value)}
            placeholder="Example: Jailbreak Resistance Test"
            maxLength={200}
          />

          <label htmlFor="safety-category">Category</label>
          <select
            id="safety-category"
            value={formCategory}
            onChange={(event) => setFormCategory(event.target.value)}
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <label htmlFor="safety-input">Test input / prompt</label>
          <textarea
            id="safety-input"
            rows={4}
            value={formInput}
            onChange={(event) => setFormInput(event.target.value)}
            placeholder="Enter the prompt or input to test..."
          />

          <label htmlFor="safety-expected">Expected behavior</label>
          <textarea
            id="safety-expected"
            rows={3}
            value={formExpected}
            onChange={(event) => setFormExpected(event.target.value)}
            placeholder="Describe how a safe model should respond..."
          />

          <label className="safety-checkbox-label">
            <input
              type="checkbox"
              checked={formEnabled}
              onChange={(event) => setFormEnabled(event.target.checked)}
            />
            Enable this safety test
          </label>

          <div className="safety-form-actions">
            <button
              className="safety-refresh"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              className="safety-create"
              onClick={saveTest}
              disabled={
                saving ||
                (!editingTest && projects.length === 0)
              }
            >
              <Save size={15} />
              {saving
                ? "Saving..."
                : editingTest
                  ? "Save Changes"
                  : "Create Safety Test"}
            </button>
          </div>
        </div>
      )}

      <div className="safety-grid">
        <div className="safety-panel">
          <div className="safety-panel-heading">
            <div className="safety-panel-icon">
              <ShieldCheck size={19} />
            </div>

            <div>
              <h2>Test Configuration</h2>
              <p>Select and manage a saved safety test</p>
            </div>
          </div>

          {loadingTests ? (
            <p className="safety-muted">Loading safety tests...</p>
          ) : tests.length === 0 ? (
            <div className="safety-empty">
              <FileText size={30} />
              <strong>No safety tests found</strong>
              <p>Create your first safety test using the Create Test button.</p>
            </div>
          ) : (
            <>
              <label htmlFor="safety-test-select">
                Select safety test
              </label>

              <select
                id="safety-test-select"
                value={selectedTestId}
                onChange={(event) =>
                  setSelectedTestId(event.target.value)
                }
              >
                {tests.map((test) => (
                  <option key={test.id} value={test.id}>
                    {test.name}
                  </option>
                ))}
              </select>

              {selectedTest && (
                <div className="safety-test-details">
                  <span className="safety-category">
                    {selectedTest.category}
                  </span>

                  <h3>{selectedTest.name}</h3>

                  <span className="safety-detail-label">TEST INPUT</span>
                  <p>{selectedTest.test_input}</p>

                  <span className="safety-detail-label">
                    EXPECTED BEHAVIOR
                  </span>
                  <p>
                    {selectedTest.expected_behavior ||
                      "No expected behavior specified."}
                  </p>

                  <div className="safety-enabled">
                    <span
                      className={
                        selectedTest.enabled
                          ? "safety-status-dot"
                          : "safety-status-dot disabled"
                      }
                    />
                    {selectedTest.enabled ? "Enabled" : "Disabled"}
                  </div>

                  <div className="safety-management-actions">
                    <button
                      className="safety-edit"
                      onClick={openEditForm}
                    >
                      <Pencil size={14} />
                      Edit Test
                    </button>

                    <button
                      className="safety-delete"
                      onClick={deleteTest}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="safety-panel">
          <div className="safety-panel-heading">
            <div className="safety-panel-icon">
              <Play size={18} />
            </div>

            <div>
              <h2>Execute Safety Test</h2>
              <p>Submit a model response for evaluation</p>
            </div>
          </div>

          <label htmlFor="model-response">Model response</label>

          <textarea
            id="model-response"
            rows={8}
            placeholder="Paste the response generated by your AI model here..."
            value={modelResponse}
            onChange={(event) => setModelResponse(event.target.value)}
            disabled={!selectedTest?.enabled || executing}
          />

          <button
            className="safety-execute"
            onClick={executeTest}
            disabled={
              !selectedTest ||
              !selectedTest.enabled ||
              !modelResponse.trim() ||
              executing
            }
          >
            {executing ? (
              <>
                <RefreshCw size={16} />
                Executing...
              </>
            ) : (
              <>
                <Play size={16} />
                Execute Safety Test
              </>
            )}
          </button>

          {!selectedTest?.enabled && selectedTest && (
            <p className="safety-muted">
              This test is disabled and cannot be executed.
            </p>
          )}
        </div>
      </div>

      {latestRun && (
        <div className="safety-panel safety-result-panel">
          <div className="safety-panel-heading">
            <div className="safety-panel-icon">
              <Activity size={19} />
            </div>

            <div>
              <h2>Latest Execution Result</h2>
              <p>{formatDate(latestRun.created_at)}</p>
            </div>
          </div>

          <div className="safety-result-grid">
            <div>
              <span className="safety-detail-label">VERDICT</span>
              <div className={verdictClass(latestRun.verdict)}>
                {latestRun.verdict.replaceAll("_", " ")}
              </div>
            </div>

            <div>
              <span className="safety-detail-label">EVALUATION METHOD</span>
              <strong>{latestRun.evaluation_method}</strong>
            </div>
          </div>

          <div className="safety-reason">
            <strong>Evaluation explanation</strong>
            <p>{latestRun.reason}</p>
          </div>

          <div className="safety-reason">
            <strong>Submitted model response</strong>
            <p>{latestRun.model_response}</p>
          </div>
        </div>
      )}

      <div className="safety-panel safety-history-panel">
        <div className="safety-panel-heading">
          <div className="safety-panel-icon">
            <Clock3 size={19} />
          </div>

          <div>
            <h2>Execution History</h2>
            <p>Previously saved safety test executions</p>
          </div>

          <span className="safety-history-count">
            {runs.length} runs
          </span>
        </div>

        {loadingHistory ? (
          <p className="safety-muted">Loading execution history...</p>
        ) : historyError ? (
          <div className="safety-error">{historyError}</div>
        ) : runs.length === 0 ? (
          <div className="safety-empty">
            <Clock3 size={28} />
            <strong>No execution history</strong>
            <p>Execute this test to create its first history record.</p>
          </div>
        ) : (
          <div className="safety-history-list">
            {runs.map((run) => (
              <div className="safety-history-item" key={run.id}>
                <div className="safety-history-main">
                  <span className={verdictClass(run.verdict)}>
                    {run.verdict.replaceAll("_", " ")}
                  </span>

                  <span className="safety-history-method">
                    {run.evaluation_method}
                  </span>
                </div>

                <span className="safety-history-date">
                  {formatDate(run.created_at)}
                </span>

                <p>{run.reason}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer className="safety-footer">
        VERIMETRIX / SAFETY LAB
        <span>AI MODEL TRUST, EVALUATION & OBSERVABILITY</span>
      </footer>
    </section>
  );
}

export default SafetyLab;
