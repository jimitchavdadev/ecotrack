# System Architecture — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Architectural Style
EcoTrack: Organisational Carbon Accounting follows a decoupled client-server architecture with a dedicated API backend, persistent datastore(s), and an interactive frontend client.

## 2. High-Level Architecture Diagram
```mermaid
flowchart LR
    User["User / Operator"] --> UI["Frontend Client (@types/node, @types/react, @types/react-dom)"]
    UI -->|HTTP / JSON| API["Backend Service (Django, celery, django-cors-headers)"]
    API --> DB["Data Store (PostgreSQL / DB)"]
```

## 3. Component Responsibilities
- **Frontend:** Located in `frontend/src/app/page.tsx`, handles user workflows, forms, and live API state rendering.
- **Backend API:** Exposes REST/HTTP endpoints (7 detected) and executes domain logic.
- **Database & Infrastructure:** Provisioned via `docker-compose.yml` (local services).

## 4. Error Handling & Recovery
- Input validation errors return HTTP `400` / `422` JSON responses.
- Database schema initialization is idempotent on startup or migration execution.
