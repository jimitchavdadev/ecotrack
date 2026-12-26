# EcoTrack — Testing

- Backend unit/integration suite: `make test-backend` (`cd backend && .venv/bin/pytest -v`)
- Line-count gate (`<=200` lines): `make lint-lines`
- Frontend typecheck & build: `cd frontend && npx tsc --noEmit && npm run build`
- Full-stack Playwright E2E: `./scripts/run_e2e.sh`
