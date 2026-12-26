# EcoTrack — Organisational Carbon Accounting

![Django](https://img.shields.io/badge/Django-5.1%2B%20%2F%20DRF-092E20?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square)
![Pandas](https://img.shields.io/badge/Ingestion-Pandas-150458?style=flat-square)
![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?style=flat-square)

EcoTrack is an organisational greenhouse gas (GHG) accounting and audit reporting platform covering Scope 1, Scope 2, and Scope 3 emissions. Built with Django REST Framework, Pandas CSV ingestion, WeasyPrint PDF report generation, and a Next.js 15 App Router dashboard, it enforces reporting-period locking, versioned emission factors, formula-safe CSV exports, and persistent reduction scenario modeling.

---

## Table of Contents

- [Problem Statement & Value Proposition](#problem-statement--value-proposition)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Major Workflows](#major-workflows)
- [Core Modules](#core-modules)
- [Database & Data Model](#database--data-model)
- [API & Integrations Overview](#api--integrations-overview)
- [Authentication & Security](#authentication--security)
- [Project Directory Structure](#project-directory-structure)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Running Automated Tests](#running-automated-tests)
- [Verification Results](#verification-results)
- [Deployment Notes](#deployment-notes)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Documentation Index](#documentation-index)
- [Contributing](#contributing)

---

## Problem Statement & Value Proposition

Organisational carbon inventories are commonly maintained in fragile spreadsheets that lack versioned emission factors, audit-period locking, input validation, and reproducible export pipelines. EcoTrack provides:

1. **Auditable GHG Ledger:** Records `ActivityRecord` entries linked to `ReportingPeriod` and versioned `EmissionFactor` records, computing `co2e_kg` deterministically on the server.
2. **Atomic CSV Bulk Import:** Validates every CSV row via Pandas (`facility`, `category`, `quantity`, `evidence_ref`) and rejects malformed/negative/non-finite batches atomically with row-level `400` diagnostics.
3. **Audit-Ready Exports:** Generates formula-injection-safe CSV downloads and HTML-escaped WeasyPrint PDF audit reports.

---

## Key Capabilities

| Capability | Implementation Status | Notes |
|---|---|---|
| Scope 1, 2 & 3 activity logging & deletion | Implemented & Verified | Blocked with `409` on locked reporting periods |
| Bulk CSV activity import (JSON paste & multipart file upload) | Implemented & Verified | Atomic transaction; validates finite positive quantities |
| Reporting period creation & locking (`open` / `locked`) | Implemented & Verified | Date-range validated (`end_date >= start_date`) |
| Versioned emission factors (`Scope 1/2/3`, unit, `kg_co2e_per_unit`) | Implemented & Verified | Unique `(category, unit, version)` constraint |
| Persistent reduction scenario simulator | Implemented & Verified | Validates `0–100%` reduction bounds; persists to DB |
| CSV & WeasyPrint PDF audit exports | Implemented & Verified | Authenticated (`IsAuthenticated`); formula & HTML-injection safe |
| Token authentication (`login`, `register`, `logout`, `me`) | Implemented & Verified | DRF `TokenAuthentication` + rate throttling |
| Celery / Redis async worker pipeline | Declared only (not wired) | `celery`/`redis` in `requirements.txt`; exports run synchronously |

---

## Application Screenshots

All screenshots below were captured from the live running application (Next.js 15 standalone + Django REST Framework) during automated Playwright E2E execution.

### Public Inventory Overview (`1280x800`)
![EcoTrack Public Dashboard](docs/assets/screenshots/public-dashboard.png)

### Authenticated Workflow — Activity Ledger & Reduction Scenario (`1280x800`)
![EcoTrack Authenticated Workflow](docs/assets/screenshots/authenticated-workflow.png)

### Responsive Tablet (`768x1024`) & Mobile (`375x812`)

| Tablet (`768x1024`) | Mobile (`375x812`) |
|---|---|
| ![EcoTrack Tablet](docs/assets/screenshots/tablet-dashboard.png) | ![EcoTrack Mobile](docs/assets/screenshots/mobile-dashboard.png) |

| Screenshot | Demonstrated State | Verification |
|---|---|---|
| `public-dashboard.png` | Initial seeded KPI summary (`35.338 tCO2e`) & activity ledger | `frontend/e2e/ecotrack.spec.mjs` |
| `authenticated-workflow.png` | Authenticated session with CSV import, search, and persisted reduction scenario | `frontend/e2e/ecotrack.spec.mjs` |
| `tablet-dashboard.png` | Tablet viewport with zero horizontal overflow | `frontend/e2e/ecotrack.spec.mjs` |
| `mobile-dashboard.png` | Mobile viewport with zero horizontal overflow | `frontend/e2e/ecotrack.spec.mjs` |

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router, standalone output), React 19, TypeScript 5.7, Playwright
- **Backend:** Python 3.14, Django 5.1+, Django REST Framework, Pandas 2.2+, WeasyPrint 63+
- **Database:** SQLite (default local) or PostgreSQL via `DATABASE_URL` (`psycopg[binary]`)

---

## System Architecture

```mermaid
flowchart LR
    UI["Next.js 15 Dashboard (:3104)"] -->|"/api/v1/* + Token Auth"| API["Django REST Framework (:8104)"]
    API -->|"Django ORM"| DB["SQLite / PostgreSQL"]
    API -->|"Pandas DataFrame"| CSV["Atomic CSV Importer & Safe Exporter"]
    API -->|"WeasyPrint"| PDF["PDF Audit Report Generator"]
```

---

## Major Workflows

1. **Authentication & Session Persistence:** Users register or sign in via `AuthBar`; DRF token is persisted and re-verified against `GET /api/v1/auth/me/` across page reloads.
2. **Activity Logging & CSV Import:** Authenticated users log single activities or upload `.csv` files (`ActivityPanel.tsx`), filter by scope/category/search query, and delete records in unlocked periods.
3. **Reduction Scenario Modeling:** Users configure target reductions by scope (`ScenarioPanel.tsx`), persist scenarios via `POST /api/v1/scenarios/simulate/`, and inspect projected `tCO2e` savings.
4. **CSV & PDF Audit Export:** Authenticated users export filtered CSVs or WeasyPrint PDF summaries (`GET /api/v1/inventory/export/csv/` and `/pdf/`).

---

## Core Modules

- `backend/emissions/models.py` — `ReportingPeriod`, `EmissionFactor`, `ActivityRecord`, `ReductionScenario` with DB `CheckConstraint`s (`migrations/0002_*`).
- `backend/emissions/services.py` — Inventory aggregation (`Sum`/`Count`), atomic Pandas CSV ingestion, and reduction scenario math.
- `backend/emissions/reporting.py` — Formula-neutralized CSV writer and `html.escape()`-protected WeasyPrint PDF generator.
- `backend/emissions/views.py`, `mutation_views.py`, `auth_views.py` — Read/export, mutation, and token auth endpoints.
- `frontend/src/components/` — `AuthBar.tsx`, `ActivityPanel.tsx`, `ScenarioPanel.tsx`, `ReferenceModals.tsx`.

---

## Database & Data Model

Four normalized Django ORM models (`backend/emissions/models.py`):

- `ReportingPeriod`: `name`, `start_date`, `end_date`, `is_locked` (`CheckConstraint`: `end_date >= start_date`).
- `EmissionFactor`: `scope` (`1|2|3`), `category`, `unit`, `kg_co2e_per_unit`, `version`, `source` (unique `(category, unit, version)`).
- `ActivityRecord`: FK to `ReportingPeriod` and `EmissionFactor`, `facility`, `quantity`, `co2e_kg`, `evidence_ref`, `created_at`.
- `ReductionScenario`: FK to `ReportingPeriod`, `name`, `scope1_reduction_pct`, `scope2_reduction_pct`, `scope3_reduction_pct`, `baseline_tco2e`, `projected_tco2e`.

---

## API & Integrations Overview

Base URL: `/api/v1/`. Full specification in [API.md](API.md).

- **Health & Auth:** `GET /health/`, `POST /auth/login/`, `POST /auth/register/`, `POST /auth/logout/`, `GET /auth/me/`
- **Inventory & Reference Data:** `GET /inventory/?period=&scope=&category=&q=`, `GET|POST /periods/`, `GET|POST /factors/`
- **Mutations & Imports:** `POST /activities/`, `DELETE /activities/<id>/`, `POST /activities/import/`, `POST /scenarios/simulate/`, `DELETE /scenarios/<id>/`
- **Exports:** `GET /inventory/export/csv/?period=`, `GET /inventory/export/pdf/?period=`

---

## Authentication & Security

- Default DRF `IsAuthenticated` permission class; read-only `/health/` and `/inventory/` explicitly marked `AllowAny`.
- Token revocation on `POST /auth/logout/`, Django password validators, and DRF anon/user rate throttling.
- Production `DJANGO_SECRET_KEY` startup guard when `DEBUG=false`.
- CSV formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` prefixing) and `html.escape()` in WeasyPrint PDF templates.

---

## Project Directory Structure

```text
ecotrack/
├── backend/
│   ├── config/              # Django settings, URLs, WSGI
│   ├── emissions/           # Models, serializers, services, reporting, views, tests
│   └── manage.py
├── frontend/
│   ├── e2e/                 # Playwright full-stack E2E suite
│   └── src/                 # Next.js 15 App Router pages, components, API client
├── scripts/
│   └── run_e2e.sh           # Isolated DB + Django + Next.js E2E orchestrator
├── docs/                    # Architecture, API, & 8 audit/quality reports
└── Makefile                 # Test & <=200-line lint automation
```

---

## Installation & Local Setup

```bash
cp .env.example .env

# Backend setup
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo

# Frontend setup
cd ../frontend
npm install
```

---

## Environment Configuration

Key variables in `.env.example`:

- `DJANGO_SECRET_KEY` (must be changed in production when `DEBUG=false`)
- `DEBUG` (`true` | `false`)
- `DATABASE_URL` (`sqlite:///./ecotrack.db` or `postgres://...`)
- `CORS_ALLOWED_ORIGINS` (`http://localhost:3104`)

---

## Running the Application

```bash
# Terminal 1: Django REST API
cd backend && .venv/bin/python manage.py runserver 8104

# Terminal 2: Next.js Frontend
cd frontend && npm run dev
```

Demo seeded credentials (created by `manage.py seed_demo`): check `backend/emissions/management/commands/seed_demo.py` or register a new account in the UI.

---

## Running Automated Tests

```bash
# 1. Source line-limit check (<=200 lines/file)
make lint-lines

# 2. Backend pytest suite
cd backend && .venv/bin/python -m pytest -v

# 3. Frontend typecheck & production build
cd frontend && npx tsc --noEmit && npm run build

# 4. Full-stack Playwright E2E (isolated SQLite DB + live Django + Next.js standalone)
bash scripts/run_e2e.sh
```

---

## Verification Results

Observed on branch `audit/remediation`:

- **Line-Length Gate (`make lint-lines`):** `OK: all source/config files <= 200 lines` (exit `0`).
- **Backend (`pytest`):** `6 passed in 36.13s` (covers RBAC, scenario bounds, period locking, CSV multipart import, formula-injection safety, and WeasyPrint PDF output).
- **Frontend (`tsc --noEmit` & `next build`):** `0` TypeScript errors; Next.js `15.5.31` production build succeeded (`109 kB` first-load JS on `/`).
- **Live Playwright E2E (`scripts/run_e2e.sh`):** `1 passed (32.7s)` against isolated SQLite DB + live Django `:8104` + Next.js standalone `:3104` (including real `.csv` upload, `.csv`/`.pdf` downloads, reload persistence, and zero horizontal overflow on `1280x800`, `768x1024`, `375x812`).

---

## Deployment Notes

`frontend/next.config.ts` is configured for `standalone` output (`node .next/standalone/server.js`). No `docker-compose.yml` is present in this repository; production deployment requires pairing a WSGI server (e.g., Gunicorn) + PostgreSQL + Next.js standalone server behind a reverse proxy.

---

## Known Limitations

- `celery` and `redis` are listed in `requirements.txt`, but asynchronous background tasks are not wired (CSV imports and PDF exports run synchronously in the request lifecycle).
- Auth tokens are stored in `localStorage` and all authenticated users share write permissions without separate read-only vs. admin roles.
- `/inventory/` returns activities without cursor pagination for very large datasets.

---

## Roadmap

- Wire Celery + Redis for asynchronous bulk imports and PDF generation.
- Add role granularity (`viewer` vs. `auditor` vs. `admin`) and an immutable `AuditLog` model.
- Add `docker-compose.yml` and cursor pagination on `/inventory/`.

---

## Documentation Index

- **Audit & Quality Reports:** [AUDIT_REPORT.md](docs/AUDIT_REPORT.md) · [FEATURE_VERIFICATION_MATRIX.md](docs/FEATURE_VERIFICATION_MATRIX.md) · [DEFECT_REGISTER.md](docs/DEFECT_REGISTER.md) · [E2E_TEST_REPORT.md](docs/E2E_TEST_REPORT.md) · [SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) · [CODE_QUALITY_REPORT.md](docs/CODE_QUALITY_REPORT.md) · [REMEDIATION_REPORT.md](docs/REMEDIATION_REPORT.md) · [FINAL_QUALITY_REPORT.md](docs/FINAL_QUALITY_REPORT.md)
- **Technical Guides:** [API.md](API.md) · [DATABASE.md](DATABASE.md) · [DEVELOPMENT.md](DEVELOPMENT.md) · [TESTING.md](TESTING.md) · [DEPLOYMENT.md](DEPLOYMENT.md) · [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md)

---

## Contributing

1. Branch from `dev`.
2. Enforce `<= 200` lines per source file (`make lint-lines`).
3. Verify `pytest`, `tsc --noEmit`, `next build`, and `scripts/run_e2e.sh` pass before merging.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
