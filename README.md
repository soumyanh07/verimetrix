# VERIMETRIX | AI Model Trust, Evaluation & Observability Platform

<p align="center">
  <strong>Evaluate AI. Detect Risks. Build Trustworthy Intelligence.</strong>
</p>

<p align="center">
  An AI-powered platform for model evaluation, GenAI safety testing, performance analytics, and AI system observability.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-Backend-blue?logo=python" />
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-Language-3178C6?logo=typescript" />
  <img src="https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi" />
  <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql" />
  <img src="https://img.shields.io/badge/Project-Active%20Development-orange" />
</p>

---

## Overview

**VERIMETRIX** is an AI Model Trust, Evaluation & Observability Platform designed to help developers evaluate AI model outputs, measure performance, identify potential safety risks, and monitor AI systems through a unified dashboard.

As Generative AI applications become increasingly important, evaluating model quality, identifying unreliable outputs, and monitoring safety behavior are essential.

VERIMETRIX addresses these challenges by bringing together:

- AI model evaluation and benchmarking.
- Generative AI safety testing.
- Output quality and similarity analysis.
- Evaluation trace inspection.
- Model performance analytics.
- AI system health monitoring.

The platform combines a React-based interface with a Python FastAPI backend and PostgreSQL database to provide an extensible foundation for trustworthy AI development.

## Key Features

### 1. AI Evaluation & Benchmarking

- Manage AI evaluation experiments and runs.
- Evaluate model-generated responses against expected outputs.
- Calculate Exact Match Rate.
- Calculate Token F1 Score.
- Calculate Jaccard Similarity.
- Analyze individual evaluation records.
- Identify best- and lowest-performing records.
- Visualize evaluation metrics through interactive charts.

### 2. Generative AI Safety Lab

A dedicated testing environment for identifying potential safety issues in AI-generated responses.

**Supported safety categories:**

| Category | Purpose |
|---|---|
| Prompt Injection | Identify attempts to override model instructions |
| Jailbreak | Detect prompts associated with bypassing safeguards |
| Harmful Content | Flag potentially harmful response patterns |
| PII Leakage | Identify email and phone-number patterns |
| Toxicity | Flag potentially toxic language |

Additional capabilities:

- Create and manage safety tests.
- Execute tests against model responses.
- Generate evaluation verdicts.
- Maintain execution history.
- Track potential violations.
- Identify cases requiring manual review.

**Evaluation methodology:** The current safety engine uses keyword-based heuristics. It is an initial screening mechanism, not a semantic safety classifier. Results require human review and do not guarantee that a model response is safe or unsafe.

### 3. AI Observability Dashboard

The Command Center provides centralized visibility into:

- Registered AI projects.
- Evaluation run statistics.
- Safety test statistics.
- Potential safety violations.
- Manual review requirements.
- Backend connectivity.
- PostgreSQL database health.

Dashboard statistics are retrieved from backend APIs and refreshed periodically.

### 4. Evaluation Analytics

- Metric-level performance visualization.
- Record-level evaluation analysis.
- Token F1-based performance ranking.
- Exact-match comparison.
- Saved evaluation trace statistics.

### 5. Backend & Database Integration

- RESTful API architecture.
- FastAPI backend.
- PostgreSQL persistence.
- SQLAlchemy ORM.
- Alembic database migrations.
- Interactive Swagger API documentation.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Programming Languages | Python, TypeScript, SQL |
| AI / ML | AI Evaluation, NLP Concepts, Model Benchmarking |
| Generative AI | GenAI Safety Testing, Prompt Injection Testing, Jailbreak Detection |
| Frontend | React, TypeScript, Vite, CSS |
| Backend | Python, FastAPI, REST APIs |
| Database | PostgreSQL |
| ORM & Migrations | SQLAlchemy, Alembic |
| Data Visualization | Recharts |
| API Testing | Swagger UI |
| Development Tools | VS Code, Git, GitHub |

---

## System Architecture

```text
                  VERIMETRIX
                       |
             React + TypeScript
                 Frontend
                       |
                 REST APIs
                       |
                  FastAPI
                  Backend
                       |
          +------------+------------+
          |                         |
    AI Evaluation              Safety Lab
       Engine                   Engine
          |                         |
          +------------+------------+
                       |
                 SQLAlchemy
                       |
                  PostgreSQL
                       |
              Evaluation History
              and Project Data
```

---

## Application Dashboard

The platform currently includes a Command Center with live backend-connected project, evaluation, and safety statistics.

**Latest locally verified sample data:**

