# VERIMETRIX
### AI Model Trust, Evaluation & Observability Platform

<p align="center">
  <strong>Making AI systems measurable, testable, and more trustworthy.</strong>
</p>

<p align="center">
  An end-to-end platform for evaluating AI outputs, monitoring model behaviour, analysing quality metrics, and exploring AI safety signals.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" />
</p>

<p align="center">
  <a href="https://github.com/soumyanh07/verimetrix">GitHub Repository</a> •
  <a href="http://127.0.0.1:8000/docs">API Documentation (Local)</a>
</p>

---

## Overview

AI models are becoming increasingly powerful, but measuring their output quality, identifying unreliable responses, and understanding their behaviour remain important engineering challenges.

**VERIMETRIX** is an AI evaluation and observability platform designed to address these challenges.

It provides a structured environment to register AI models and datasets, create evaluation experiments, execute model outputs against expected results, calculate measurable performance metrics, and inspect evaluation traces.

The platform also includes an experimental browser-based toxicity screening capability and a Safety Lab for investigating potential AI safety issues.

Rather than treating AI evaluation as a single accuracy score, VERIMETRIX brings together evaluation workflows, metrics, execution history, safety signals, and reporting in one workspace.

## Why I Built VERIMETRIX

While learning Artificial Intelligence and Machine Learning, I became interested in a question:

**How do we know whether an AI model is actually producing reliable outputs?**

Training a model is only one part of building an AI system. Evaluating its outputs, understanding failures, tracking performance, and investigating unsafe behaviour are equally important.

I built VERIMETRIX to explore these challenges through a practical full-stack AI engineering project.

My objective was to combine:

- Machine Learning evaluation concepts.
- Data-driven performance measurement.
- Backend engineering and database design.
- AI safety experimentation.
- Full-stack application development.
- API development and observability.

## Platform Modules

### 1. Experiment Studio

A dedicated workspace for designing and executing AI evaluation experiments.

**Capabilities:**
- Create and manage evaluation experiments.
- Associate experiments with projects and datasets.
- Create evaluation runs.
- Submit model outputs for evaluation.
- Compare generated outputs against expected outputs.
- Calculate evaluation metrics.
- Persist evaluation results.
- Inspect individual record-level comparisons.
- View evaluation reports after refreshing the application.

**Currently implemented evaluation metrics:**

| Metric | Purpose |
|---|---|
| Exact Match Rate | Measures exact output matches |
| Token F1 | Measures word-level precision and recall overlap |
| Jaccard Similarity | Measures unique-token overlap |

These metrics currently provide lexical comparisons. They do not independently establish semantic correctness, factual accuracy, or reasoning quality.

### 2. AI Safety Lab

A workspace for experimenting with AI safety checks and inspecting potential violations.

**Capabilities:**
- Manage safety test configurations.
- Execute safety test runs.
- Inspect potential violations.
- Track manual review cases.
- Maintain execution history.
- Explore safety-related traces.

The current backend safety screening includes keyword-based heuristics. It is an experimental screening layer, not a comprehensive security or safety guarantee.

### 3. Browser-Based Semantic Toxicity Evaluation

VERIMETRIX includes an experimental semantic toxicity screening capability using Transformers.js.

**Technology:**
- Transformers.js
- Xenova/toxic-bert
- ONNX Runtime Web

The model performs browser-side toxicity classification and returns a toxicity score with a screening assessment.

**Important:** This module is an experimental toxicity screening feature. Its results should not be interpreted as a complete AI safety assessment. The current semantic results are not part of the persisted evaluation-run metrics.

### 4. Analytics & Observability

The platform includes backend analytics and data access improvements.

**Capabilities:**
- Evaluation overview endpoint.
- Project-level analytics filtering.
- Evaluation run tracking.
- Execution history.
- Trace records.
- Redis-backed API caching.
- Cache invalidation after relevant data changes.

### 5. Evaluation Reporting

Evaluation reports provide a structured view of model-output comparisons.

Reports include:
- Evaluation run status.
- Dataset information.
- Number of evaluated records.
- Exact Match Rate.
- Mean Token F1.
- Mean Jaccard Similarity.
- Record-level comparison results.
- Evaluation methodology and limitations.

JSON report export is also available in the Safety Lab.

---

## System Architecture

```mermaid
flowchart TB
    A[User] --> B[React + TypeScript Frontend]

    B --> C[FastAPI Backend]

    C --> D[API Routes]
    D --> E[Evaluation Engine]
    D --> F[Safety Lab Services]
    D --> G[Analytics Services]

    E --> H[(Neon PostgreSQL)]
    F --> H
    G --> H

    C --> I[(Upstash Redis Cache)]

    B --> J[Transformers.js]
    J --> K[ONNX Runtime Web]
    K --> L[Toxic-BERT Model]
```

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL, Neon |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Caching | Redis, Upstash |
| AI / ML | Transformers.js, Toxic-BERT |
| Inference | ONNX Runtime Web |
| API Testing | Swagger UI |
| Version Control | Git, GitHub |

## Evaluation Engine: Technical Approach

The evaluation engine accepts generated model outputs and compares them against expected dataset outputs.

