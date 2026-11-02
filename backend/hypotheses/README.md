# DiscoveryOS Hypotheses App (`backend/hypotheses/`)

The **Hypotheses** application implements **Stage 4: Hypothesis Formulation** of the DiscoveryOS scientific pipeline. It transforms grounded research gaps into rigorous, falsifiable scientific propositions with explicit refutation criteria. The app incorporates a Bayesian confidence updating engine that models prior probability $P(H)$, likelihood $P(E|H)$, and posterior confidence $P(H|E)$ as new empirical literature and assay evidence are introduced, ensuring researchers pursue verifiable and high-yield propositions.

## Key Models
- **`Hypothesis`** (`models.py`): Models an individual scientific hypothesis linked directly to a parent `ResearchGap`. Key fields include `hypothesis_text` (falsifiable statement), `rationale` (scientific justification referencing literature evidence), `testability` (`HIGH`, `MEDIUM`, `LOW`), `confidence_score` (prior validity rating from 1.0 - 10.0), `falsification_criteria` (concrete empirical condition under which proposition is disproven), `is_selected` (active selection flag for downstream protocol design), and `metadata` (variable definitions and target metrics).

## Main Services & Modules
- **Proposition Generator & Bayesian Engine** (`services.py`): Leverages the multi-provider LLM cascade to draft testable propositions, extracts operational variables (independent, dependent, control), and computes prior and posterior Bayesian probabilities grounded in the literature corpus.
- **Celery Task** (`tasks.py`): `generate_hypotheses_task` running asynchronous background hypothesis generation, tracking status in `TaskLog`, and updating the `AgentActivityEvent` mesh.

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/hypotheses/` | List and filter generated scientific hypotheses |
| `POST` | `/api/hypotheses/` | Manually formulate or submit a new scientific hypothesis |
| `GET/PATCH` | `/api/hypotheses/<id>/` | Retrieve or update hypothesis details, rationale, or selection |
| `DELETE` | `/api/hypotheses/<id>/` | Delete a hypothesis from the project repository |
| `POST` | `/api/projects/<id>/generate_hypotheses/` | Trigger Stage 4 automated Bayesian hypothesis generation |
| `GET` | `/api/projects/<id>/hypotheses_status/` | Poll status and completion progress of hypothesis synthesis |
| `GET` | `/api/projects/<id>/project_hypotheses/` | Fetch all hypotheses tied to a specific research project |
| `POST` | `/api/projects/<id>/toggle_hypothesis/` | Toggle whether a hypothesis is active for experiment design |
