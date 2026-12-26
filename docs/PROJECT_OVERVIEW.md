# Project Overview — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Purpose & Problem Statement
- **Project ID:** `EN04`
- **Category:** 8. Environmental & Energy Systems
- **Purpose:** Auditable Scope 1, 2, and 3 organisational GHG inventory, CSV activity ingestion, reduction scenario modeling, and CSV/PDF audit reporting.

## 2. Verified Stack & Capabilities
- **Backend:** Django 6.1.4, Django REST Framework 3.18.3, `django-cors-headers`, Pandas 3.1.2, WeasyPrint 70.0, `psycopg`, `pytest`, `pytest-django`. (`celery` and `redis` are declared in `requirements.txt` for future async use.)
- **Frontend:** Next.js 15.5.31, React 19, TypeScript 5.7.3.
- **API Endpoints:** 15 routes under `/api/v1/` plus `/admin/`.
- **Data Models:** 4 domain models (`ReportingPeriod`, `EmissionFactor`, `ActivityRecord`, `ReductionScenario`) with DB check constraints.

## 3. Current Status
- Audited and remediated on branch `audit/remediation`: backend pytest (6/6), `make lint-lines`, `tsc --noEmit`, `next build`, and Playwright live Chromium E2E (1/1) all pass.
