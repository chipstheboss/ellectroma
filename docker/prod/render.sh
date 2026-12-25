#!/bin/sh
# Starts the store on Render: PHP and the web server in one container.
# The free plan has no other moment to update the database, so it happens here.
set -eu

# Render gives the address. Set APP_URL there only when you add your own domain.
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-}}"
export FRONTEND_URL="$APP_URL"
[ -n "$APP_URL" ] || { echo "STOPPED: APP_URL is empty." >&2; exit 1; }

# Render creates the key without the word Laravel expects in front.
case "${APP_KEY:-}" in
  '') echo "STOPPED: APP_KEY is empty." >&2; exit 1 ;;
  base64:*) ;;
  *) export APP_KEY="base64:$APP_KEY" ;;
esac

php artisan db:prepare
php artisan migrate --force
php artisan optimize

php-fpm &
php=$!
caddy run --config /etc/caddy/Caddyfile --adapter caddyfile &
web=$!
stop() { kill -TERM "$web" "$php" 2>/dev/null || true; wait "$web" "$php" 2>/dev/null || true; exit "$1"; }
trap 'stop 0' TERM INT QUIT

# If one of the two stops, the container stops and Render starts it again.
while kill -0 "$php" 2>/dev/null && kill -0 "$web" 2>/dev/null; do
  sleep 5 &
  wait $! || true
done
stop 1
