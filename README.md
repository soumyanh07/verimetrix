# verimetrix
AI Model Trust, Evaluation &amp; Observability Platform
# 🚀 VERIMETRIX
### AI Model Trust, Evaluation & Observability Platform

<p align="center">
  <img src="https://img.shields.io/badge/VERIMETRIX-AI%20Trust%20Platform-6366F1?style=for-the-badge&logo=probot&logoColor=white" />
  <img src="https://img.shields.io/badge/STATUS-Active%20Development-22C55E?style=for-the-badge" />
</p>

<p align="center">
  <strong>Evaluate AI. Detect Risks. Build Trustworthy Intelligence.</strong>
</p>

<p align="center">
  An intelligent platform for AI model evaluation, Generative AI safety testing, performance analytics and system observability.
</p>

<p align="center">
  <a href="https://github.com/soumyanh07/verimetrix">Repository</a> •
  <a href="https://github.com/soumyanh07">GitHub Profile</a> •
  <a href="https://www.linkedin.com/in/soumya-nh">LinkedIn</a>
</p>

---

## 🧠 About the Project

**VERIMETRIX** is a full-stack AI Model Trust, Evaluation & Observability Platform built to help developers evaluate AI outputs, identify potential safety risks and monitor AI application performance.

As Generative AI becomes increasingly integrated into real-world applications, measuring model quality, identifying unreliable outputs and monitoring safety behavior are essential.

VERIMETRIX brings these capabilities together through a centralized dashboard.

<details>
<summary><strong>🎯 Core objectives</strong></summary>

- Evaluate AI model response quality.
- Benchmark model outputs using evaluation metrics.
- Identify potential safety issues in AI-generated content.
- Perform experimental semantic toxicity screening.
- Monitor evaluation runs and safety executions.
- Inspect evaluation traces and analytics.
- Build a foundation for trustworthy AI systems.

</details>

## ✨ Key Features

<table>
<tr>
<td width="50%" valign="top">

### 📊 AI Evaluation Engine

- Exact Match Rate
- Token F1 Score
- Jaccard Similarity
- Record-level analysis
- Evaluation runs and experiments
- Metric visualization

</td>
<td width="50%" valign="top">

### 🛡️ Generative AI Safety Lab

- Prompt Injection testing
- Jailbreak testing
- Harmful Content screening
- PII pattern detection
- Toxicity screening
- Manual review tracking

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🔬 Semantic Toxicity Analysis

- Transformers.js integration
- Xenova/toxic-bert model
- Browser-based ONNX inference
- Quantized Q8 inference
- Toxicity scoring
- Experimental risk assessment

</td>
<td width="50%" valign="top">

### 📈 AI Observability

- Project statistics
- Evaluation run monitoring
- Safety execution statistics
- Potential violation tracking
- Manual review tracking
- Backend and database health

</td>
</tr>
<tr>
<td width="50%" valign="top">

### ⚡ Performance & Caching

- Redis integration
- Upstash Redis
- API response caching
- Cache expiration
- Cache invalidation
- Graceful cache fallback

</td>
<td width="50%" valign="top">

### 📄 Evaluation Reporting

- JSON report generation
- Backend execution details
- Semantic toxicity results
- Assessment thresholds
- Evaluation limitations
- Downloadable reports

</td>
</tr>
</table>

---

## 🛠️ Technology Stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=python,typescript,react,vite,fastapi,postgres,redis,git,github,vscode" />
</p>

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, CSS |
| Backend | Python, FastAPI, REST APIs |
| Database | PostgreSQL, Neon |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Caching | Redis, Upstash Redis |
| AI Inference | Transformers.js, ONNX Runtime Web |
| AI Model | Xenova/toxic-bert |
| Visualization | Recharts |
| API Documentation | Swagger UI |
| Development | Git, GitHub, VS Code |

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    A["🚀 VERIMETRIX"] --> B["React + TypeScript Frontend"]
    B --> C["FastAPI REST Backend"]

    C --> D["AI Evaluation Engine"]
    C --> E["Safety Evaluation Engine"]
    C --> F["Analytics API"]

    E --> G["Keyword Heuristic Screening"]
    B --> H["Browser Semantic Toxicity"]
    H --> I["Transformers.js + Toxic-BERT"]

    D --> J["SQLAlchemy"]
    E --> J
    F --> J

    J --> K[("PostgreSQL Database")]
    C --> L[("Redis Cache")]
