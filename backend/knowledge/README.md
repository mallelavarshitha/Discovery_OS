# DiscoveryOS Knowledge App (`backend/knowledge/`)

The **Knowledge** application implements **Stage 2: Knowledge Collection & Ingestion** of the DiscoveryOS scientific pipeline. It conducts federated, multi-engine academic literature discovery across global open-access repositories (Crossref, OpenAlex, Europe PMC, PubMed Central, arXiv Preprints), computes dense semantic vector embeddings via ChromaDB, constructs interactive 2D and 3D citation graphs with co-citation clustering, analyzes research methodology trade-offs (advantages and limitations), and exports formatted bibliographies in BibTeX.

## Key Models
- **`KnowledgeItem`** (`models.py`): Primary entity modeling scientific publications, preprints, and patents. Stores title, authors, abstract, publication year, venue, DOI, source repository, citation count, synthesized methodological advantages/disadvantages, full-text URL, and arbitrary metadata.

## Main Services & Modules
- **Federated Harvester** (`services.py`): Queries academic APIs in parallel (`OpenAlex`, `Crossref`, `Europe PMC`, `arXiv`), deduplicates by DOI and title similarity, generates Google Scholar citation links, and extracts structured methodological evaluations.
- **Citation & Concept Graph** (`graph_service.py`): Constructs node-and-link network topology for 2D Canvas and 3D Three.js force-directed graphs, calculating centrality metrics and thematic clusters.
- **Cross-Domain Bridge** (`cross_domain.py`): Discovers analogical literature bridges and interdisciplinary connections between disparate research fields.
- **Vector Store** (`vector_store.py`): Indexes paper abstracts into a local ChromaDB collection (`backend/data/chromadb/`) for semantic retrieval and dense similarity search.
- **Celery Task** (`tasks.py`): `collect_knowledge_task` executing asynchronous background literature harvesting with fallback to threading or synchronous dispatch if Celery is offline.

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/knowledge/` | List and filter all ingested papers, preprints, and literature |
| `POST` | `/api/knowledge/` | Manually ingest a custom research paper or publication |
| `GET` | `/api/knowledge/<id>/` | Retrieve full paper details, advantages, limitations, and citations |
| `GET` | `/api/knowledge/graph/?project_id=<id>` | Retrieve 2D/3D citation graph nodes, edges, and clusters |
| `POST` | `/api/knowledge/export_bibtex/` | Export selected paper citations in standard BibTeX format |
| `POST` | `/api/projects/<id>/collect_knowledge/` | Launch Stage 2 automated federated literature harvesting |
| `GET` | `/api/projects/<id>/knowledge_status/` | Check status and progress of ongoing literature ingestion |
| `GET` | `/api/projects/<id>/knowledge_items/` | Fetch all literature items cataloged for a specific project |
