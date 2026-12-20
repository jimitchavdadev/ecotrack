# API and Integrations — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP REST API serving the frontend application and automated test clients.

## 2. Detected Endpoints
- `HTTP /admin/`
- `HTTP /api/v1/`
- `HTTP /health/`
- `HTTP /auth/login/`
- `HTTP /inventory/`
- `HTTP /activities/import/`
- `HTTP /scenarios/simulate/`

## 3. Validation & Error Responses
- Malformed JSON or missing required parameters return `400 Bad Request` or `422 Unprocessable Entity`.
- Missing resources return `404 Not Found`.
