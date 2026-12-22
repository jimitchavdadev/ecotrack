# EcoTrack — Deployment

Run Django with Gunicorn/Uvicorn + PostgreSQL (`DATABASE_URL=postgres://...`, `DEBUG=false`, strong `DJANGO_SECRET_KEY`, explicit `DJANGO_ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`) and Next.js standalone (`cp -r .next/static .next/standalone/.next/static && node .next/standalone/server.js`). Note: `celery` and `redis` are listed in `requirements.txt` for future async expansion; all ingestion and PDF generation currently execute synchronously.
