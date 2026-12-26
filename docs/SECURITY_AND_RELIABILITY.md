# Security and Reliability — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Authentication, Authorization & Hardening
- DRF `DEFAULT_PERMISSION_CLASSES` defaults to `IsAuthenticated`; read-only `health`, `inventory`, `GET periods`, `GET factors`, and `login`/`register` explicitly opt into `AllowAny`.
- All write endpoints and CSV/PDF export endpoints require `Token <key>` authentication (`401 Unauthorized` when missing).
- When `DEBUG=false`, `config/settings.py` raises `ImproperlyConfigured` if `DJANGO_SECRET_KEY` is unset or left at the dev default, disables wildcard `ALLOWED_HOSTS`/`CORS_ALLOW_ALL_ORIGINS`, and enables `SECURE_CONTENT_TYPE_NOSNIFF`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, and `X_FRAME_OPTIONS="DENY"`.
- DRF throttling is enabled (`anon: 300/min`, `user: 600/min`).

## 2. Input Validation & Injection Defenses
- Parameterized Django ORM queries prevent SQL injection.
- `emissions/reporting.py` neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV exports and escapes all user-supplied text with `html.escape()` before rendering WeasyPrint HTML-to-PDF reports.
- `emissions/services.py` enforces 2 MB / 5,000-row CSV limits, finite positive quantities, and atomic rollback on row validation failures.

## 3. Environment Variables Referenced
- `DJANGO_SECRET_KEY`, `DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `DATABASE_URL`, `CELERY_BROKER_URL`, `ECOTRACK_DEMO_USER`, `ECOTRACK_DEMO_PASSWORD`.

## 4. Known Limitations
- Auth tokens are stored in browser `localStorage` (acceptable for local/demo SPA, but production deployments should consider HttpOnly cookies or short-lived JWTs).
- `docker-compose.yml` is not included in this repository; PostgreSQL and Redis/Celery workers are external operational dependencies when configured.
