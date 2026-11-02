# DiscoveryOS System Architecture Specification

This document provides a comprehensive technical guide to the architecture, design principles, and engineering patterns powering **DiscoveryOS**, an autonomous scientific discovery and research operating system.

---

## 1. Executive System Overview

DiscoveryOS is a full-stack, multi-agent AI platform designed to accelerate scientific breakthroughs. It transforms natural-language scientific questions into literature-grounded research gaps, mathematically updated Bayesian hypotheses, actionable wet-lab and computational experiment protocols, patent prior-art novelty evaluations, and publication-grade PDF research dossiers.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        LAYER 1: CLIENT PRESENTATION                    │
│   Next.js 14 (App Router) • React 18 • TypeScript • Tailwind CSS (Light)│
│   3D Citation Graph • Multi-Agent Console • Raja AI Co-Pilot • Gantt   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / REST JSON APIs / SSE
                                    │ Port: 3000 -> 8000 (CORS Whitelisted)
┌───────────────────────────────────▼────────────────────────────────────┐
│                    LAYER 2: APPLICATION & API GATEWAY                  │
│       Django 5.x • Django REST Framework • SimpleJWT Token Auth (RBAC)  │
│   Rate Limiting • Custom Exception Handlers • DB Health Ping (/api/health)│
└──────────────┬───────────────────────────┬─────────────────────────────┘
               │ Dispatch Heavy Workload   │ Direct Sync Queries
               ▼                           ▼
┌──────────────────────────────┐ ┌───────────────────────────────────────┐
│ LAYER 3: ASYNC PROCESSING    │ │   LAYER 4: AI REASONING & AGENTS      │
│ Celery 5.x Worker Pool       │ │ Multi-Agent Mesh (7 Cognitive Personas)│
│ Redis Message Broker (Port 6379)│ Resilient LLM Cascade:              │
│ TaskLog Telemetry & Status   │ │  Gemini 1.5 -> GPT-4o -> Ollama ->  │
│ Zero-Stall Inline Fallback   │ │  Offline Deterministic Synthesizer    │
│                              │ │ Bayesian Engine: P(H|E) Probability   │
│                              │ │ ReportLab Platypus PDF Compiler       │
└──────────────┬───────────────┘ └───────────────────┬───────────────────┘
               │                                     │
               └──────────────────┬──────────────────┘
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    LAYER 5: DATA & KNOWLEDGE PERSISTENCE               │
│ Relational Database: PostgreSQL / MySQL / SQLite (backend/db.sqlite3)  │
│ Vector Store: ChromaDB Dense Vector Embeddings (backend/data/chromadb) │
│ Federated Academic APIs: OpenAlex • Crossref • Europe PMC • arXiv • USPTO│
│ Automated Backup Engine: SQLite Snapshots (.sqlite3) & SHA-256 JSON   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. The 5-Layer System Architecture

### Layer 1: Client / Presentation Layer
- **Framework & Language**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS.
- **Design System**: Royal Iris & Violet scheme (light variant) — pure white canvas (`#FFFFFF`), light gray panels (`#F5F3FF`) with thin iris violet left-borders (`#7C3AED`), high-contrast black primary buttons (`#1E1B4B`), and semantic confidence badges.
- **Visualizations**:
  - **2D & 3D Interactive Citation Graphs**: Three.js WebGL force-directed graph with co-citation clustering and HTML5 Canvas fallback (`KnowledgeGraphView.tsx`).
  - **Multi-Agent Activity Console**: Real-time reasoning stream with time-travel replay scrubber, step filtering, and Markdown audit export (`AgentActivityConsole.tsx`).
  - **28-Day Experiment Gantt Chart**: Phase, milestone, and assay resource matrix visualization (`ExperimentGanttChart.tsx`).
  - **Raja AI Research Co-Pilot**: Floating chat drawer (`Alt + C`) supporting 4 specialized advisor personas (`ChatbotDrawer.tsx`).

### Layer 2: Application & API Gateway Layer
- **Framework**: Django 5.x and Django REST Framework (DRF).
- **Authentication & Authorization**: SimpleJWT with token rotation, blacklist verification, and multi-tenant Role-Based Access Control (`UserProfile` roles: `ADMIN`, `SCIENTIST`, `PROFESSOR`).
- **Gateway Endpoints**: Global Search (`/api/search/`), Live Database Health Ping (`/api/health/`), Notifications (`/api/notifications/`), and Chat Gateway (`/api/chat/`).
- **Resilience**: Unified DRF custom exception handler (`custom_exception_handler`) ensuring standardized JSON error responses, CORS headers, and request tracking.

