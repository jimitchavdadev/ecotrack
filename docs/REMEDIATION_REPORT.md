# Remediation Report — EcoTrack

## 1. Summary of Changes Implemented on `audit/remediation`
1. **Configuration & Hardening (`backend/config/settings.py`):**
   - Added `DATABASE_URL` parser supporting `sqlite:///` and `postgres://`/`postgresql://`.
   - Replaced wildcard `ALLOWED_HOSTS`/`CORS_ALLOW_ALL_ORIGINS` with env-configurable allowlists.
   - Enforced `ImproperlyConfigured` when `DEBUG=false` with insecure default `SECRET_KEY`, added `AUTH_PASSWORD_VALIDATORS`, DRF `IsAuthenticated` default permission, and API rate throttling.
2. **Domain Constraints & Migrations (`backend/emissions/models.py`, `migrations/0002_*`):**
   - Added 6 DB `CheckConstraint`s (`period_end_after_start`, `factor_valid_scope`, `factor_positive_rate`, `activity_positive_quantity`, `scenario_pct_bounds`, `scenario_non_negative_tonnes`).
3. **API & Business Logic (`serializers.py`, `services.py`, `reporting.py`, `auth_views.py`, `views.py`, `mutation_views.py`):**
   - Implemented `/auth/register/`, `/auth/logout/`, `/auth/me/`, `/periods/`, `/factors/`, `/activities/`, `/activities/<id>/`, `/scenarios/<id>/`, `/inventory/export/csv/`, and `/inventory/export/pdf/`.
   - Added `Period.status == "open"` write lock (`409 Conflict`), server-side inventory filtering (`period`, `scope`, `category`, `q`), DB-level `Sum`/`Count` aggregation, atomic CSV validation with 2 MB / 5,000-row bounds, formula-safe CSV export, and WeasyPrint PDF generation.
   - Added `manage.py seed_demo` command for reproducible local/E2E setup.
4. **Frontend Remediations (`frontend/src/`):**
   - Replaced the single read-only page with modular TypeScript components (`AuthBar`, `ActivityPanel`, `ScenarioPanel`, `ReferenceModals`), real API integration, reload persistence, CSV upload/download, PDF export download, responsive CSS (`globals.css`), accessibility features (skip link, focus-visible, ARIA roles/labels), and `icon.svg`.
5. **Testing & Documentation (`tests.py`, `test_security_and_exports.py`, `e2e/ecotrack.spec.mjs`, `scripts/run_e2e.sh`, `docs/*`):**
   - Expanded backend tests from 1 to 6, built live-server Playwright E2E coverage, and reconciled all project documentation with empirical behavior.
