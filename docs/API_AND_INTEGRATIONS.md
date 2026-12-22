# API and Integrations — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP Django REST Framework API (`TokenAuthentication`) plus CSV (`text/csv`) and WeasyPrint PDF (`application/pdf`) export endpoints.

## 2. Verified Endpoints (`/api/v1/`)
- `GET /api/v1/health/` (`AllowAny`) — Verifies `SELECT 1` DB connectivity (`200` or `503`).
- `POST /api/v1/auth/login/` (`AllowAny`) — Issues DRF auth token for valid credentials.
- `POST /api/v1/auth/register/` (`AllowAny`) — Creates user (enforcing Django password validators) and issues token.
- `POST /api/v1/auth/logout/` (`IsAuthenticated`) — Revokes user's auth token.
- `GET /api/v1/auth/me/` (`IsAuthenticated`) — Returns authenticated user identity.
- `GET /api/v1/inventory/?period=&scope=&category=&q=` (`AllowAny`) — Returns scoped KPI summary, periods, filtered activities (up to 100), emission factors, and scenarios.
- `GET, POST /api/v1/periods/` (`GET` public, `POST` `IsAuthenticated`) — Lists or creates `ReportingPeriod`.
- `GET, POST /api/v1/factors/` (`GET` public, `POST` `IsAuthenticated`) — Lists or creates versioned `EmissionFactor`.
- `POST /api/v1/activities/` & `DELETE /api/v1/activities/<id>/` (`IsAuthenticated`) — Creates or deletes `ActivityRecord` (returns `409 Conflict` if period is not `open`).
- `POST /api/v1/activities/import/` (`IsAuthenticated`) — Atomic Pandas CSV import accepting JSON `csv` or multipart `file` (max 2 MB / 5,000 rows).
- `POST /api/v1/scenarios/simulate/` & `DELETE /api/v1/scenarios/<id>/` (`IsAuthenticated`) — Computes and persists `ReductionScenario` or deletes it.
- `GET /api/v1/inventory/export/csv/?period=` & `GET /api/v1/inventory/export/pdf/?period=` (`IsAuthenticated`) — Exports formula-sanitized CSV and WeasyPrint PDF audit report.

## 3. Validation & Error Responses
- Serializers and CSV validators enforce required fields, finite positive numbers, `0..100` scenario percentages, and date ordering (`400 Bad Request`).
- Missing periods, factors, or records return `404 Not Found`; locked periods return `409 Conflict`.
