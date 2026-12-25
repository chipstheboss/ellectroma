#!/usr/bin/env bash
# Puts the current code online: build, migrate once, restart, check. Stops at the first failure.
set -euo pipefail
cd "$(dirname "$0")"

file=backend/.env.production
step() { printf '\n== %s\n' "$*"; }
fail() { printf '\nDEPLOY STOPPED: %s\n' "$*" >&2; exit 1; }
value() { sed -n "s/^$1=//p" "$file" | tail -n 1 | tr -d "\r'\""; }

step "Checking the settings"
[ -f "$file" ] || fail "create $file from backend/.env.production.example first."
for name in SITE_DOMAIN ACME_EMAIL APP_KEY DB_HOST DB_USERNAME DB_PASSWORD; do
  [ -n "$(value "$name")" ] || fail "$name is empty in $file."
done
[ "$(value DB_PORT)" = 5432 ] || fail "DB_PORT must be 5432, Supabase's session pooler."

# Two deploys at once could migrate twice.
exec 9>.deploy.lock
if command -v flock >/dev/null; then flock -n 9 || fail "another deploy is running."; fi

IMAGE_TAG="$(git rev-parse --short HEAD 2>/dev/null || echo build)-$(date +%Y%m%d%H%M%S)"
export IMAGE_TAG
compose() { docker compose --env-file "$file" -f compose.prod.yaml ${COMPOSE_EXTRA:+-f "$COMPOSE_EXTRA"} "$@"; }
previous="$(compose ps app --format '{{.Image}}' 2>/dev/null | sed 's/.*://' || true)"

step "Building $IMAGE_TAG"
compose build || fail "the build failed. The store was not changed."

step "Updating the database"
compose run --rm --no-deps -T app sh -c 'php artisan db:prepare && php artisan migrate --force' \
  || fail "the migration failed. The store still runs the previous version."

step "Restarting"
compose up -d --wait --wait-timeout 180 || {
  compose logs --tail 40
  fail "the new version is not healthy.${previous:+ Go back with: IMAGE_TAG=$previous docker compose --env-file $file -f compose.prod.yaml up -d}"
}

step "Checking the store"
# From inside the containers, so this works before the domain is connected.
for path in /up /api/v1/health /fr /sitemap.xml; do
  compose exec -T web wget -q -O /dev/null --header "Host: $(value SITE_DOMAIN)" "http://127.0.0.1:8081$path" \
    || fail "$path does not answer correctly."
  echo "OK $path"
done
compose exec -T app php artisan store:check || echo "The store runs, but finish the points marked FIX above."

printf '\nDEPLOYED %s: https://%s\n' "$IMAGE_TAG" "$(value SITE_DOMAIN)"
