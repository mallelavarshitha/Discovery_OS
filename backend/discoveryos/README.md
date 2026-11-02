# DiscoveryOS Core Module (`backend/discoveryos/`)

The **discoveryos** package is the central system configuration and infrastructure hub of the DiscoveryOS Django backend. It orchestrates application settings, root URL dispatching, Celery asynchronous worker setup, multi-provider LLM fallback cascades, citation grounding validation, external API health tracking, exponential backoff retries, and unified JSON exception handling.

## Key Files & Modules
- **`settings.py`**: Central Django 5 configuration managing database routing (PostgreSQL, MySQL, SQLite), REST Framework serializers and renderers, SimpleJWT token parameters, CORS whitelisting, static assets (WhiteNoise), and logging.
- **`urls.py`**: Master API gateway registering all sub-app routers (`accounts`, `groups`, `projects`, `knowledge`, `gaps`, `hypotheses`, `experiments`, `patents`), root endpoint (`ApiRootView`), and the live system database health ping (`/api/health/`).
- **`celery.py`**: Celery application definition configuring the Redis task broker (`CELERY_BROKER_URL`), result backend (`CELERY_RESULT_BACKEND`), and task autodiscovery across all installed apps.
- **`llm_cascade.py`**: Resilient multi-provider LLM cascade ensuring 100% agent uptime by cascading through:
  1. Google Gemini API (`gemini-1.5-flash`)
  2. OpenAI API (`gpt-4o-mini` / `gpt-4o`)
  3. Local Ollama instance (`localhost:11434`)
  4. Offline Deterministic Domain Synthesizer (zero-downtime, fully grounded domain knowledge synthesis).
- **`grounding_validator.py`**: Hallucination detection engine ensuring all synthesized research gaps and hypotheses carry genuine, verifiable citation links to ingested literature.
- **`api_tracker.py`**: Telemetry logger recording latency and HTTP status for external services (Crossref, OpenAlex, arXiv, Europe PMC, USPTO, LLMs) to `ExternalApiHealthLog`.
- **`retry_utils.py`**: Resilient retry utilities with exponential backoff and jitter for handling transient HTTP rate-limits (`429`) and network drops.
- **`exceptions.py`**: Custom DRF exception handler (`custom_exception_handler`) providing consistent JSON error schemas across all API responses.
