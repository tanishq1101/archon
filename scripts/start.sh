#!/usr/bin/env bash
# Run the Archon API (:8000) and the Vite dev server (:5173) together.
# Without credentials in backend/.env the API uses in-memory storage and the mock model.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -d backend/.venv ]; then
  # shellcheck disable=SC1091
  source backend/.venv/bin/activate
elif [ -d backend/venv ]; then
  # shellcheck disable=SC1091
  source backend/venv/bin/activate
fi

echo "Starting Archon API on http://127.0.0.1:8000"
python -m uvicorn backend.server:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!

if [ ! -d frontend/node_modules ]; then
  echo "Installing frontend dependencies"
  (cd frontend && npm install)
fi

echo "Starting Archon web on http://localhost:5173"
(cd frontend && npm run dev) &
FRONTEND_PID=$!

cleanup() {
  echo "Stopping Archon"
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

wait
