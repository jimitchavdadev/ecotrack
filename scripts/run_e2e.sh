#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TMP_DB="/tmp/ecotrack_e2e_$$.sqlite3"
BE_PID=""
FE_PID=""

cleanup() {
  if [[ -n "$BE_PID" ]]; then kill "$BE_PID" 2>/dev/null || true; fi
  if [[ -n "$FE_PID" ]]; then kill "$FE_PID" 2>/dev/null || true; fi
  rm -f "$TMP_DB"
}
trap cleanup EXIT

export DATABASE_URL="sqlite:///$TMP_DB"
cd "$ROOT_DIR/backend"
.venv/bin/python manage.py migrate --noinput
.venv/bin/python manage.py seed_demo
.venv/bin/python manage.py runserver 8104 --noreload > /tmp/ecotrack_e2e_be.log 2>&1 &
BE_PID=$!

cd "$ROOT_DIR/frontend"
if [[ -f ".next/standalone/server.js" ]]; then
  rm -rf .next/standalone/.next/static
  cp -r .next/static .next/standalone/.next/static
  PORT=3104 HOSTNAME=127.0.0.1 node .next/standalone/server.js > /tmp/ecotrack_e2e_fe.log 2>&1 &
else
  npm run start > /tmp/ecotrack_e2e_fe.log 2>&1 &
fi
FE_PID=$!

for _ in $(seq 1 30); do
  if curl -sf http://127.0.0.1:8104/api/v1/health/ >/dev/null && curl -sf http://127.0.0.1:3104/ >/dev/null; then
    break
  fi
  sleep 1
done

rm -rf "$ROOT_DIR/frontend/test-results"
NODE_PATH=/home/zoro/Roger/Projects/All-Stack/Environment/airsense/frontend/node_modules \
  PLAYWRIGHT_BROWSERS_PATH=/home/zoro/.cache/ms-playwright \
  /home/zoro/Roger/Projects/All-Stack/Environment/airsense/frontend/node_modules/.bin/playwright \
  test --config="$ROOT_DIR/frontend/playwright.config.mjs"