Each dataset record contains:

- Input
- Expected output

The user supplies one generated output per record.

The engine validates the submitted outputs and calculates three lexical metrics.

**1. Exact Match Rate**

Measures the proportion of outputs that match the expected output after normalization.

**2. Token F1**

Calculates word-overlap precision and recall, combining them into an F1 score.

**3. Jaccard Similarity**

Measures the overlap between unique tokens in generated and expected outputs.

Evaluation runs, result metrics, and record-level traces are stored for later inspection.

This creates a repeatable evaluation workflow rather than relying on temporary frontend calculations.

## Database & Data Management

VERIMETRIX uses PostgreSQL to maintain structured application data.

Core entities include:

- Projects
- AI Models
- Datasets
- Experiments
- Evaluation Runs
- Evaluation Results
- Safety Tests
- Safety Test Runs
- Traces

SQLAlchemy manages database interactions, while Alembic supports database schema migrations.

Redis is used to cache selected API responses and reduce repeated database reads.

## API Documentation

The backend exposes REST APIs through FastAPI.

When running locally, interactive API documentation is available at:

```text
http://127.0.0.1:8000/docs
```

Important API areas include:

| API | Purpose |
|---|---|
| `/api/v1/projects/` | Project management |
| `/api/v1/datasets/` | Dataset management |
| `/api/v1/experiments/` | Experiment management |
| `/api/v1/evaluation-runs/` | Evaluation run management |
| `/api/v1/analytics/overview` | Analytics overview |

Evaluation execution:

```http
POST /api/v1/evaluation-runs/{run_id}/execute
```

Example request:

```json
{
  "model_outputs": [
    "Artificial Intelligence is the simulation of human intelligence by machines.",
    "Machine Learning enables systems to learn from data."
  ]
}
```

The number of submitted outputs must match the number of dataset records.

---

## Getting Started

### Prerequisites

- Python 3.11 or compatible supported Python version.
- Node.js and npm.
- PostgreSQL database.
- Redis connection for the caching functionality.

### 1. Clone the repository

```bash
git clone https://github.com/soumyanh07/verimetrix.git
cd verimetrix
```

### 2. Backend setup

```bash
cd backend

python -m venv .venv
```

Activate the environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables in `backend/.env` using the required database and Redis connection settings.

Start the backend:

```bash
python -m uvicorn app.main:app --reload
```

Backend:

```text
http://127.0.0.1:8000
```

Swagger:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Open the frontend:

```text
http://localhost:5173
```

---

## Engineering Highlights

This project demonstrates practical experience with:

- Building a full-stack AI-focused application.
- Designing RESTful APIs using FastAPI.
- Structuring relational data using PostgreSQL and SQLAlchemy.
- Implementing database-backed evaluation workflows.
- Calculating and interpreting ML evaluation metrics.
- Building browser-based machine learning inference.
- Implementing Redis caching and cache invalidation.
- Designing traceable evaluation execution workflows.
- Integrating frontend and backend systems.
- Managing source code and development workflows through Git and GitHub.

## Current Limitations

VERIMETRIX is an evolving engineering project. Some capabilities remain experimental or planned.

- Current evaluation metrics measure lexical overlap rather than semantic correctness.
- Toxicity screening is experimental and does not cover every safety category.
- Safety heuristics can produce false positives and false negatives.
- Semantic toxicity results are not yet persisted as evaluation-run metrics.
- Model comparison and release-gate workflows are planned enhancements.
- Automated test coverage and production deployment are still being developed.

I believe documenting limitations is an important part of responsible AI engineering.

## Roadmap

- [x] Full-stack application foundation.
- [x] Project, model and dataset management.
- [x] Experiment management.
- [x] Evaluation run creation and execution.
- [x] Lexical evaluation metrics.
- [x] Persistent evaluation results and record-level traces.
- [x] Safety Lab foundation.
- [x] Experimental browser-based toxicity screening.
- [x] Redis-backed API caching.
- [ ] Advanced semantic evaluation metrics.
- [ ] Model comparison workspace.
- [ ] Advanced trace explorer.
- [ ] Configurable AI release gates.
- [ ] Expanded automated testing.
- [ ] Production deployment and monitoring.

## About the Developer

**AI & Machine Learning Engineering Student | Aspiring AI Engineer**

I am an undergraduate Artificial Intelligence and Machine Learning student interested in building practical AI systems that combine machine learning, data science, backend engineering, and Generative AI.

I enjoy working on projects that move beyond theoretical concepts and explore how intelligent systems can be developed, evaluated, and improved in real-world applications.

VERIMETRIX represents my exploration of AI evaluation, responsible AI, model observability, and full-stack engineering.

### Connect With Me

- **GitHub:** [soumyanh07](https://github.com/soumyanh07)
- **LinkedIn:** [Connect on LinkedIn](https://linkedin.com/in/soumya-nh)
- **Email:** soumyawork8@gmail.com

---

<p align="center">
  <strong>VERIMETRIX</strong>
  <br/>
  Building more measurable and trustworthy AI systems.
  <br/><br/>
  <sub>Developed as an independent AI & Machine Learning engineering project.</sub>
</p>
