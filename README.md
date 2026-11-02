# DiscoveryOS — Autonomous Scientific Innovation Operating System

**DiscoveryOS** is an integrated full-stack, multi-agent AI operating system designed to accelerate scientific research and breakthrough discovery. It transforms raw natural-language scientific questions into literature-grounded research gaps, falsifiable Bayesian hypotheses, executable experimental protocols, patent freedom-to-operate evaluations, and publication-grade PDF research dossiers through an autonomous 7-stage workflow pipeline.

---

## 📁 Repository Folder Structure

```
Discovery_OS/
├── frontend/     # Next.js 14 App Router web client, TypeScript UI components, and Royal Iris & Violet design system
├── backend/      # Django 5.x REST Framework API gateway, multi-agent reasoning mesh, Celery tasks, and ORM models
└── docs/         # Architectural specifications, technical whitepapers, system diagrams, and documentation
```

- **[`/frontend`](frontend/README.md)**: Contains the client-side single-page application built with Next.js 14, React 18, TypeScript, and Tailwind CSS. Hosts all interactive stage views, 2D/3D citation graphs, the Multi-Agent Activity Console, and the Raja AI research assistant.
- **[`/backend`](backend/README.md)**: Houses the Django REST Framework backend services, Celery asynchronous task definitions, ChromaDB vector embedding stores, multi-provider LLM fallback cascades, and PDF dossier generation engines.
- **[`/docs`](docs/architecture.md)**: Contains technical architecture documentation, system layer definitions, 7-stage workflow mappings, and system design diagrams.

---

## 🏛️ Backend Django Applications

The backend is decomposed into specialized, decoupled Django applications that govern each dimension of the scientific discovery lifecycle:

- **[`discoveryos`](backend/discoveryos/README.md)**: Central configuration hub managing global settings, root URL routing, Celery app initialization, database pings (`/api/health/`), and the resilient multi-provider LLM fallback cascade.
- **[`accounts`](backend/accounts/README.md)**: Manages researcher identity, JWT authentication with token rotation, multi-tenant role-based access control (RBAC), user switching, and administrative telemetry audit logs.
- **[`groups`](backend/groups/README.md)**: Facilitates institutional research laboratory teams, collaborative workspaces, member invitations, and shared discovery project access.
- **[`projects`](backend/projects/README.md)**: The core initiative orchestrator tracking projects across the 7 stages, logging autonomous multi-agent activity events, compiling PDF briefs with ReportLab, and managing database snapshots.
- **[`knowledge`](backend/knowledge/README.md)**: Implements Stage 2 by harvesting open-access literature (Crossref, OpenAlex, Europe PMC, arXiv), indexing dense ChromaDB vector embeddings, and building 2D/3D citation graphs.
- **[`gaps`](backend/gaps/README.md)**: Implements Stage 3 by performing semantic whitespace reasoning over collected papers to discover unaddressed research opportunities, contradictions, and methodological limitations.
- **[`hypotheses`](backend/hypotheses/README.md)**: Implements Stage 4 by formulating falsifiable scientific propositions with explicit refutation criteria and mathematical Bayesian probability updating $P(H\|E)$.
- **[`experiments`](backend/experiments/README.md)**: Implements Stage 5 by synthesizing step-by-step wet-lab and computational assay protocols, resource/budget estimates, and interactive 28-day Gantt timeline schedules.
- **[`patents`](backend/patents/README.md)**: Implements Stage 6 by evaluating formulated hypotheses against USPTO prior-art patent claims to detect potential collisions and assess Freedom-To-Operate (FTO).

---

## 🚀 Setup & Execution Instructions

Follow these step-by-step instructions to set up and run the DiscoveryOS platform locally.

### 1. Prerequisites
- **Python**: 3.10, 3.11, or 3.12
- **Node.js**: 18.x or 20.x (with npm)
- **Redis** *(Optional)*: Required only for asynchronous background worker mode (zero-config synchronous fallback is active by default)

---

### 2. Backend Setup & Migrations

