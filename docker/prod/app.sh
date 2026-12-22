#!/bin/sh
# Saves the settings for speed, then starts PHP. Migrations run in deploy.sh, once.
set -eu
[ "$1" != php-fpm ] || php artisan optimize
exec "$@"
