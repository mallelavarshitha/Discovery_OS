# Discovery_OS Architecture Notes

## Overview

**Discovery_OS** is an integrated full-stack research platform designed to orchestrate scientific literature analysis, patent ingestion, multi-stage project workflows, and autonomous asynchronous analysis pipelines.

```
┌────────────────────────────────────────────────────────┐
│               Frontend (Next.js 14 App Router)         │
│          TypeScript, Tailwind CSS, Port: 3000          │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP / JSON REST APIs
                           │ CORS Whitelisted (3000 -> 8000)
┌──────────────────────────▼─────────────────────────────┐
│             Backend API Layer (Django REST Framework)  │
│                Port: 8000 (discoveryos)                │
│                                                        │
│  ┌────────────────┐ ┌────────────────┐ ┌────────────┐  │
│  │    accounts    │ │    projects    │ │  knowledge │  │
│  │ (Auth & Roles) │ │  (Workflows)   │ │  (Papers)  │  │
│  └────────────────┘ └────────────────┘ └────────────┘  │
│                                                        │
│                  GET /api/health/                      │
└──────────────┬───────────────────────────┬─────────────┘
               │                           │
               ▼                           ▼
┌───────────────────────────┐ ┌───────────────────────────┐
│     PostgreSQL Database   │ │    Celery + Redis Broker  │
│  (Configured via .env)    │ │   (Async Task Processing) │
└───────────────────────────┘ └───────────────────────────┘
```

---

## Directory Structure

```
Discovery_OS/
├── .gitignore                      # Git ignore definitions for Python and Node
├── README.md                       # Comprehensive setup and run documentation
├── docs/
│   └── architecture.md             # System architecture notes
├── frontend/
│   ├── .env.example                # Example environment variables
│   ├── .env.local                  # Active local environment variables
│   ├── package.json                # Dependencies and scripts
│   ├── tsconfig.json               # TypeScript configuration
│   ├── tailwind.config.ts          # Tailwind CSS theme and plugins
│   ├── postcss.config.mjs          # PostCSS configuration
│   ├── next.config.mjs             # Next.js 14 settings
│   └── src/
│       └── app/
│           ├── globals.css         # Global styling and CSS variables
│           ├── layout.tsx          # Root layout shell
│           └── page.tsx            # Main health check & status UI
└── backend/
    ├── .env.example                # Example backend environment variables
    ├── .env                        # Local backend environment variables (gitignored)
    ├── requirements.txt            # Python dependencies (Django, DRF, Celery, etc.)
    ├── manage.py                   # Django CLI entrypoint
    ├── discoveryos/
    │   ├── __init__.py             # Exports celery_app
    │   ├── celery.py               # Celery application & task broker config
    │   ├── settings.py             # Central settings (django-environ, CORS, DRF)
    │   ├── urls.py                 # Root URL router & /api/health/ endpoint
    │   ├── wsgi.py                 # WSGI production server entrypoint
    │   └── asgi.py                 # ASGI async server entrypoint
    ├── accounts/                   # User authentication & researcher profiles
    │   ├── models.py               # UserProfile model
    │   ├── serializers.py          # User & profile serializers
    │   ├── views.py                # CurrentUserView endpoint
    │   └── urls.py                 # /api/accounts/ routes
    ├── projects/                   # Research project management & workflow stages
    │   ├── models.py               # Project, WorkflowStage models
    │   ├── serializers.py          # ProjectSerializer, WorkflowStageSerializer
    │   ├── views.py                # ProjectViewSet, WorkflowStageViewSet
    │   └── urls.py                 # /api/projects/ routes
    └── knowledge/                  # Scientific papers & patents collection
        ├── models.py               # KnowledgeItem model
        ├── serializers.py          # KnowledgeItemSerializer
        ├── views.py                # KnowledgeItemViewSet
        └── urls.py                 # /api/knowledge/ routes
```

---

## Backend Apps Breakdown

### 1. `accounts` (`/api/accounts/`)
- **Purpose**: Manages user identity, researcher roles, authentication, and user metadata.
- **Key Models**: `UserProfile` (linked 1-to-1 with Django's built-in `User`).

### 2. `projects` (`/api/projects/`)
- **Purpose**: Organizes scientific research into initiatives and step-by-step workflow stages.
- **Key Models**:
  - `Project`: Top-level container with UUID primary key, name, and owner.
  - `WorkflowStage`: Ordered steps with state transitions (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED`) and metadata JSON.

### 3. `knowledge` (`/api/knowledge/`)
- **Purpose**: Ingests, catalogs, and stores scientific papers, patents, and technical literature.
- **Key Models**: `KnowledgeItem` with support for DOIs, author metadata, abstracts, and arbitrary metadata payloads.

---

## Asynchronous Infrastructure (Celery & Redis)

- **Celery App**: Configured in `backend/discoveryos/celery.py` and initialized inside `backend/discoveryos/__init__.py`.
- **Broker & Results Backend**: Uses Redis (`redis://localhost:6379/0`), configurable via `CELERY_BROKER_URL` in `.env`.
- **Task Discovery**: Automatic autodiscovery enabled across all Django apps via `app.autodiscover_tasks()`.
- **Simplification / Fallback**: If Redis is not running locally, background work can run synchronously or via Python `threading.Thread` in development.

---

## Database Configuration

- Configured using `django-environ` via `DATABASE_URL` in `backend/.env`.
- Default: `postgres://postgres:postgres@localhost:5432/discovery_os` (PostgreSQL 14+).
