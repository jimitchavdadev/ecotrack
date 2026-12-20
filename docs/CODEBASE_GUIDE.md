# Codebase Guide — EcoTrack: Organisational Carbon Accounting (EN04)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **38**

```text
.dockerignore
.env.example
.gitignore
API.md
CHANGELOG.md
DATABASE.md
DECISIONS.md
DEPLOYMENT.md
DEVELOPMENT.md
Makefile
PROJECT_STATUS.md
README.md
ROADMAP.md
SYSTEM_DESIGN.md
TESTING.md
backend/db.sqlite3
backend/manage.py
backend/pytest.ini
backend/requirements.txt
backend/config/__init__.py
backend/config/settings.py
backend/config/urls.py
backend/config/wsgi.py
backend/emissions/__init__.py
backend/emissions/models.py
backend/emissions/services.py
backend/emissions/tests.py
backend/emissions/urls.py
backend/emissions/views.py
backend/emissions/migrations/0001_initial.py
backend/emissions/migrations/__init__.py
frontend/next-env.d.ts
frontend/next.config.ts
frontend/package-lock.json
frontend/package.json
frontend/tsconfig.json
frontend/src/app/layout.tsx
frontend/src/app/page.tsx
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/app/page.tsx`
- **Test suites:**
- None detected in static file scan.

## 3. Dependency Management
- **Backend packages:** Django, celery, django-cors-headers, djangorestframework, pandas, psycopg[binary], pytest, pytest-django, redis, weasyprint
- **Frontend packages:** @types/node, @types/react, @types/react-dom, next, react, react-dom, typescript
