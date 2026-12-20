# Security and Reliability — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Input Validation & Data Protection
- Server-side validation enforces required fields and numeric/domain bounds on write endpoints.
- Parameterized SQL / ORM queries prevent SQL injection.
- Environment configuration is separated into `.env` (gitignored) and `.env.example`.

## 2. Environment Variables Referenced
- `DJANGO_SECRET_KEY`
- `DEBUG`
- `DATABASE_URL`
- `CELERY_BROKER_URL`
- `CORS_ALLOWED_ORIGINS`

## 3. Reliability & Known Limitations
- Local development uses containerized databases via `docker-compose.yml` and `docker-compose.host.yml`.
- Production hardening (TLS termination, secret vault integration, external SSO) is `PLANNED` unless explicitly configured in the project's auth module.
