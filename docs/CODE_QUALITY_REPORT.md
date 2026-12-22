# Code Quality Report — EcoTrack

## 1. Line-Count & Modularity Audit (`make lint-lines`)
All `.py`, `.ts`, `.tsx`, `.json`, `.yml`, and `.yaml` source/config files (excluding `node_modules`, `.venv`, `.next`, `.git`, `package-lock.json`) obey the strict `<= 200` line limit.

To preserve clarity while expanding functionality, the codebase was cleanly decomposed into focused single-responsibility modules:
- **Backend:**
  - `emissions/models.py` (104 lines): Domain models + DB `CheckConstraint`s
  - `emissions/serializers.py` (106 lines): Input validation & finite number guards
  - `emissions/services.py` (128 lines): DB aggregation, period resolution, atomic CSV import
  - `emissions/reporting.py` (94 lines): Formula-safe CSV & WeasyPrint PDF rendering
  - `emissions/auth_views.py` (57 lines): Login, registration, logout, `/me`
  - `emissions/views.py` (124 lines): Health, filtered inventory, periods, factors, exports
  - `emissions/mutation_views.py` (115 lines): Activity CRUD, CSV import, scenario simulation/deletion
- **Frontend:**
  - `src/lib/types.ts` (64 lines) & `src/lib/api.ts` (120 lines)
  - `src/components/AuthBar.tsx` (106 lines)
  - `src/components/ScenarioPanel.tsx` (115 lines)
  - `src/components/ActivityPanel.tsx` (149 lines)
  - `src/components/ReferenceModals.tsx` (114 lines)
  - `src/app/page.tsx` (154 lines)

## 2. Type Safety & Static Checks
- `npx tsc --noEmit`: passes with zero TypeScript errors (`strict: true`, no `any` in remediated frontend modules).
- `python manage.py check` & `makemigrations --check --dry-run`: zero issues, zero pending migrations.
