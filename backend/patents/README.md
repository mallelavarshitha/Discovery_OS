# DiscoveryOS Patents App (`backend/patents/`)

The **Patents** application implements **Stage 6: Patent Prior-Art & FTO Screening** of the DiscoveryOS scientific pipeline. It safeguards scientific research by evaluating formulated hypotheses against existing patent literature, including USPTO PatentsView and international patent databases. The app calculates vector similarity scores, identifies potential claim collisions, highlights novel technical angles, and assists researchers in verifying Freedom-To-Operate (FTO) prior to laboratory resource commitment or commercialization.

## Key Models
- **`PatentCheck`** (`models.py`): Models an automated claim-overlap comparison linking an active `Hypothesis` against an indexed patent `KnowledgeItem`. Fields include `similarity_score` (cosine similarity metric from 0.0 to 1.0), `overlap_flag` (`POTENTIAL_OVERLAP` vs `NOVEL_ANGLE`), `explanation` (detailed technical justification of patent distinction or claim collision), and `metadata` (IPC/CPC classifications, grant dates, and assignee details).

## Main Services & Modules
- **Prior-Art Examiner** (`services.py`): Leverages dense vector embeddings and semantic NLP to contrast hypothesis claims with indexed patent claims, identifying overlapping disclosures and distinguishing non-infringing novel methodologies.
- **`PatentCheckViewSet`** (`views.py`): ModelViewSet providing listing, detail lookup, and review tagging for patent comparisons.

## Primary API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/patents/` | List and filter all patent prior-art comparison records |
| `POST` | `/api/patents/` | Record a manual patent claim check |
| `GET/PATCH` | `/api/patents/<id>/` | Retrieve or annotate a specific patent comparison check |
| `DELETE` | `/api/patents/<id>/` | Remove a patent check record from the project |
| `POST` | `/api/projects/<id>/check_all_patents/` | Trigger Stage 6 automated patent screening across all hypotheses |
| `GET` | `/api/projects/<id>/project_patent_checks/` | Fetch all patent novelty checks associated with a specific project |
