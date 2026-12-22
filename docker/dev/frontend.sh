#!/bin/sh
# Installs packages when needed, then starts Vite.
set -eu
cd /app/frontend

lock="$(sha256sum package-lock.json package.json | sha256sum | cut -d' ' -f1)"
if [ "$(cat node_modules/.lock-hash 2>/dev/null)" != "$lock" ]; then
  echo "[frontend] Installing packages"
  npm ci --no-audit --no-fund
  echo "$lock" > node_modules/.lock-hash
fi

exec npm run dev