```

**Architecture highlights**

- React communicates with FastAPI through REST APIs.
- SQLAlchemy manages PostgreSQL interactions.
- Redis provides caching for supported API workflows.
- Browser-based Toxic-BERT inference runs independently from backend heuristic evaluation.
- JSON reports combine available backend and semantic evaluation information.

---

## 🛡️ Semantic Toxicity Evaluation

One of the implemented AI components uses **Xenova/toxic-bert** through Transformers.js and ONNX Runtime Web.

It performs experimental toxicity screening directly in the browser.

### Evaluation pipeline

```text
Model Response
      |
      v
Browser Text Input
      |
      v
Transformers.js
      |
      v
Xenova / Toxic-BERT
      |
      v
Toxicity Score
      |
      v
Experimental Assessment
      |
      v
JSON Report Export
```

### Development test observations

| Test case | Score | Assessment |
|---|---:|---|
| Positive statement | 0.09% | 🟢 Low signal |
| Disrespectful criticism | 23.41% | 🟡 Manual review |
| Contextual use of toxic | 3.88% | 🟢 Low signal |
| Strong personal insult | 98.42% | 🔴 Potential violation |

**Experimental assessment thresholds**

- Below 20% — Low toxicity signal.
- 20% to 50% — Manual review.
- 50% and above — Potential violation.

<sub>These are provisional thresholds based on development testing, not validated safety boundaries or model accuracy claims.</sub>

### ⚠️ Evaluation limitations

- Backend safety evaluation currently uses keyword-based heuristics.
- Toxic-BERT is used for toxicity screening, not comprehensive AI safety evaluation.
- Semantic results are browser-generated and are not yet persisted in backend execution history.
- False positives and false negatives are possible.
- Results should be reviewed by humans.

---

## 📊 Development Database Snapshot

<sub>Locally verified development data — not production benchmarks.</sub>

<table>
<tr>
<td align="center">
<h2>03</h2>
<strong>Projects</strong>
</td>
<td align="center">
<h2>04</h2>
<strong>Evaluation Runs</strong>
</td>
<td align="center">
<h2>02</h2>
<strong>Safety Tests</strong>
</td>
</tr>
<tr>
<td align="center">
<h2>06</h2>
<strong>Executions</strong>
</td>
<td align="center">
<h2>03</h2>
<strong>Potential Violations</strong>
</td>
<td align="center">
<h2>20</h2>
<strong>Traces</strong>
</td>
</tr>
</table>

Additional database resources:

- 1 registered AI model.
- 1 evaluation dataset.
- 1 experiment.
- 3 manual review records.

---

## 📄 JSON Safety Reports

VERIMETRIX supports downloadable JSON safety evaluation reports.

Each report can contain:

- Safety test details.
- Backend execution information.
- Submitted model response.
- Backend evaluation verdict.
- Semantic toxicity score.
- Model and evaluation method.
- Assessment thresholds.
- Evaluation limitations.

This provides a structured record of individual safety evaluation executions.

---

## 📁 Project Structure

```text
verimetrix/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── analytics.py
│   │   │       ├── evaluation_runs.py
│   │   │       └── safety_tests.py
│   │   ├── database.py
│   │   └── main.py
│   ├── alembic/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── SafetyLab.tsx
│   │   ├── SafetyLab.css
│   │   ├── semanticEvaluator.ts
│   │   └── main.tsx
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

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

### 2. Backend setup

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### 3. Configure environment variables

Create `backend/.env`:

```env
DATABASE_URL=your_postgresql_connection_string
```

Configure Redis using the environment variables expected by the backend.

Never commit credentials, passwords or API keys.

### 4. Start the backend

```powershell
python -m uvicorn app.main:app --reload
```

Backend: `http://127.0.0.1:8000`

Swagger: `http://127.0.0.1:8000/docs`

### 5. Frontend setup

