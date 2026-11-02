# DiscoveryOS Backend (`backend/`)

The DiscoveryOS backend is built on **Django 5.x** and **Django REST Framework (DRF)**. It implements an asynchronous, multi-agent scientific reasoning platform that processes natural-language scientific questions into literature-grounded research gaps, falsifiable Bayesian hypotheses, executable experiment protocols, patent freedom-to-operate checks, and publication-ready research dossiers.

---

## Django Apps Architecture

| App Folder | Primary Responsibility | Key Model(s) |
| :--- | :--- | :--- |
| [`discoveryos/`](discoveryos/README.md) | Central configuration, root URLs, Celery setup, and LLM fallback cascade | Settings, Celery App |
| [`accounts/`](accounts/README.md) | User authentication (JWT), researcher roles (RBAC), and administrative governance | `UserProfile`, `LoginAuditLog` |
| [`groups/`](groups/README.md) | Laboratory teams, institutional departments, and collaborative workspace sharing | `ResearchGroup`, `GroupMembership` |
| [`projects/`](projects/README.md) | Core initiative manager across 7 stages, agent event telemetry, and PDF reporting | `Project`, `AgentActivityEvent`, `DatabaseBackup` |
| [`knowledge/`](knowledge/README.md) | **Stage 2**: Multi-engine literature harvesting, ChromaDB vector indexing, and citation graphs | `KnowledgeItem` |
| [`gaps/`](gaps/README.md) | **Stage 3**: Literature whitespace reasoning, limitation extraction, and impact scoring | `ResearchGap` |
| [`hypotheses/`](hypotheses/README.md) | **Stage 4**: Falsifiable proposition formulation with Bayesian probability updates $P(H\|E)$ | `Hypothesis` |
| [`experiments/`](experiments/README.md) | **Stage 5**: Actionable wet-lab and computational protocol synthesis and Gantt schedules | `ExperimentDesign` |
| [`patents/`](patents/README.md) | **Stage 6**: USPTO prior-art overlap screening and Freedom-To-Operate (FTO) assessment | `PatentCheck` |

---

## Local Development & Execution

### 1. Environment Setup
```bash
# Navigate to backend directory
cd backend

# Create and activate Python virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1    # On Windows (or: source venv/bin/activate on Linux/macOS)

# Install Python dependencies
pip install -r requirements.txt
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default configuration uses SQLite for zero-config local development, or PostgreSQL via `DATABASE_URL`.

### 3. Apply Migrations
```bash
python manage.py migrate
```

### 4. Run Development Server
```bash
python manage.py runserver 127.0.0.1:8000
```
API Root available at: `http://127.0.0.1:8000/`  
Health Check available at: `http://127.0.0.1:8000/api/health/`

### 5. Asynchronous Worker & Redis (Optional)
Heavy harvesting and analysis tasks can run asynchronously via Celery:
```bash
# Start Redis (if installed locally or via Docker)
docker run -d -p 6379:6379 redis:alpine

# Start Celery Worker
celery -A discoveryos worker -l info -P threads
```
*(Note: If Redis is not running, DiscoveryOS automatically falls back to synchronous or thread-based execution without stalling)*
