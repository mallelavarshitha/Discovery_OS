# DiscoveryOS Projects App (`backend/projects/`)

The **Projects** application is the central orchestrator of DiscoveryOS. It models scientific research initiatives across their 7-stage lifecycle (`Idea Generation` → `Knowledge Collection` → `Gap Analysis` → `Hypothesis Generation` → `Experiment Design` → `Patent Check` → `Completed`), coordinates autonomous multi-agent execution telemetry, generates publication-ready PDF research briefs, manages automated database snapshots and backups, records researcher feedback, and provides cross-domain global search.

## Key Models
- **`Project`** (`models.py`): The core initiative container tracking project title, research description, owner, active workflow stage, visibility (`PERSONAL` vs `GROUP`), soft-delete archive flag, and arbitrary domain metadata.
- **`AgentActivityEvent`** (`models.py`): Audit trail capturing autonomous steps, reasoning outputs, and handoffs emitted by the 7 specialized AI agents with timestamped state, level (`INFO`, `SUCCESS`, `WARNING`, `ERROR`), and structured JSON metadata payloads.
- **`TaskLog`** (`models.py`): Execution telemetry ledger monitoring Celery background tasks, runtime latency, status transitions, and exception stack traces.
- **`ProjectStageHistory`** (`models.py`): Immutable log recording stage transitions, measuring researcher velocity and time spent in each pipeline phase.
- **`ExternalApiHealthLog`** (`models.py`): Health monitor tracking latency and uptime for academic graph APIs (Crossref, OpenAlex, arXiv, Europe PMC, USPTO, LLM APIs).
- **`DatabaseBackup`** (`models.py`): Database preservation record managing on-demand SQLite snapshots and structured JSON dumps with SHA-256 cryptographic checksums.
- **`ProjectFeedback`** (`models.py`): Post-workflow evaluation model capturing 5-star dimensional AI quality scores, Net Promoter Score (NPS), and qualitative remarks.

## Main Services & Modules
- **Dossier Compiler** (`reports.py`): Multi-page, publication-grade PDF research brief synthesizer built on ReportLab Platypus, incorporating dynamic headers/footers, metadata tables, experiment matrices, and SHA-256 verification stamps.
- **Agent Mesh Logger & SSE** (`agent_events.py`): Real-time streaming service emitting Server-Sent Events (SSE) and persisting multi-agent reasoning steps.
- **Task Logger** (`task_logger.py`): Execution wrapper monitoring Celery task start/finish, duration, and error traces.
- **Global Search & Assistant** (`views.py`): `GlobalSearchView` (cross-model search across papers, gaps, hypotheses, experiments), `NotificationsView`, and `ChatbotAPIView` powering the Raja AI research assistant.

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/projects/` | List all accessible research projects with stage summaries |
| `POST` | `/api/projects/` | Create a new research project (Stage 1 initialization) |
| `GET/PATCH` | `/api/projects/<id>/` | Retrieve or update project details and metadata |
| `POST` | `/api/projects/<id>/advance_stage/` | Validate stage deliverables and advance to the next pipeline stage |
| `GET` | `/api/projects/<id>/download_report/` | Compile and stream the publication-grade PDF research dossier |
| `GET` | `/api/projects/<id>/agent_activity/` | Retrieve chronological multi-agent reasoning events |
| `GET` | `/api/projects/<id>/agent_stream/` | Stream real-time agent telemetry via Server-Sent Events (SSE) |
| `GET/POST` | `/api/projects/<id>/feedback/` | Submit or retrieve dimensional Stage 7 researcher feedback |
| `GET/POST` | `/api/projects/backups/` | List database snapshots or trigger an immediate SQLite/JSON backup |
| `GET` | `/api/projects/backups/<id>/download/` | Download a verified database backup file |
| `GET` | `/api/search/?q=<query>` | Global search across projects, papers, gaps, and hypotheses |
| `POST` | `/api/chat/` | Raja AI research co-pilot assistant prompt gateway |
| `GET` | `/api/notifications/` | Retrieve researcher alerts, stage completions, and system events |
