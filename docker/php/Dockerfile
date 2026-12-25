# One file for every PHP image. Development uses "dev", production "app" and "web".

FROM php:8.4.29-fpm-alpine3.25 AS base
RUN apk add --no-cache fcgi freetype libjpeg-turbo libpng libpq libwebp libzip su-exec \
 && apk add --no-cache --virtual .build $PHPIZE_DEPS freetype-dev libjpeg-turbo-dev libpng-dev libpq-dev libwebp-dev libzip-dev \
 && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
 && docker-php-ext-install -j"$(nproc)" gd pdo_pgsql zip \
 && apk del .build
COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-ellectroma.ini
COPY docker/php/fpm.conf /usr/local/etc/php-fpm.d/zz-ellectroma.conf
COPY --chmod=755 docker/php/healthcheck.sh /usr/local/bin/php-healthcheck
WORKDIR /app

FROM composer:2.11.4 AS composer

FROM base AS dev
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
ENV COMPOSER_ALLOW_SUPERUSER=1 COMPOSER_HOME=/tmp/composer
COPY --chmod=755 docker/dev/backend.sh /usr/local/bin/start-backend
CMD ["start-backend"]

# ---- Production ----

FROM node:26.15.1-alpine3.25 AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend ./
RUN npm run build

FROM base AS vendor
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
ENV COMPOSER_ALLOW_SUPERUSER=1
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --no-scripts --no-autoloader
COPY backend ./
RUN mkdir -p bootstrap/cache storage/app/private storage/app/public storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs \
 && composer dump-autoload --no-dev --optimize --no-interaction

FROM base AS app
COPY docker/prod/opcache.ini /usr/local/etc/php/conf.d/zzz-production.ini
COPY --chmod=755 docker/prod/app.sh /usr/local/bin/start-app
COPY --from=vendor --chown=www-data:www-data /app /app
COPY --from=frontend /build/backend/public/build /app/public/build
USER www-data
ENTRYPOINT ["start-app"]
CMD ["php-fpm"]

FROM caddy:2.11.9-alpine AS web
COPY docker/prod/Caddyfile /etc/caddy/Caddyfile
COPY --from=app /app/public /app/public

# Render (render.yaml) cannot choose a target: it builds the last one, so keep this at the end.
FROM caddy:2.11.9-alpine AS caddy
# A copy without the special permission for ports 80 and 443, which some hosts refuse to run.
RUN cp /usr/bin/caddy /tmp/caddy

FROM app AS render
COPY --from=caddy /tmp/caddy /usr/local/bin/caddy
COPY docker/prod/Caddyfile.render /etc/caddy/Caddyfile
COPY docker/prod/fpm.render.conf /usr/local/etc/php-fpm.d/zzz-render.conf
COPY --chmod=755 docker/prod/render.sh /usr/local/bin/start-render
ENV XDG_DATA_HOME=/tmp XDG_CONFIG_HOME=/tmp
# The PHP image asks for another signal, which would skip the clean stop.
STOPSIGNAL SIGTERM
ENTRYPOINT ["start-render"]
CMD []