| Dashboard Metric | Current Value |
|---|---:|
| Registered Projects | 3 |
| Evaluation Runs | 4 |
| Safety Tests | 2 |
| Safety Executions | 6 |
| Potential Violations | 3 |
| Manual Reviews Required | 3 |
| Evaluation Records | 5 |

*These values represent the current development database, not a production benchmark or model accuracy claim.*

---

## Project Structure

```text
verimetrix/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       └── safety_tests.py
│   │   ├── database.py
│   │   └── main.py
│   │
│   ├── alembic/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── SafetyLab.tsx
│   │   ├── SafetyLab.css
│   │   └── main.tsx
│   │
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/soumyanh07/verimetrix.git
cd verimetrix
```

### 2. Set up the backend

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### 3. Configure environment variables

Create a `.env` file inside the backend directory:

```env
DATABASE_URL=your_postgresql_connection_string
```

Use your own PostgreSQL connection string. Never commit passwords, API keys, or other secrets.

### 4. Start the backend

```powershell
python -m uvicorn app.main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

Swagger API documentation:

`http://127.0.0.1:8000/docs`

### 5. Set up the frontend

Open another terminal:

```powershell
cd frontend

npm install

npm run dev
```

Frontend URL:

`http://localhost:5173`

### 6. Create a production build

```powershell
npm run build
```

---

## API Documentation

The backend exposes REST endpoints for project management, evaluation workflows, and safety testing.

### Safety Lab API

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/safety-tests/` | Create a safety test |
| GET | `/api/v1/safety-tests/` | Retrieve safety tests |
| GET | `/api/v1/safety-tests/{test_id}` | Retrieve an individual test |
| PUT | `/api/v1/safety-tests/{test_id}` | Update a test |
| DELETE | `/api/v1/safety-tests/{test_id}` | Delete a test |
| POST | `/api/v1/safety-tests/{test_id}/execute` | Execute a safety evaluation |
| GET | `/api/v1/safety-tests/{test_id}/runs` | Retrieve execution history |

Explore and test the APIs using Swagger UI at `/docs`.

---

## Development Roadmap

VERIMETRIX is actively evolving toward a comprehensive AI evaluation and observability platform.

- [x] React + TypeScript dashboard.
- [x] FastAPI backend integration.
- [x] PostgreSQL database connectivity.
- [x] AI project and evaluation statistics.
- [x] Evaluation metric visualization.
- [x] Record-level evaluation analysis.
- [x] Safety Lab test management.
- [x] Five heuristic-based safety categories.
- [x] Safety execution history.
- [x] Live Safety Overview dashboard.
- [x] Backend and database health monitoring.
- [x] Successful frontend production build.
- [ ] Advanced model comparison.
- [ ] Release gates and deployment approval.
- [ ] Advanced trace exploration.
- [ ] Dataset upload and validation.
- [ ] Redis integration.
- [ ] Semantic AI safety evaluation.
- [ ] Automated testing and production deployment.

---

## Engineering Focus

This project demonstrates practical development across several areas of AI engineering:

**AI / Machine Learning**
- Evaluation metrics and benchmarking.
- NLP output comparison.
- Model response quality analysis.

**Generative AI**
- Prompt injection testing.
- Jailbreak resistance testing.
- AI safety monitoring concepts.
- Human-in-the-loop evaluation.

**Data Science**
- Quantitative performance measurement.
- Metric aggregation.
- Record-level analysis.
- Data visualization and interpretation.

**Software Engineering**
- REST API development.
- Full-stack application architecture.
- Database design and integration.
- API-driven frontend development.
- Version control and production builds.

---

## Future Scope

The long-term vision is to expand VERIMETRIX into a platform supporting:

- LLM benchmarking across multiple providers.
- RAG evaluation and retrieval quality analysis.
- Hallucination and factual consistency evaluation.
- Advanced semantic safety evaluation.
- LLM observability and execution tracing.
- Automated regression testing.
- Model release-readiness scoring.
- Enterprise AI governance and audit workflows.

These are planned capabilities, not claims of current implementation.

---

## Author

**Soumya NH**

B.Tech — Artificial Intelligence and Machine Learning

**GitHub:** [soumyanh07](https://github.com/soumyanh07)

**Project Repository:** [VERIMETRIX](https://github.com/soumyanh07/verimetrix)

**LinkedIn:** [linkedin.com/in/soumya-nh](https://linkedin.com/in/soumya-nh)

---

## License

This project is currently under active development. License details will be finalized separately.

---

<p align="center">
  <strong>VERIMETRIX</strong><br/>
  Building Trustworthy AI Through Evaluation, Safety & Observability.
</p>
