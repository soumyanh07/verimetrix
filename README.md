# VERIMETRIX
### AI Model Evaluation, Trust & Analytics Platform

**Evaluate AI-generated responses. Measure quality. Understand model performance.**

VERIMETRIX is an AI evaluation and analytics platform that scores generated responses using quantitative metrics, stores evaluation results, and presents insights through an interactive dashboard.

[GitHub Repository](https://github.com/soumyanh07/verimetrix) · [Live Demo](#) · [Demo Video](#)

![VERIMETRIX Dashboard](docs/dashboard.png)

---

## The Problem

AI-generated responses can sound convincing while still being inaccurate, incomplete, or irrelevant. Evaluating their quality consistently requires more than manually reading outputs.

VERIMETRIX provides a structured evaluation workflow that measures response similarity, tracks evaluation runs, and helps developers inspect individual results.

## Key Features

### Evaluation Engine
- Evaluates generated responses against reference answers.
- Calculates Exact Match, Token F1, and Jaccard similarity.
- Produces record-level evaluation scores.
- Summarizes metrics across an evaluation run.

### Analytics Dashboard
- Displays evaluation summaries and run status.
- Presents metric results and record-level analysis.
- Highlights the strongest and weakest evaluated records.
- Shows saved evaluation traces for inspection.

### Backend & Data Management
- FastAPI REST API for evaluation workflows.
- PostgreSQL database integration.
- SQLAlchemy-based data persistence.
- Evaluation-run and experiment tracking.

## Evaluation Metrics

| Metric | What it measures |
|---|---|
| Exact Match | Whether the predicted response exactly matches the reference |
| Token F1 | Overlap between predicted and reference answer tokens |
| Jaccard Similarity | Similarity based on the intersection and union of token sets |

## Sample Evaluation Results

The following figures are from a sample evaluation run in the current development version. They are not a comparison of two production models.

| Metric | Observed result |
|---|---:|
| Exact Match Rate | 0.0% |
| Mean Token F1 | 63.8% |
| Mean Jaccard Similarity | 48.3% |
| Saved Evaluation Traces | 5 |
| Sample Dataset Records | 5 |

*Results depend on the dataset and evaluation configuration. These sample figures should not be interpreted as general model-performance benchmarks.*

## System Architecture

```mermaid
flowchart TD
    A[Evaluation Dataset] --> B[FastAPI Backend]
    B --> C[Evaluation Engine]
    C --> D[Metric Calculation]
    D --> E[PostgreSQL Database]
    E --> F[REST API]
    F --> G[React + TypeScript Dashboard]
    G --> H[Evaluation Analytics]
```

## Technology Stack

| Layer | Technologies |
|---|---|
| AI / Evaluation | Python, Exact Match, Token F1, Jaccard Similarity |
| Backend | FastAPI, SQLAlchemy, REST APIs |
| Database | PostgreSQL |
| Frontend | React, TypeScript, CSS |
| Development | Git, GitHub, VS Code |

## Running Locally

### 1. Clone the repository

```bash
git clone https://github.com/soumyanh07/verimetrix.git
cd verimetrix
```

### 2. Set up the backend

```bash
cd backend
python -m venv .venv
```

Activate the environment:

**Windows PowerShell**
```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your backend environment variables in `backend/.env`, including your PostgreSQL `DATABASE_URL`.

If your database is configured and migrations are ready, apply them:

```bash
alembic upgrade head
```

Start the API:

```bash
uvicorn app.main:app --reload
```

API documentation is available at:

`http://127.0.0.1:8000/docs`

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal.

## Design Decisions

- **Metric-based evaluation:** Uses transparent similarity metrics to make response scoring easier to inspect.
- **REST API architecture:** Separates evaluation logic from the frontend.
- **Persistent storage:** Uses PostgreSQL to retain evaluation-related data.
- **Record-level analysis:** Makes it possible to investigate individual responses rather than relying only on aggregate scores.

## Current Limitations

VERIMETRIX is an actively developed portfolio project. The current version demonstrates sample-response evaluation and dashboard analytics.

The following areas remain under development or require further validation:

- Integration with live external LLM inference APIs.
- Redis-based caching or background processing.
- Safety and hallucination evaluation metrics.
- Advanced metric comparison and visualization.
- Production deployment and broader end-to-end testing.

## Roadmap

- [ ] Live LLM provider integration
- [ ] Model-to-model comparison
- [ ] Advanced evaluation metrics
- [ ] Safety and hallucination evaluation
- [ ] Redis integration
- [ ] Metric comparison charts
- [ ] Automated testing and deployment

## Project Goal

The long-term goal of VERIMETRIX is to provide developers with a practical platform for evaluating, comparing, and understanding AI model behavior through measurable evidence.

---

**Built as an AI/ML engineering portfolio project.**
