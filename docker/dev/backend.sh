#!/bin/sh
# Prepares the local backend, then starts PHP. Safe to run any number of times.
set -eu
cd /app

say() { echo "[backend] $*"; }
stop() { echo "[backend] STOPPED: $*" >&2; exit 1; }

# This script migrates and seeds, so it accepts the local database only.
[ "${DB_HOST:-}" = db ] || stop "the database is not the local one."
[ -z "${DB_URL:-}" ] || stop "DB_URL must stay empty."

if [ ! -f .env ]; then
  say "Creating backend/.env from .env.example"
  cp .env.example .env
  chown "$(stat -c %u:%g .env.example)" .env
fi
if ! grep -q '^APP_KEY=.' .env; then
  say "Creating APP_KEY"
  key="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
  if grep -q '^APP_KEY=' .env; then
    # Rewrites the content in place: "sed -i" fails on some shared folders.
    updated="$(sed "s|^APP_KEY=.*|APP_KEY=${key}|" .env)"
    printf '%s\n' "$updated" > .env
  else
    printf '\nAPP_KEY=%s\n' "$key" >> .env
  fi
fi

mkdir -p storage/app/private storage/app/public storage/logs storage/framework/bootstrap \
  storage/framework/cache/data storage/framework/sessions storage/framework/views

lock="$(sha256sum composer.lock composer.json | sha256sum | cut -d' ' -f1)"
if [ ! -f vendor/autoload.php ] || [ "$(cat vendor/.lock-hash 2>/dev/null)" != "$lock" ]; then
  say "Installing PHP packages (a few minutes the first time)"
  composer install --no-interaction --no-progress
  echo "$lock" > vendor/.lock-hash
fi
chown -R www-data:www-data storage

artisan() { su-exec www-data php artisan "$@"; }

# What Laravel really uses, after every file and variable was read.
host="$(artisan tinker --execute 'echo config("database.default")."@".DB::getConfig("host");' | tail -n 1)"
[ "$host" = "pgsql@db" ] || stop "Laravel would connect to another database."

say "Waiting for the database"
tries=0
until artisan db:prepare; do
  tries=$((tries + 1))
  [ "$tries" -lt 30 ] || stop "the database did not answer."
  sleep 2
done
artisan migrate --force
artisan db:seed --class=DemoSeeder --force

say "Ready"
exec php-fpm
