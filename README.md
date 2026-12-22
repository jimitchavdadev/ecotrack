# EcoTrack — Organisational Carbon Accounting

Auditable Scope 1, 2 & 3 GHG emissions inventory built with Django REST Framework, Pandas CSV ingestion, WeasyPrint PDF audit reporting, and Next.js 15.

## Quick Start
- Backend: `cd backend && .venv/bin/python manage.py migrate && .venv/bin/python manage.py seed_demo && .venv/bin/python manage.py runserver 8104`
- Frontend: `cd frontend && npm install && npm run dev` (runs on port `3104`)
- Backend tests: `make test-backend`
- Line-length check: `make lint-lines`
- Full-stack E2E: `./scripts/run_e2e.sh`
