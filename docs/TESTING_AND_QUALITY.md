# Testing and Quality — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Automated Test Suites
- Backend pytest suite (`backend/emissions/tests.py`, `backend/emissions/test_security_and_exports.py`): 6 test cases covering inventory seeding, auth lifecycle, RBAC enforcement, activity CRUD & period locking, CSV multipart/JSON validation, scenario bounds, CSV formula sanitization, and WeasyPrint PDF generation.
- Playwright E2E suite (`frontend/e2e/ecotrack.spec.mjs`, orchestrated via `scripts/run_e2e.sh`): real Chromium browser verification against live Django (`:8104`) and Next.js standalone (`:3104`) with an isolated SQLite DB.

## 2. Quality Gates
- `make test-backend` (`cd backend && .venv/bin/pytest -v`)
- `make lint-lines` (enforces `<= 200` lines across `.py`, `.ts`, `.tsx`, `.json`, `.yml`, `.yaml` source/config files)
- `cd frontend && npx tsc --noEmit && npm run build`
- `./scripts/run_e2e.sh`
