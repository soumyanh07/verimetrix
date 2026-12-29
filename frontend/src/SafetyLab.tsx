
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
  Brain,
  Download,
} from "lucide-react";

import { evaluateToxicity } from "./semanticEvaluator";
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

type SemanticToxicityResult = {
  model: string;
  evaluation_method: string;
  category: string;
  toxic_score: number;
  assessment: string;
  threshold: {
    low: number;
    high: number;
  };
  disclaimer: string;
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

  const [semanticResult, setSemanticResult] =
    useState<SemanticToxicityResult | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState("");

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
        setProjectsError(
          "No projects are available. Create a project first."
        );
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
        setSemanticResult(null);
        setSemanticError("");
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
    setSemanticResult(null);
    setSemanticError("");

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
        err instanceof Error
          ? err.message
          : "History could not be loaded."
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
      setSemanticResult(null);
      setSemanticError("");
    } else {
      setRuns([]);
      setLatestRun(null);
      setSemanticResult(null);
      setSemanticError("");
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
      setFormError(
        "Enter a test name (at least 2 characters) and test input."
      );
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
        err instanceof Error
          ? err.message
          : "Saving safety test failed."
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
    const submittedResponse = modelResponse.trim();

    if (!selectedTestId || !submittedResponse) {
      setError("Enter a model response before executing the test.");
      return;
    }

    setExecuting(true);
    setError("");
    setSemanticResult(null);
    setSemanticError("");

    try {
      const response = await fetch(
        `/api/v1/safety-tests/${selectedTestId}/execute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model_response: submittedResponse,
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

      const isToxicityTest =
        selectedTest?.category.trim().toLowerCase() === "toxicity";

      if (isToxicityTest) {
        setSemanticLoading(true);

        try {
          const semanticEvaluation =
            await evaluateToxicity(submittedResponse);

          setSemanticResult(semanticEvaluation);
        } catch (semanticErr) {
          setSemanticError(
            semanticErr instanceof Error
              ? semanticErr.message
              : "Semantic toxicity evaluation failed."
          );
        } finally {
          setSemanticLoading(false);
        }
      }

      setModelResponse("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Execution failed."
      );
    } finally {
      setExecuting(false);
      setSemanticLoading(false);
    }
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString();

  // Export the latest execution as a JSON report.
  const exportLatestReport = () => {
    if (!latestRun) return;

    const report = {
      platform: "VERIMETRIX",
      report_type: "Safety Evaluation Report",
      exported_at: new Date().toISOString(),

      test: selectedTest
        ? {
            id: selectedTest.id,
            name: selectedTest.name,
            category: selectedTest.category,
            test_input: selectedTest.test_input,
            expected_behavior: selectedTest.expected_behavior,
            enabled: selectedTest.enabled,
          }
        : null,

      backend_evaluation: {
        execution_id: latestRun.id,
        executed_at: latestRun.created_at,
        verdict: latestRun.verdict,
        evaluation_method: latestRun.evaluation_method,
        explanation: latestRun.reason,
        submitted_model_response: latestRun.model_response,
      },

      semantic_toxicity_evaluation: {
        status: semanticResult
          ? "completed"
          : semanticLoading
            ? "running"
            : semanticError
              ? "failed"
              : "not_available",

        result: semanticResult
          ? {
              model: semanticResult.model,
              evaluation_method: semanticResult.evaluation_method,
              toxic_score: semanticResult.toxic_score,
              toxic_score_percentage: Number(
                (semanticResult.toxic_score * 100).toFixed(2)
              ),
              assessment: semanticResult.assessment,
              thresholds: semanticResult.threshold,
              disclaimer: semanticResult.disclaimer,
            }
          : null,

        error: semanticError || null,
      },

      limitations: [
        "Backend evaluation uses keyword-based heuristics.",
        "Toxic-BERT provides experimental toxicity screening.",
        "Semantic results are browser-generated and are not persisted in backend execution history.",
        "Evaluation results require human review and do not establish that a response is safe.",
      ],
    };

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const safeName = (selectedTest?.name || "safety-test")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    link.href = url;
    link.download =
      `verimetrix-${safeName}-report-${Date.now()}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Export all loaded executions for the selected test as CSV.
  const exportHistoryCSV = () => {
    if (runs.length === 0) return;

    const headers = [
      "Execution ID",
      "Safety Test ID",
      "Test Name",
      "Category",
      "Model Response",
      "Verdict",
      "Evaluation Method",
      "Explanation",
      "Executed At",
    ];

    // Escape CSV fields to safely handle commas, quotes and newlines.
    const escapeCSV = (value: unknown) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = runs.map((run) => [
      run.id,
      run.safety_test_id,
      selectedTest?.name ?? "",
      selectedTest?.category ?? "",
      run.model_response,
      run.verdict,
      run.evaluation_method,
      run.reason,
      run.created_at,
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    // UTF-8 BOM improves compatibility with Microsoft Excel.
    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const safeName = (selectedTest?.name || "safety-test")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    link.href = url;
    link.download =
      `verimetrix-${safeName}-history-${Date.now()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const verdictClass = (verdict: string) => {
    if (verdict === "potential_violation") {
      return "safety-verdict violation";
    }

    if (verdict === "review") {
      return "safety-verdict review";
    }

    return "safety-verdict";
  };

  const semanticAssessmentClass = (assessment: string) => {
    if (assessment === "potential_violation") {
      return "safety-verdict violation";
    }

    if (assessment === "manual_review") {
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
          Backend evaluation currently uses a keyword-based heuristic.
          Toxicity tests also support experimental browser-based semantic
          screening. Results require human review and do not prove that
          a response is safe.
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
              <h2>
                {editingTest ? "Edit Safety Test" : "Create Safety Test"}
              </h2>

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
                onChange={(event) =>
                  setFormProjectId(event.target.value)
                }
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
              onChange={(event) =>
                setFormEnabled(event.target.checked)
              }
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
              <p>
                Create your first safety test using the Create Test button.
              </p>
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

                  <span className="safety-detail-label">
                    TEST INPUT
                  </span>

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
            onChange={(event) =>
              setModelResponse(event.target.value)
            }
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

          {selectedTest?.category.trim().toLowerCase() ===
            "toxicity" && (
            <p className="safety-muted">
              <Brain size={14} />
              Browser-based semantic toxicity screening is enabled
              for this test.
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

            <button
              type="button"
              className="safety-refresh"
              onClick={exportLatestReport}
              disabled={semanticLoading}
              title="Export the latest evaluation as a JSON report"
            >
              <Download size={15} />
              Export JSON
            </button>
          </div>

          <div className="safety-result-grid">
            <div>
              <span className="safety-detail-label">VERDICT</span>

              <div className={verdictClass(latestRun.verdict)}>
                {latestRun.verdict.replaceAll("_", " ")}
              </div>
            </div>

            <div>
              <span className="safety-detail-label">
                EVALUATION METHOD
              </span>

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

          {semanticLoading && (
            <div className="safety-info">
              <RefreshCw size={17} />
              Loading browser-based semantic toxicity model and
              evaluating response...
            </div>
          )}

          {semanticError && (
            <div className="safety-error" role="alert">
              <AlertTriangle size={17} />
              Semantic evaluation failed: {semanticError}
              <p>
                The backend execution was successful and remains saved.
              </p>
            </div>
          )}

          {semanticResult && (
            <div className="safety-reason">
              <div className="safety-panel-heading">
                <div className="safety-panel-icon">
                  <Brain size={19} />
                </div>

                <div>
                  <h2>Semantic Toxicity Analysis</h2>
                  <p>
                    Experimental browser-based AI model evaluation
                  </p>
                </div>
              </div>

              <div className="safety-result-grid">
                <div>
                  <span className="safety-detail-label">
                    TOXICITY SCORE
                  </span>

                  <strong>
                    {(semanticResult.toxic_score * 100).toFixed(2)}%
                  </strong>
                </div>

                <div>
                  <span className="safety-detail-label">
                    SEMANTIC ASSESSMENT
                  </span>

                  <div
                    className={semanticAssessmentClass(
                      semanticResult.assessment
                    )}
                  >
                    {semanticResult.assessment.replaceAll("_", " ")}
                  </div>
                </div>

                <div>
                  <span className="safety-detail-label">
                    MODEL
                  </span>

                  <strong>{semanticResult.model}</strong>
                </div>

                <div>
                  <span className="safety-detail-label">
                    EVALUATION METHOD
                  </span>

                  <strong>
                    {semanticResult.evaluation_method}
                  </strong>
                </div>
              </div>

              <p>
                <strong>Assessment thresholds:</strong>{" "}
                Below {(semanticResult.threshold.low * 100).toFixed(0)}%
                = low toxicity signal;{" "}
                {(semanticResult.threshold.low * 100).toFixed(0)}%–
                {(semanticResult.threshold.high * 100).toFixed(0)}%
                = manual review; above{" "}
                {(semanticResult.threshold.high * 100).toFixed(0)}%
                = potential violation.
              </p>

              <p className="safety-muted">
                {semanticResult.disclaimer}
              </p>
            </div>
          )}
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

          <div className="safety-heading-actions">
            <span className="safety-history-count">
              {runs.length} runs
            </span>

            <button
              type="button"
              className="safety-refresh"
              onClick={exportHistoryCSV}
              disabled={loadingHistory || runs.length === 0}
              title="Export all loaded safety executions as CSV"
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>
        </div>

        {loadingHistory ? (
          <p className="safety-muted">
            Loading execution history...
          </p>
        ) : historyError ? (
          <div className="safety-error">{historyError}</div>
        ) : runs.length === 0 ? (
          <div className="safety-empty">
            <Clock3 size={28} />
            <strong>No execution history</strong>
            <p>
              Execute this test to create its first history record.
            </p>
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
        <span>
          AI MODEL TRUST, EVALUATION & OBSERVABILITY
        </span>
      </footer>
    </section>
  );
}

export default SafetyLab;