```bash
# 1. Navigate to the backend directory
cd backend

# 2. Create and activate a virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1    # On Windows PowerShell
# source venv/bin/activate     # On Linux / macOS

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Configure environment variables (copy template)
cp .env.example .env

# 5. Run database migrations
python manage.py migrate

# 6. (Optional) Seed demo user accounts and sample projects
python manage.py seed_demo_data

# 7. Start the Django API server
python manage.py runserver 127.0.0.1:8000
```
The backend API is now running at **`http://127.0.0.1:8000/`**.  
Live database health status is accessible at **`http://127.0.0.1:8000/api/health/`**.

---

### 3. Asynchronous Worker & Redis Setup (Optional)

By default, DiscoveryOS detects when Redis is unavailable and executes tasks synchronously or via Python thread pools. To enable dedicated background processing:

```bash
# 1. Start a local Redis server (via Docker or local service)
docker run -d --name discoveryos-redis -p 6379:6379 redis:alpine

# 2. In a separate terminal with venv activated, start the Celery worker
cd backend
celery -A discoveryos worker -l info -P threads
```

---

### 4. Frontend Setup

In a new terminal window:

```bash
# 1. Navigate to the frontend directory
cd frontend

# 2. Install Node dependencies
npm install

# 3. Configure environment variables (copy template)
cp .env.example .env.local

# 4. Start the Next.js development server
npm run dev
```
Open **`http://localhost:3000`** in your browser to launch the DiscoveryOS interface.

---

### 5. Quick Launch (Windows 1-Click)
Double-click `start_discoveryos.bat` in the repository root to start both backend and frontend servers simultaneously in separate terminal windows.

---

## 🔐 Environment Variables

DiscoveryOS provides `.env.example` templates in both `backend/` and `frontend/`. No real secrets or private credentials are included in the repository.

### Backend (`backend/.env.example` -> `backend/.env`)

| Variable | Description | Default / Example Value |
| :--- | :--- | :--- |
| `SECRET_KEY` | Django cryptographic signing key | `django-insecure-change-this-in-production-discoveryos-2026` |
| `DEBUG` | Enables Django debug mode | `True` |
| `ALLOWED_HOSTS` | Comma-separated list of valid hostnames | `localhost,127.0.0.1,0.0.0.0` |
| `CORS_ALLOWED_ORIGINS` | Frontend origins permitted for CORS requests | `http://localhost:3000,http://127.0.0.1:3000` |
| `DATABASE_URL` | PostgreSQL connection string (defaults to SQLite if omitted) | `postgres://postgres:postgres@localhost:5432/discovery_os` |
| `CELERY_BROKER_URL` | Redis broker URL for Celery async task queue | `redis://localhost:6379/0` |
| `CELERY_RESULT_BACKEND` | Redis backend URL for Celery task result storage | `redis://localhost:6379/0` |
| `GEMINI_API_KEY` *(Optional)* | Google Gemini API key for primary LLM cascade tier | *(Leave blank to use offline deterministic domain synthesizer)* |
| `OPENAI_API_KEY` *(Optional)* | OpenAI API key for secondary LLM cascade tier | *(Leave blank to use offline deterministic domain synthesizer)* |
| `OLLAMA_API_URL` *(Optional)* | Local Ollama instance URL for offline open-weights models | `http://localhost:11434` |

### Frontend (`frontend/.env.example` -> `frontend/.env.local`)

| Variable | Description | Default / Example Value |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Base URL of the Django REST Framework backend API | `http://localhost:8000` |

---

## 🔑 Pre-Configured Demo Credentials

If seeded with `python manage.py seed_demo_data`:

| Role | Username | Password | Access Privileges |
| :--- | :--- | :--- | :--- |
| **System Administrator & PI** | `varshitha` | `StrongPassword123!` | Global administration, backups, user management, and oversight |
| **Lead Research Scientist** | `chinni` | `DiscoveryOS2026!` | Project initiative creation, stage execution, and group sharing |
| **Associate Professor** | `rajasekharan` | `DiscoveryOS2026!` | Project initiative creation, stage execution, and group sharing |

*(Use the Profile Switcher in the web application for instant 1-click account switching)*

---

## 📖 Deeper Technical Architecture

For an in-depth breakdown of the **5-layer system architecture**, the **multi-agent orchestration mesh**, the **resilient LLM cascade**, and the complete **file-to-feature map**, read the detailed specification:

👉 **[Architecture Documentation (`/docs/architecture.md`)](docs/architecture.md)**
