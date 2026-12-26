# Feature Verification Matrix — EcoTrack

| Feature / Claim | Baseline Status | Post-Remediation Status | Verification Evidence |
|---|---|---|---|
| Scope 1, 2, 3 KPI Summary | Implemented (Python loop) | Verified (DB `Sum`/`Count` aggregation) | `GET /api/v1/inventory/`, E2E step 1 |
| Seeded Default Inventory & Demo User | Partial (`seed_default_inventory` only) | Implemented (`seed_demo` management command) | `manage.py seed_demo`, `run_e2e.sh` |
| Auth: Login / Register / Logout / Me | Login only | Implemented & Verified | `test_health_and_auth_lifecycle`, E2E step 3 |
| Reporting Periods (List, Create, Switch, Lock) | Read-only first period | Implemented & Verified (`409` when locked) | `test_activity_crud_filtering_and_period_locking`, E2E step 8 |
| Versioned Emission Factors (List, Create) | Read-only via `/inventory/` | Implemented & Verified (`GET, POST /factors/`) | `test_scenario_bounds_period_factor_validation_and_exports`, E2E step 8 |
| Manual Activity Record Create & Delete | Missing | Implemented & Verified | `test_activity_crud_filtering_and_period_locking`, E2E step 4 & 6 |
| Server-side Search & Scope/Category Filter | Missing | Implemented & Verified (`?scope=&category=&q=`) | `test_activity_crud_filtering_and_period_locking`, E2E step 6 |
| Pandas CSV Ingestion (JSON & Multipart) | JSON only, silent row drops | Implemented (atomic, 2 MB/5,000-row guard, multipart + JSON) | `test_csv_multipart_and_validation_errors`, E2E step 5 |
| Reduction Scenario Simulation & Persistence | Backend-only; frontend didn't call API | Implemented (persisted, listed, deletable) | `test_inventory_csv_import_and_reduction_scenario`, E2E step 7 |
| CSV Export (Formula-Injection Safe) | Missing | Implemented & Verified | `test_scenario_bounds_period_factor_validation_and_exports`, E2E step 9 |
| WeasyPrint PDF Audit Report Export | Claimed in README, not implemented | Implemented & Verified (`%PDF-` header, `html.escape`) | `test_scenario_bounds_period_factor_validation_and_exports`, E2E step 9 |
| Health Check (`SELECT 1` DB check) | Hardcoded JSON `ok` | Implemented & Verified | `test_health_and_auth_lifecycle` |
| `DATABASE_URL` Postgres/SQLite Parsing | Ignored env var, hardcoded SQLite | Implemented & Verified | `config/settings.py`, `run_e2e.sh` |
| Celery / Redis Async Queue | Claimed in README/requirements, unused | Documented as future/optional (sync execution verified) | `DEPLOYMENT.md`, `DEPLOYMENT_AND_OPERATIONS.md` |
