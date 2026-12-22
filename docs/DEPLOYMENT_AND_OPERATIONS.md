# Deployment and Operations — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `VERIFIED LOCAL / PRODUCTION CONFIG DOCUMENTED`

## 1. Runtime Architecture
- No `docker-compose.yml` is present in the repository; local execution uses Python `.venv` (`runserver 8104`) and Next.js 15 (`next dev` or `standalone/server.js` on `3104`).
- `backend/config/settings.py` supports SQLite (default or `sqlite:///...`) and PostgreSQL (`DATABASE_URL=postgres://...` via `psycopg`).
- `celery` and `redis` dependencies exist in `requirements.txt` and `CELERY_BROKER_URL` in `settings.py`, though no Celery app or async task workers are currently wired; CSV ingestion and PDF generation run synchronously inside request handlers.

## 2. Health Checks
- `GET /api/v1/health/` executes `SELECT 1` against the configured database and returns HTTP `200` (`{"status": "ok", "database": "ok"}`) or `503`.
