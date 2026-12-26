# EcoTrack — API Reference

Base URL: `/api/v1/`

- `GET /health/` — Service and database health check (`AllowAny`).
- `POST /auth/login/`, `POST /auth/register/`, `POST /auth/logout/`, `GET /auth/me/` — DRF Token authentication.
- `GET /inventory/?period=&scope=&category=&q=` — Overview KPIs, periods, filtered activities, factors, and saved scenarios (`AllowAny`).
- `GET, POST /periods/` — List or create `ReportingPeriod` (`POST` requires `IsAuthenticated`).
- `GET, POST /factors/` — List or create versioned `EmissionFactor` (`POST` requires `IsAuthenticated`).
- `POST /activities/`, `DELETE /activities/<id>/` — Log or delete `ActivityRecord` on open periods (`IsAuthenticated`).
- `POST /activities/import/` — Bulk CSV import via JSON `csv` string or multipart `file` (`IsAuthenticated`).
- `POST /scenarios/simulate/`, `DELETE /scenarios/<id>/` — Calculate/save or delete `ReductionScenario` (`IsAuthenticated`).
- `GET /inventory/export/csv/?period=`, `GET /inventory/export/pdf/?period=` — Formula-safe CSV & WeasyPrint PDF exports (`IsAuthenticated`).
