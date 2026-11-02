# DiscoveryOS Gaps App (`backend/gaps/`)

The **Gaps** application implements **Stage 3: Research Gap Analysis** of the DiscoveryOS scientific pipeline. It reasons over the corpus of collected publications and patents to detect unexplored scientific whitespace, methodological limitations, empirical contradictions, and unaddressed technical questions. Every identified gap is grounded with explicit citations to ingested papers, categorized by gap typology, and assigned an impact and confidence score to prioritize promising scientific directions.

## Key Models
- **`ResearchGap`** (`models.py`): Models a discovered research opportunity with attributes including `gap_title`, detailed `description`, `gap_type` (`KNOWLEDGE_VOID`, `METHODOLOGICAL_LIMITATION`, `EMPIRICAL_CONTRADICTION`, `SCALE_DISCREPANCY`, `COMMERCIAL_PRIOR_ART`), `confidence` (`HIGH`, `MEDIUM`, `LOW`), `impact_score` (1.0 - 10.0), `evidence` (array of linked `KnowledgeItem` citations with contextual rationale), and `suggested_direction`.

## Main Services & Modules
- **Whitespace Reasoner** (`services.py`): Performs semantic clustering and cross-paper comparative reasoning to isolate unresolved contradictions, unproven assumptions, and unaddressed domain problems using the resilient LLM cascade and ChromaDB semantic similarity.
- **Celery Task** (`tasks.py`): `analyze_gaps_task` coordinating asynchronous background execution, logging execution status to `TaskLog`, and emitting live `AgentActivityEvent` telemetry.

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/gaps/` | List and filter research gaps across projects |
| `POST` | `/api/gaps/` | Manually record or edit a research gap |
| `GET/PATCH` | `/api/gaps/<id>/` | Retrieve or update a specific gap, evidence, or review flag |
| `DELETE` | `/api/gaps/<id>/` | Remove a research gap from project scope |
| `POST` | `/api/projects/<id>/analyze_gaps/` | Trigger Stage 3 asynchronous gap reasoning pipeline |
| `GET` | `/api/projects/<id>/gaps_status/` | Poll status and completion percentage of gap analysis |
| `GET` | `/api/projects/<id>/project_gaps/` | Retrieve all research gaps discovered for a project |