### Layer 3: Asynchronous Task Processing Layer
- **Worker & Broker**: Celery 5.x running against Redis (`redis://localhost:6379/0`), configured via `discoveryos/celery.py`.
- **Background Workloads**: Literature harvesting, dense vector indexing, gap detection, hypothesis generation, and protocol design.
- **Zero-Stall Fallback Execution**: In environments where Redis or Celery workers are not running, DiscoveryOS automatically detects broker status (`is_celery_broker_available`) and executes tasks inline or via thread pools, ensuring uninterrupted development.
- **Task Telemetry**: The `TaskLog` model records task name, execution latency, status (`PENDING`, `RUNNING`, `SUCCESS`, `FAILURE`), and error stack traces.

### Layer 4: AI Reasoning & Multi-Agent Intelligence Layer
- **Multi-Agent Orchestration Mesh**: Coordinates 7 distinct cognitive agent personas during pipeline execution:
  1. `Knowledge Collector`: Literature and preprint retrieval across open-access repositories.
  2. `Chroma Vector`: Dense semantic embedding and vector similarity indexing.
  3. `Gap Reasoning`: Whitespace detection and empirical contradiction analysis.
  4. `Bayesian Hypothesis`: Falsifiable proposition formulation with prior/posterior updates.
  5. `Protocol Architect`: Step-by-step assay design, resource estimation, and Gantt scheduling.
  6. `Prior-Art Examiner`: Patent claim overlap and Freedom-to-Operate (FTO) screening.
  7. `Dossier Compiler`: Publication-grade PDF brief synthesis with ReportLab.
- **Resilient LLM Cascade (`llm_cascade.py`)**: Guarantees zero downtime by attempting model providers in sequence:
  1. Google Gemini API (`gemini-1.5-flash`)
  2. OpenAI API (`gpt-4o-mini` / `gpt-4o`)
  3. Local Ollama API (`localhost:11434`)
  4. Offline Deterministic Domain Synthesizer (100% offline, grounded domain knowledge fallback).
- **Grounding & Citation Validator (`grounding_validator.py`)**: Prevents AI hallucinations by cross-checking synthesized hypotheses and gaps against ingested `KnowledgeItem` citations.
- **Bayesian Probability Engine (`hypotheses/services.py`)**: Applies Bayesian probability updating ($P(H|E) = \frac{P(E|H) \cdot P(H)}{P(E)}$) as new empirical literature evidence is accumulated.
- **Publication PDF Engine (`projects/reports.py`)**: Assembles research briefs using ReportLab Platypus with two-pass page numbering, tables, and SHA-256 cryptographic verification stamps.

### Layer 5: Data & Knowledge Persistence Layer
- **Relational Database**: Django ORM supporting PostgreSQL 14+, MySQL 8.x, and zero-config local SQLite (`backend/db.sqlite3`).
- **Vector Store**: ChromaDB embedded vector database (`backend/data/chromadb/`) storing dense text embeddings of scientific abstracts.
- **Federated Academic APIs**: Parallel integration with Crossref, OpenAlex, Europe PMC / PubMed Central, arXiv Preprints, and USPTO PatentsView.
- **Database Backup Engine**: Automated and on-demand SQLite snapshot (`.sqlite3`) and structured JSON database dumps managed by the `DatabaseBackup` model with SHA-256 checksums.

---

## 3. The 7-Stage Workflow Pipeline

DiscoveryOS executes research initiatives through a disciplined 7-stage workflow. Each stage is backed by a dedicated Django app, asynchronous Celery task, and interactive frontend view:

| Stage # | Stage Name | Django App | Asynchronous Task / Service | Primary Deliverable / Model |
| :---: | :--- | :--- | :--- | :--- |
| **Stage 1** | **Idea Inception & Framing** | `projects` | `ProjectViewSet.create` | `Project` record with domain scope, tags, and research questions |
| **Stage 2** | **Knowledge Ingestion & Vector Indexing** | `knowledge` | `tasks.collect_knowledge_task`<br>`services.harvest_literature_for_project` | `KnowledgeItem` corpus, ChromaDB embeddings, 2D/3D citation graph |
| **Stage 3** | **Research Gap Analysis** | `gaps` | `tasks.analyze_gaps_task`<br>`services.analyze_research_gaps` | `ResearchGap` records with confidence levels, impact scores, and paper citations |
| **Stage 4** | **Hypothesis Formulation** | `hypotheses` | `tasks.generate_hypotheses_task`<br>`services.generate_hypotheses_for_project` | `Hypothesis` propositions with Bayesian $P(H\|E)$ probability and refutation metrics |
| **Stage 5** | **Experiment Design** | `experiments` | `tasks.design_experiment_task`<br>`services.design_experiments_for_project` | `ExperimentDesign` protocols with variable matrices, budgets, and 28-day Gantt timeline |
| **Stage 6** | **Patent Prior-Art & FTO Check** | `patents` | `services.check_patent_claims_for_project` | `PatentCheck` records with vector similarity scores and FTO novelty flags |
| **Stage 7** | **Dossier Compilation & Feedback** | `projects` | `reports.generate_project_pdf`<br>`ProjectViewSet.feedback` | Publication-ready PDF research brief and `ProjectFeedback` dimensional ratings |

