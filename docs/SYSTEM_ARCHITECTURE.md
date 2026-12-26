# System Architecture — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Architectural Style
EcoTrack follows a decoupled client-server architecture: a Next.js 15 TypeScript SPA (`frontend/`) communicates over HTTP/JSON with a Django 6.1 / DRF REST API (`backend/`) backed by SQLite (dev/test) or PostgreSQL (`DATABASE_URL`), with WeasyPrint rendering PDF audit reports.

## 2. High-Level Architecture Diagram
```mermaid
flowchart LR
    User["User / Auditor"] --> UI["Next.js 15 Frontend (port 3104)"]
    UI -->|REST JSON + Token Auth| API["Django / DRF API (port 8104)"]
    API --> ORM["Django ORM (emissions models)"]
    ORM --> DB["SQLite / PostgreSQL"]
    API --> PDF["WeasyPrint PDF & CSV Exporter"]
```

## 3. Component Responsibilities
- **Frontend:** `frontend/src/app/page.tsx` orchestrates `AuthBar`, `ScenarioPanel`, `ActivityPanel`, and `ReferenceModals` via `frontend/src/lib/api.ts`.
- **Backend API:** `emissions/views.py`, `emissions/mutation_views.py`, `emissions/auth_views.py`, `emissions/serializers.py`, `emissions/services.py`, and `emissions/reporting.py`.
- **Note on Celery/Redis:** `celery` and `redis` exist in `requirements.txt` and `CELERY_BROKER_URL` in `settings.py`, but no Celery worker or broker integration is active yet.
