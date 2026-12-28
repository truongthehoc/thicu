#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "[deploy] Pulling latest code from origin/main..."
git pull origin main

echo "[deploy] Installing dependencies & building frontend..."
npm --prefix backend install --omit=dev
npm --prefix frontend install --include=dev
npm --prefix frontend run build

echo "[deploy] Done! Restart the Node project 'thicu' in aaPanel if needed."