---

## 4. File-to-Feature Map

Use this directory map to quickly find where any platform capability is implemented across the frontend and backend:

| Feature / Domain | Backend Location (Models / Logic / Tasks) | Frontend Location (App Route / UI Components) |
| :--- | :--- | :--- |
| **Authentication & Profiles** | `backend/accounts/models.py`<br>`backend/accounts/views.py` | `frontend/src/app/login/page.tsx`<br>`frontend/src/contexts/AuthContext.tsx` |
| **Admin Governance & Health** | `backend/accounts/admin_views.py`<br>`backend/discoveryos/urls.py` | `frontend/src/app/dashboard/admin/page.tsx`<br>`frontend/src/components/common/DatabaseBackupCard.tsx` |
| **Project & Stage Flow** | `backend/projects/models.py`<br>`backend/projects/views.py` | `frontend/src/app/dashboard/projects/[id]/page.tsx`<br>`frontend/src/app/dashboard/page.tsx` |
| **Idea Inception (Stage 1)** | `backend/projects/models.py` (`WorkflowStage`) | `frontend/src/app/dashboard/ideas/page.tsx`<br>`frontend/src/components/ideas/IdeaGenerationSection.tsx` |
| **Literature Harvest (Stage 2)** | `backend/knowledge/services.py`<br>`backend/knowledge/tasks.py` | `frontend/src/app/dashboard/knowledge/page.tsx`<br>`frontend/src/components/knowledge/KnowledgeCollectionSection.tsx` |
| **2D & 3D Citation Graph** | `backend/knowledge/graph_service.py` | `frontend/src/components/knowledge/KnowledgeGraphView.tsx` |
| **ChromaDB Vector Store** | `backend/knowledge/vector_store.py` | Embedded service called by `knowledge` & `patents` |
| **Gap Reasoning (Stage 3)** | `backend/gaps/services.py`<br>`backend/gaps/tasks.py` | `frontend/src/app/dashboard/gaps/page.tsx`<br>`frontend/src/components/gaps/GapAnalysisSection.tsx` |
| **Hypotheses & Bayesian (Stage 4)**| `backend/hypotheses/services.py`<br>`backend/hypotheses/tasks.py` | `frontend/src/app/dashboard/hypotheses/page.tsx`<br>`frontend/src/components/hypotheses/HypothesisGenerationSection.tsx` |
| **Assay Protocols & Gantt (Stage 5)**| `backend/experiments/services.py`<br>`backend/experiments/tasks.py` | `frontend/src/app/dashboard/experiments/page.tsx`<br>`frontend/src/components/experiments/ExperimentGanttChart.tsx` |
| **Patent & FTO Screen (Stage 6)** | `backend/patents/services.py`<br>`backend/patents/models.py` | `frontend/src/app/dashboard/patents/page.tsx`<br>`frontend/src/components/patents/PatentCheckSection.tsx` |
| **PDF Dossier Export (Stage 7)** | `backend/projects/reports.py` (`generate_project_pdf`) | Triggered via "Download Dossier" button on project detail page |
| **Multi-Agent Console & Mesh** | `backend/projects/agent_events.py`<br>`backend/projects/models.py` | `frontend/src/components/common/AgentActivityConsole.tsx` |
| **Raja AI Research Co-Pilot** | `backend/projects/views.py` (`ChatbotAPIView`) | `frontend/src/components/common/ChatbotDrawer.tsx` (`Alt + C`) |
| **Lab Teams & Groups** | `backend/groups/models.py`<br>`backend/groups/views.py` | `frontend/src/app/dashboard/groups/page.tsx`<br>`frontend/src/components/groups/CreateGroupModal.tsx` |
| **LLM Resilience Cascade** | `backend/discoveryos/llm_cascade.py` | Central provider imported across all reasoning services |
| **Database Snapshots & Dumps**| `backend/projects/models.py` (`DatabaseBackup`) | `frontend/src/components/common/DatabaseBackupCard.tsx` |

---

## 5. Security & Fault-Tolerance Principles

1. **Defense-in-Depth Authentication**: JWT access tokens are short-lived, with refresh tokens rotated and blacklisted upon use.
2. **Deterministic Offline Fallbacks**: Even without external LLM API keys or local Redis brokers, the system operates completely offline without raising unhandled exceptions or blocking the user interface.
3. **Database Integrity & Cryptographic Checksums**: All automated SQLite and JSON database backups compute a SHA-256 hash upon creation, verifying snapshot authenticity before storage or download.
4. **WCAG AA Color Contrast**: The Royal Iris & Violet light theme enforces a minimum 4.5:1 contrast ratio across all text elements (`#1E1B4B` on `#FFFFFF` delivers a 20.4:1 ratio), reserving yellow (`#7C3AED`) strictly for borders, badges, fills, and icon accents.
