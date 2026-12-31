
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Database,
  Plus,
  Search,
  RefreshCw,
  FileJson,
  Layers3,
  Braces,
  Pencil,
  Trash2,
  Eye,
  X,
  Save,
  ChevronRight,
  Clock3,
  CheckCircle2,
  AlertCircle,
  FilePlus2,
  Sparkles,
} from "lucide-react";
import "./Datasets.css";

const API = "/api/v1";

interface Project {
  id: string;
  name: string;
  description?: string | null;
}

interface DatasetRecord {
  input: string;
  expected_output: string;
}

interface DatasetData {
  records?: DatasetRecord[];
  [key: string]: unknown;
}

interface Dataset {
  id: string;
  project_id: string;
  name: string;
  description?: string | null;
  records_count: number;
  data?: DatasetData;
  created_at?: string;
}

type ModalMode = "create" | "edit" | "view" | null;

const emptyRecord = (): DatasetRecord => ({
  input: "",
  expected_output: "",
});

function formatDate(value?: string) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

async function readError(response: Response) {
  try {
    const body = await response.json();
    return body.detail || body.message || "Something went wrong.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

export default function Datasets() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [records, setRecords] = useState<DatasetRecord[]>([emptyRecord()]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [datasetResponse, projectResponse] = await Promise.all([
        fetch(`${API}/datasets/`),
        fetch(`${API}/projects/`),
      ]);

      if (!datasetResponse.ok) {
        throw new Error(await readError(datasetResponse));
      }

      if (!projectResponse.ok) {
        throw new Error(await readError(projectResponse));
      }

      const [datasetData, projectData] = await Promise.all([
        datasetResponse.json(),
        projectResponse.json(),
      ]);

      setDatasets(Array.isArray(datasetData) ? datasetData : []);
      setProjects(Array.isArray(projectData) ? projectData : []);

      if (!projectId && Array.isArray(projectData) && projectData.length) {
        setProjectId(projectData[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load datasets."
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalRecords = useMemo(
    () =>
      datasets.reduce(
        (total, dataset) => total + (dataset.records_count || 0),
        0
      ),
    [datasets]
  );

  const filteredDatasets = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return datasets;

    return datasets.filter((dataset) => {
      const projectName =
        projects.find((project) => project.id === dataset.project_id)?.name ||
        "";

      return (
        dataset.name.toLowerCase().includes(query) ||
        (dataset.description || "").toLowerCase().includes(query) ||
        projectName.toLowerCase().includes(query)
      );
    });
  }, [datasets, projects, search]);

  const getProjectName = (id: string) =>
    projects.find((project) => project.id === id)?.name || "Unknown project";

  const resetForm = () => {
    setName("");
    setDescription("");
    setRecords([emptyRecord()]);
    setSelectedDataset(null);
  };

  const openCreate = () => {
    resetForm();
    if (projects.length && !projectId) {
      setProjectId(projects[0].id);
    }
    setModalMode("create");
  };

  const openEdit = (dataset: Dataset) => {
    setSelectedDataset(dataset);
    setName(dataset.name);
    setDescription(dataset.description || "");
    setRecords(
      dataset.data?.records?.length
        ? dataset.data.records.map((record) => ({
            input: record.input || "",
            expected_output: record.expected_output || "",
          }))
        : [emptyRecord()]
    );
    setModalMode("edit");
  };

  const openView = (dataset: Dataset) => {
    setSelectedDataset(dataset);
    setModalMode("view");
  };

  const closeModal = () => {
    setModalMode(null);
    resetForm();
  };

  const updateRecord = (
    index: number,
    field: keyof DatasetRecord,
    value: string
  ) => {
    setRecords((current) =>
      current.map((record, i) =>
        i === index ? { ...record, [field]: value } : record
      )
    );
  };

  const addRecord = () => {
    setRecords((current) => [...current, emptyRecord()]);
  };

  const removeRecord = (index: number) => {
    setRecords((current) => {
      const updated = current.filter((_, i) => i !== index);
      return updated.length ? updated : [emptyRecord()];
    });
  };

  const saveDataset = async () => {
    if (!name.trim()) {
      setError("Please enter a dataset name.");
      return;
    }

    if (modalMode === "create" && !projectId) {
      setError("Please select a project.");
      return;
    }

    const validRecords = records.filter(
      (record) => record.input.trim() || record.expected_output.trim()
    );

    if (validRecords.some((record) => !record.input.trim())) {
      setError("Every record must have an input.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      data: {
        records: validRecords,
      },
      ...(modalMode === "create" ? { project_id: projectId } : {}),
    };

    try {
      const isEdit = modalMode === "edit" && selectedDataset;
      const url = isEdit
        ? `${API}/datasets/${selectedDataset.id}`
        : `${API}/datasets/`;

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      closeModal();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save dataset."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteDataset = async (dataset: Dataset) => {
    const confirmed = window.confirm(
      `Delete "${dataset.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API}/datasets/${dataset.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      if (selectedDataset?.id === dataset.id) closeModal();

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete dataset."
      );
    }
  };

  return (
    <section className="datasets-page">
      <div className="datasets-heading">
        <div>
          <div className="datasets-eyebrow">
            <Database size={14} />
            VERIMETRIX / MODEL INTELLIGENCE
          </div>

          <h1>Dataset Management</h1>

          <p>
            Create, organize and manage evaluation datasets for your AI models.
          </p>
        </div>

        <div className="datasets-heading-actions">
          <button
            className="datasets-secondary-btn"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            Refresh
          </button>

          <button className="datasets-primary-btn" onClick={openCreate}>
            <Plus size={17} />
            Create Dataset
          </button>
        </div>
      </div>

      {error && !modalMode && (
        <div className="datasets-alert">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="datasets-stats">
        <div className="dataset-stat-card">
          <div className="dataset-stat-icon blue">
            <Database size={20} />
          </div>
          <div>
            <span className="dataset-stat-label">Total datasets</span>
            <strong>{datasets.length.toString().padStart(2, "0")}</strong>
            <small>Registered in workspace</small>
          </div>
        </div>

        <div className="dataset-stat-card">
          <div className="dataset-stat-icon cyan">
            <FileJson size={20} />
          </div>
          <div>
            <span className="dataset-stat-label">Total records</span>
            <strong>{totalRecords.toLocaleString("en-IN")}</strong>
            <small>Evaluation samples available</small>
          </div>
        </div>

        <div className="dataset-stat-card">
          <div className="dataset-stat-icon purple">
            <Layers3 size={20} />
          </div>
          <div>
            <span className="dataset-stat-label">Projects</span>
            <strong>{projects.length.toString().padStart(2, "0")}</strong>
            <small>Connected project spaces</small>
          </div>
        </div>

        <div className="dataset-stat-card">
          <div className="dataset-stat-icon teal">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span className="dataset-stat-label">Workspace status</span>
            <strong className="dataset-status-value">Active</strong>
            <small>Dataset service available</small>
          </div>
        </div>
      </div>

      <div className="datasets-toolbar">
        <div>
          <h2>Evaluation datasets</h2>
          <p>Manage the data used to benchmark model performance.</p>
        </div>

        <div className="datasets-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search datasets or projects..."
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="datasets-loading">
          <div className="datasets-loader" />
          <span>Loading your datasets...</span>
        </div>
      ) : filteredDatasets.length === 0 ? (
        <div className="datasets-empty">
          <div className="datasets-empty-icon">
            <FileJson size={28} />
          </div>
          <h3>{search ? "No matching datasets" : "No datasets yet"}</h3>
          <p>
            {search
              ? "Try another search term."
              : "Create your first evaluation dataset to start benchmarking AI models."}
          </p>
          {!search && (
            <button className="datasets-primary-btn" onClick={openCreate}>
              <Plus size={16} />
              Create your first dataset
            </button>
          )}
        </div>
      ) : (
        <div className="datasets-grid">
          {filteredDatasets.map((dataset, index) => (
            <article className="dataset-card" key={dataset.id}>
              <div className="dataset-card-top">
                <div className={`dataset-card-icon icon-tone-${index % 4}`}>
                  <Database size={21} />
                </div>

                <span className="dataset-card-badge">
                  <span />
                  Available
                </span>
              </div>

              <h3>{dataset.name}</h3>

              <p className="dataset-card-description">
                {dataset.description || "No description provided for this dataset."}
              </p>

              <div className="dataset-card-meta">
                <div>
                  <Layers3 size={14} />
                  <span>{getProjectName(dataset.project_id)}</span>
                </div>
                <div>
                  <FileJson size={14} />
                  <span>
                    {dataset.records_count || 0} records
                  </span>
                </div>
                <div>
                  <Clock3 size={14} />
                  <span>{formatDate(dataset.created_at)}</span>
                </div>
              </div>

              <div className="dataset-card-footer">
                <button
                  className="dataset-view-btn"
                  onClick={() => openView(dataset)}
                >
                  <Eye size={15} />
                  View dataset
                  <ChevronRight size={15} />
                </button>

                <div className="dataset-card-actions">
                  <button
                    title="Edit dataset"
                    aria-label="Edit dataset"
                    onClick={() => openEdit(dataset)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    title="Delete dataset"
                    aria-label="Delete dataset"
                    onClick={() => deleteDataset(dataset)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="datasets-bottom-note">
        <Sparkles size={15} />
        <span>
          Datasets power consistent, repeatable evaluation across your registered AI models.
        </span>
      </div>

      {modalMode && (
        <div className="dataset-modal-backdrop" onMouseDown={closeModal}>
          <div
            className={`dataset-modal ${
              modalMode === "view" ? "dataset-view-modal" : ""
            }`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="dataset-modal-header">
              <div>
                <span className="datasets-eyebrow">
                  <Braces size={13} />
                  DATASET WORKSPACE
                </span>
                <h2>
                  {modalMode === "create"
                    ? "Create dataset"
                    : modalMode === "edit"
                    ? "Edit dataset"
                    : "Dataset details"}
                </h2>
                <p>
                  {modalMode === "view"
                    ? "Review dataset information and evaluation records."
                    : "Configure your dataset and its evaluation records."}
                </p>
              </div>

              <button
                className="dataset-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            {modalMode === "view" && selectedDataset ? (
              <div className="dataset-view-content">
                <div className="dataset-detail-overview">
                  <div className="dataset-detail-icon">
                    <Database size={23} />
                  </div>
                  <div>
                    <h3>{selectedDataset.name}</h3>
                    <p>{selectedDataset.description || "No description provided."}</p>
                  </div>
                </div>

                <div className="dataset-detail-stats">
                  <div>
                    <span>Records</span>
                    <strong>{selectedDataset.records_count || 0}</strong>
                  </div>
                  <div>
                    <span>Project</span>
                    <strong>{getProjectName(selectedDataset.project_id)}</strong>
                  </div>
                  <div>
                    <span>Created</span>
                    <strong>{formatDate(selectedDataset.created_at)}</strong>
                  </div>
                </div>

                <div className="dataset-records-heading">
                  <h3>Dataset records</h3>
                  <span>
                    {selectedDataset.data?.records?.length || 0} samples
                  </span>
                </div>

                {!selectedDataset.data?.records?.length ? (
                  <div className="dataset-no-records">
                    No evaluation records are available in this dataset.
                  </div>
                ) : (
                  <div className="dataset-record-list">
                    {selectedDataset.data.records.map((record, index) => (
                      <div className="dataset-record-view" key={index}>
                        <div className="dataset-record-number">
                          RECORD {String(index + 1).padStart(2, "0")}
                        </div>
                        <div className="dataset-record-field">
                          <label>INPUT</label>
                          <p>{record.input}</p>
                        </div>
                        <div className="dataset-record-field">
                          <label>EXPECTED OUTPUT</label>
                          <p>{record.expected_output || "Not specified"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="dataset-modal-footer">
                  <button className="datasets-secondary-btn" onClick={closeModal}>
                    Close
                  </button>
                  <button
                    className="datasets-primary-btn"
                    onClick={() => openEdit(selectedDataset)}
                  >
                    <Pencil size={15} />
                    Edit dataset
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="dataset-form">
                  <div className="dataset-form-group">
                    <label>Dataset name *</label>
                    <input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="e.g. General Knowledge Evaluation"
                    />
                  </div>

                  {modalMode === "create" && (
                    <div className="dataset-form-group">
                      <label>Project *</label>
                      <select
                        value={projectId}
                        onChange={(event) => setProjectId(event.target.value)}
                      >
                        <option value="">Select a project</option>
                        {projects.map((project) => (
                          <option value={project.id} key={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                      {projects.length === 0 && (
                        <small>Create a project before adding a dataset.</small>
                      )}
                    </div>
                  )}

                  <div className="dataset-form-group">
                    <label>Description</label>
                    <textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Describe the purpose of this evaluation dataset..."
                      rows={3}
                    />
                  </div>

                  <div className="dataset-records-heading">
                    <div>
                      <h3>Evaluation records</h3>
                      <p>Add input and expected output pairs.</p>
                    </div>
                    <button className="dataset-add-record" onClick={addRecord}>
                      <FilePlus2 size={15} />
                      Add record
                    </button>
                  </div>

                  <div className="dataset-record-editor">
                    {records.map((record, index) => (
                      <div className="dataset-record-edit" key={index}>
                        <div className="dataset-record-edit-header">
                          <span>
                            RECORD {String(index + 1).padStart(2, "0")}
                          </span>
                          <button
                            onClick={() => removeRecord(index)}
                            title="Remove record"
                            aria-label={`Remove record ${index + 1}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="dataset-form-group">
                          <label>Input *</label>
                          <textarea
                            value={record.input}
                            onChange={(event) =>
                              updateRecord(index, "input", event.target.value)
                            }
                            placeholder="Enter the evaluation prompt or question..."
                            rows={2}
                          />
                        </div>

                        <div className="dataset-form-group">
                          <label>Expected output</label>
                          <textarea
                            value={record.expected_output}
                            onChange={(event) =>
                              updateRecord(
                                index,
                                "expected_output",
                                event.target.value
                              )
                            }
                            placeholder="Enter the expected answer..."
                            rows={2}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {error && (
                    <div className="datasets-alert dataset-modal-error">
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                <div className="dataset-modal-footer">
                  <button
                    className="datasets-secondary-btn"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    className="datasets-primary-btn"
                    onClick={saveDataset}
                    disabled={saving}
                  >
                    <Save size={15} />
                    {saving
                      ? "Saving..."
                      : modalMode === "edit"
                      ? "Save changes"
                      : "Create dataset"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
