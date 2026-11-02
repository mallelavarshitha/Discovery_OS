# DiscoveryOS Diagnostic & Utility Scripts (`backend/scripts/`)

This directory houses administrative, setup, diagnostic, and evaluation scripts for DiscoveryOS. Consolidating these utilities here keeps the main application directories clean and focused.

---

## Scripts Catalog

| Script Name | Purpose / Description | Usage |
| :--- | :--- | :--- |
| **`setup_db_server.py`** | Automated external database setup utility. Connects MySQL or PostgreSQL, executes all migrations, and seeds demo data. | `python scripts/setup_db_server.py --engine mysql --user root --password <PASS>` |
| **`generate_paper_figures.py`** | Scientific evaluation script that plots publication-grade charts and benchmark figures for academic papers. | `python scripts/generate_paper_figures.py` |
| **`dev_server.py`** | Standalone multi-threaded WSGI development web server on port 8000. | `python scripts/dev_server.py` |
| **`test_graph_service.py`** | Diagnostic test for 2D/3D citation and concept graph network topology generation. | `python scripts/test_graph_service.py` |
| **`test_limitation_fixes.py`** | Verification suite validating data lineage, error handling, and pipeline constraints. | `python scripts/test_limitation_fixes.py` |
| **`test_admin_fetch.py`** | Lightweight script verifying Django Admin styling and endpoint responses. | `python scripts/test_admin_fetch.py` |
| **`verify_dataflow_traceability.py`** | End-to-end integration test validating data flow across all 7 stages. | `python scripts/verify_dataflow_traceability.py` |
| **`verify_system_health.py`** | Verifies database connectivity, latency, and ORM health. | `python scripts/verify_system_health.py` |
| **`verify_all_routes.py`** | Verifies HTTP status codes across all API endpoints. | `python scripts/verify_all_routes.py` |
| **`comprehensive_audit.py`** | Platform diagnostic audit inspecting model records, foreign keys, and vector indices. | `python scripts/comprehensive_audit.py` |
| **`update_admin_styles.py`** | Utility for updating Django Admin stylesheets and templates. | `python scripts/update_admin_styles.py` |
