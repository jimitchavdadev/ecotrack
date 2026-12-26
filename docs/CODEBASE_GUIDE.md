# Codebase Guide — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Key Modules
- **Backend (`backend/`):**
  - `config/settings.py`, `config/urls.py`, `config/wsgi.py`
  - `emissions/models.py`, `emissions/migrations/0001_initial.py`, `0002_alter_activityrecord_options_and_more.py`
  - `emissions/serializers.py`, `emissions/services.py`, `emissions/reporting.py`
  - `emissions/auth_views.py`, `emissions/views.py`, `emissions/mutation_views.py`, `emissions/urls.py`
  - `emissions/management/commands/seed_demo.py`
  - `emissions/tests.py`, `emissions/test_security_and_exports.py`
- **Frontend (`frontend/`):**
  - `src/app/layout.tsx`, `src/app/globals.css`, `src/app/icon.svg`, `src/app/page.tsx`
  - `src/lib/types.ts`, `src/lib/api.ts`
  - `src/components/AuthBar.tsx`, `src/components/ActivityPanel.tsx`, `src/components/ScenarioPanel.tsx`, `src/components/ReferenceModals.tsx`
  - `playwright.config.mjs`, `e2e/ecotrack.spec.mjs`
- **Automation (`scripts/`):**
  - `scripts/run_e2e.sh`
