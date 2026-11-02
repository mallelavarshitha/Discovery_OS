# DiscoveryOS Experiments App (`backend/experiments/`)

The **Experiments** application implements **Stage 5: Experiment Design** of the DiscoveryOS scientific pipeline. It synthesizes actionable laboratory and computational experiment protocols engineered to empirically test or refute active `Hypothesis` propositions. The app generates structured multi-phase methodologies, variable matrices (independent, dependent, controlled variables), quantitative benchmark targets with baseline comparisons, estimated budgets (USD) and duration, 28-day Gantt timeline schedules, and technical risk assessments.

## Key Models
- **`ExperimentDesign`** (`models.py`): One-to-one protocol model linked to a specific `Hypothesis`. Fields include `title`, `methodology` (comprehensive procedural narrative), `protocol_steps` (structured phases with week-by-week timelines and deliverables), `evaluation_metrics` (quantitative validation benchmarks with baselines and target thresholds), `expected_outcomes` (definitive success versus refutation criteria), `estimated_duration_weeks`, `estimated_risk` (`LOW`, `MEDIUM`, `HIGH`), `estimated_cost_usd`, `required_resources` (compute, hardware, or biological reagents), and `reviewed` quality flag.

## Main Services & Modules
- **Protocol Architect** (`services.py`): Generates step-by-step wet-lab or in-silico assay steps, assigns execution schedules for interactive 28-day Gantt timeline charts, balances resource budgets, and evaluates protocol reproducibility.
- **Celery Task** (`tasks.py`): `design_experiment_task` executing asynchronous background experiment synthesis, updating `TaskLog`, and reporting progress to the `AgentActivityEvent` mesh.

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/experiments/` | List and filter generated experiment protocols |
| `POST` | `/api/experiments/` | Manually author or submit a custom experiment protocol |
| `GET/PATCH` | `/api/experiments/<id>/` | Retrieve or update protocol steps, metrics, or budget |
| `DELETE` | `/api/experiments/<id>/` | Remove an experiment protocol from the project |
| `POST` | `/api/projects/<id>/design_all_experiments/` | Trigger Stage 5 automated protocol synthesis for all selected hypotheses |
| `GET` | `/api/projects/<id>/project_experiments/` | Fetch all experiment protocols generated for a specific project |