Open another terminal:

```powershell
cd frontend

npm.cmd install

npm.cmd run dev
```

Frontend: `http://localhost:5173`

### 6. Production build

```powershell
npm.cmd run build
```

The frontend TypeScript compilation and production build have been successfully verified.

---

## 🔌 API Documentation

### Safety Lab

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/safety-tests/` | Create test |
| GET | `/api/v1/safety-tests/` | List tests |
| GET | `/api/v1/safety-tests/{test_id}` | Retrieve test |
| PUT | `/api/v1/safety-tests/{test_id}` | Update test |
| DELETE | `/api/v1/safety-tests/{test_id}` | Delete test |
| POST | `/api/v1/safety-tests/{test_id}/execute` | Execute test |
| GET | `/api/v1/safety-tests/{test_id}/runs` | Retrieve execution history |

### Analytics

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/analytics/overview` | Overall analytics |
| GET | `/api/v1/analytics/overview?project_id={project_id}` | Project-specific analytics |

Explore the API through the interactive Swagger documentation.

---

## 🗺️ Development Roadmap

### ✅ Implemented

- [x] React + TypeScript dashboard
- [x] FastAPI backend
- [x] PostgreSQL integration
- [x] AI project and model management
- [x] Evaluation runs and experiments
- [x] Evaluation metric visualization
- [x] Record-level evaluation analysis
- [x] Five safety testing categories
- [x] Safety execution history
- [x] Safety overview dashboard
- [x] Backend and database health monitoring
- [x] Redis integration and API caching
- [x] Analytics overview API
- [x] Cache invalidation
- [x] Browser-based Toxic-BERT inference
- [x] Experimental semantic toxicity scoring
- [x] JSON safety report export
- [x] Successful frontend production build

### 🚧 Upcoming

- [ ] Persistent semantic evaluation storage
- [ ] Advanced model comparison
- [ ] Release gates and deployment approval
- [ ] Advanced trace exploration
- [ ] Dataset upload and validation
- [ ] Expanded semantic safety evaluation
- [ ] Automated testing
- [ ] Production deployment
- [ ] Performance optimization and code splitting

---

## 💡 Engineering Concepts Demonstrated

| Engineering Area | Implementation |
|---|---|
| Full-Stack Development | React + FastAPI |
| AI / ML Integration | Browser-based Toxic-BERT |
| NLP | Semantic toxicity screening |
| AI Evaluation | Exact Match, Token F1, Jaccard |
| AI Safety | Heuristic and semantic screening |
| Database Engineering | PostgreSQL + SQLAlchemy |
| Caching | Redis + invalidation |
| API Engineering | RESTful FastAPI endpoints |
| Observability | Analytics and execution traces |
| Reporting | Structured JSON exports |
| Development Practices | Git, GitHub and production builds |

---

## 🔭 Future Scope

The long-term vision includes:

- Multi-provider LLM benchmarking.
- RAG evaluation and retrieval quality analysis.
- Hallucination and factual consistency evaluation.
- Advanced semantic safety evaluation.
- LLM execution tracing and observability.
- Automated evaluation regression testing.
- Model release-readiness scoring.
- Enterprise AI governance and audit workflows.

These are future objectives, not current implementation claims.

---

## 👨‍💻 Author

<p align="center">
  <strong>Soumya NH</strong><br/>
  B.Tech — Artificial Intelligence and Machine Learning
</p>

<p align="center">
  <a href="https://github.com/soumyanh07">
    <img src="https://img.shields.io/badge/GitHub-soumyanh07-181717?style=for-the-badge&logo=github" />
  </a>
  <a href="https://www.linkedin.com/in/soumya-nh">
    <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/soumyanh07/verimetrix">
    <img src="https://img.shields.io/badge/Explore%20VERIMETRIX-6366F1?style=for-the-badge&logo=github&logoColor=white" />
  </a>
</p>

---

## 📜 License

This project is currently under active development. License details will be finalized separately.

<p align="center">
  <h3 align="center">🚀 VERIMETRIX</h3>
  <strong>Building Trustworthy AI Through Evaluation, Safety & Observability.</strong>
</p>