# Ellectroma

Cash-on-delivery store for Morocco. The React storefront calls a Laravel API, and only Laravel talks to Supabase.

- `frontend`: React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS
- `backend`: Laravel 13 REST API under `/api/v1`
- `CLAUDE.md`: project rules

## Quick start with Docker

The only thing to install is [Docker Desktop](https://www.docker.com/products/docker-desktop/). From the project folder:

```bash
docker compose up
```

The first start takes several minutes: it downloads the images and packages, prepares the database and adds demo products. When the log shows `[backend] Ready` and nginx has started, open:

- Store: <http://localhost:8080>
- Admin: <http://localhost:8080/admin>, email `admin@ellectroma.test`, password `local-demo-admin`

This account exists only in the local database, and the store only opens on this computer. Docker never uses your Supabase database, whatever `backend/.env` contains.

- **Stop:** `Ctrl+C`, or `docker compose down`. Orders, photos and products are kept, and the next start does not add the demo data again.
- **Start again from zero:** `docker compose down --volumes` **deletes** the local orders, products and photos for good.
- **After changing a file in `docker`:** `docker compose up --build`.
- **Page titles for search engines, the sitemap and `robots.txt`** exist only in production, where Laravel sends the pages.

Checks inside Docker, while the store is running:

```bash
docker compose exec backend php artisan test
docker compose exec backend vendor/bin/phpunit -c phpunit.docker.xml   # also tests the PostgreSQL rules
docker compose exec backend vendor/bin/pint --test
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```

Sections 1 to 4 below are for working without Docker. That way uses your real Supabase database.

## What you need

- Node.js 22.12 or later
- Composer 2
- PHP 8.4 with `curl`, `fileinfo`, `gd`, `mbstring`, `openssl`, `pdo_pgsql`, `pdo_sqlite` and `zip`
- A Supabase project

On Windows, `winget install PHP.PHP.8.4` installs PHP 8.4. On a new installation, copy `php.ini-development` to `php.ini` in its folder and remove the `;` before `extension_dir = "ext"` and the extensions above.

### Using PHP 8.4 when your default is older

Run this in each PowerShell window you use for the backend. It only affects that window.

```powershell
$env:Path = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe;$env:Path"
php -v
```

## 1. Prepare Supabase

1. Create a project and save its database password.
2. In Storage, create a **public** bucket named `product-images`. Public means anyone can view the images; uploading still needs the secret keys.
3. In the Storage S3 settings, generate an access key and copy the endpoint and region.

## 2. Set up the backend

```powershell
cd backend
composer install
if (-not (Test-Path .env)) { Copy-Item .env.example .env; php artisan key:generate }
```

Fill in `backend/.env`:

- Open your project in Supabase, click **Connect** at the top and choose the **Session pooler** connection string. It looks like this:

  `postgres://postgres.PROJECT_REF:[YOUR-PASSWORD]@aws-REGION.pooler.supabase.com:5432/postgres`

  - `DB_USERNAME`: the part between `//` and the next `:`, such as `postgres.PROJECT_REF`
  - `DB_HOST`: the part between `@` and `:5432`
  - `DB_PORT`: `5432`. If you see `6543`, you are looking at the transaction pooler.
  - `DB_DATABASE`: `postgres`
- `DB_PASSWORD`: the password you chose when creating the project, between single quotes. Supabase does not show it again; you can reset it in the project's database settings.
- `DB_SSLMODE`: keep `require`, which refuses unencrypted connections.
- `SUPABASE_STORAGE_KEY`, `SUPABASE_STORAGE_SECRET`, `SUPABASE_STORAGE_REGION`, `SUPABASE_STORAGE_ENDPOINT`: from the Storage S3 settings.
- `SUPABASE_STORAGE_URL`: `https://PROJECT_REF.supabase.co/storage/v1/object/public/product-images`

Then test the connection, create the tables, add the starter data and start the API:

```powershell
php artisan db:prepare
php artisan migrate
php artisan db:seed
php artisan serve
```

`db:prepare` creates the private `laravel` schema. Do not add it to "Exposed schemas" in Supabase's API settings.

The starter prices, costs and delivery amounts are placeholders. Replace them before opening the store. Stock starts at 0 and warranty is empty until you enter real values. Running `db:seed` again does not change existing rows.

Create your admin account. It asks for a name, an email and a password of at least 12 characters:

```powershell
php artisan admin:create
```

Check <http://localhost:8000/api/v1/health>. It confirms the API is running, but does not check the database.

The API is described in `backend/docs/openapi.yaml`, which you can open in any OpenAPI viewer.

Images can be up to 5 MB, but PHP allows 2 MB by default. In `php.ini`, set `upload_max_filesize = 6M` and `post_max_size = 8M`.

## 3. Set up the frontend

In a second window:

```powershell
cd frontend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open <http://localhost:5173>. It goes to `/fr`; English is at `/en`. Old `/ar` links open the French page.

The built site always calls the API on its own address, so this file only matters during development.

Everything in `frontend/.env` is visible to visitors. Never put a password or Supabase key there.

### Start everything with one command

Once both parts are set up, run this from the project folder. It finds PHP 8.4 by itself, and `Ctrl+C` stops both.

```powershell
.\frontback
```

## 4. Manage the store

Create your account with `php artisan admin:create`, then open <http://localhost:5173/admin>. It is made for phones and also works on a computer.

- **Orders:** changing a status cannot be undone. Refused and returned orders put their products back in stock.
- **Delivery city:** it can change until the order ships, and updates the delivery fee and total.
- **CSV:** the download uses the filters on screen. It leaves out your costs, so you can give it to a courier.
- **Low stock:** a number on Products counts the visible products with 5 units left or fewer. Change the limit with `LOW_STOCK` in `backend/.env`; in production, then run `php artisan optimize`.
- **Reviews:** they can be published, or hidden as spam or abuse only. Nothing deletes them. **Add a review** records what a real customer told you by phone or WhatsApp: choose their delivered order, and the store shows that you passed it on.
- **Figures:** Laravel calculates them in `backend/app/Services/StatisticsService.php`. The `?` next to each figure explains its formula, for orders placed in the chosen period.
- **Sales reports:** `/admin/reports` compares a period with the one before it, shows the trend by day, week or month, and sales by product, category and city. The trend, products and cities can be downloaded as CSV. Three years at most.
- **Photos:** Laravel saves each one in two sizes for the store and one for link previews, without hidden data such as its location. They need the `SUPABASE_STORAGE_*` values in `backend/.env`.

### Telegram alert for each new order

1. In Telegram, open **@BotFather**, send `/newbot` and follow the questions. It gives you a token.
2. In `backend/.env`, set `TELEGRAM_BOT_TOKEN` to that token. It is a password: anyone who has it controls the bot.
3. Open your new bot in Telegram and send it any message.
4. In `backend`, run `php artisan telegram:test`. It shows your `TELEGRAM_CHAT_ID`: add it to `backend/.env`.
5. Run `php artisan telegram:test` again. A test message arrives.

Online, set the same two values in the settings there: on Render under **Environment**, on PHP hosting in `.env` followed by `php artisan optimize`, with Docker in `backend/.env.production` followed by `./deploy.sh`.

The message shows the order number, products, total, city and a link to the order in the admin. The customer's name, phone and address are not sent to Telegram. If Telegram does not work, the order is still saved and the error is in the Laravel log. Docker on your computer never sends alerts.

## 5. Fill in your business details

Visitors never see a missing fact: its line, or the whole section, is hidden. Before opening, search `frontend/src/content` for `TO FILL` and complete what is left. All the texts are in:

- `src/config/business.ts`: WhatsApp number, phone and email. Until the number is set, WhatsApp buttons open the contact page.
- `src/content/fr.ts` and `en.ts`: contact, delivery, returns, privacy and terms. Have the legal pages checked against Moroccan law.
- `src/i18n/fr.ts` and `en.ts`: the common questions on the home page.

Product descriptions, box contents, warranty, photos and stock come from the API, not from these files. Products without a photo show a drawing.

"Best sellers" appears on the home page only once real orders exist, and customer reviews only once you approve one.

After changing `backend/docs/openapi.yaml`, run `npm run api:types` in `frontend` to update the types.

## Checks

```powershell
# in backend (tests use a temporary local database, never Supabase)
php artisan test
vendor/bin/pint --test

# optional: also test the PostgreSQL rules, on a local server at 127.0.0.1:54329
# with a database "ellectroma_test" containing a schema "laravel"
vendor/bin/phpunit -c phpunit.pgsql.xml

# in frontend
npm run lint
npm run build
```

## Common problems

- **Docker: port 8080 is already in use:** stop the other program using it. The port is fixed because the API only accepts that address.
- **Docker: `STOPPED: Laravel would connect to another database`:** the database settings in `compose.yaml` were changed. Put them back.
- **Docker: changes appear slowly in the browser:** Windows folders are checked about once a second, and OneDrive slows this down.
- **Composer says your PHP version does not satisfy the requirement:** run the PHP 8.4 command above in that window.
- **The page says the server cannot be reached:** start the backend, and open the site at exactly `http://localhost:5173`. That address must match `FRONTEND_URL` in `backend/.env`.
- **Port 5173 is already in use:** stop the other program using it. The port is fixed because the API only accepts that address.
- **`could not translate host name` or a database timeout:** use the Session pooler host, not the direct connection, which needs IPv6.
- **`no schema has been selected to create in`:** run `php artisan db:prepare`.
- **Admin login fails with a CSRF or origin error:** use `localhost` in both addresses, not `127.0.0.1`. The browser only shares the cookie when the host name matches.
- **`bootstrap/cache directory must be present and writable`:** OneDrive marked the folders read-only. In `backend`, run `attrib -R bootstrap\cache; attrib -R storage /S /D; Get-ChildItem storage -Recurse -Directory | ForEach-Object { attrib -R $_.FullName }`.
- **Locked files or slow installs:** the project is in OneDrive. Pause syncing during installs, or move the project outside OneDrive.

## Put the store online

Laravel serves the store, the admin and the API from one address, such as `https://shop.example`. In the commands below, replace that address with yours.

There are three ways. **Free, to show and test the store**, follow "Put the store online for free with Render" at the end. **With a server (VPS) and Docker**, follow "Put the store online with Docker". **With ordinary PHP hosting**, continue here.

### 1. Choose the hosting

Ask the host's support to confirm all of these before paying:

- PHP 8.4 with `pdo_pgsql`, `gd` (with WebP), `curl`, `fileinfo`, `mbstring`, `openssl`, `dom` and `zip`
- Outgoing connections to an external PostgreSQL server on port 5432. Many cheap plans block this.
- SSH access or a terminal
- The domain's folder (document root) can be set to a `public` subfolder
- Free HTTPS certificates that renew automatically
- Servers in Western Europe: the database is in Ireland, and distance slows every order

In the PHP settings, use `upload_max_filesize = 6M`, `post_max_size = 8M` and `memory_limit = 256M`.

### 2. Build the package

In a window using PHP 8.4, with Composer installed, from the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\package.ps1
```

This creates `release\ellectroma.zip`, without passwords, tests or development tools. It takes a few minutes.

### 3. Connect the domain

1. Add the domain to the hosting. The host gives you either an IP address or nameservers.
2. Where you bought the domain, set an `A` record for `@` to that IP address and a `CNAME` for `www` to your domain, or enter the host's nameservers instead. It can take from minutes to a day.
3. Turn on the HTTPS certificate for both the domain and `www`, then the host's "Force HTTPS" option.

### 4. Upload and set up

1. Upload the zip to a new folder **outside** the public web folder, such as `ellectroma`, and extract it there.
2. Set the domain's document root to `ellectroma/public`. Never to `ellectroma` itself: that would expose your settings file.
3. In the terminal:

```bash
cd ~/ellectroma
php -v                      # must say 8.4
cp .env.production.example .env
php artisan key:generate --force
chmod 600 .env
nano .env                   # address, database and storage values
php artisan migrate --force
php artisan optimize
php artisan admin:create
php artisan store:check
```

`store:check` lists everything that is still unsafe or unfinished. Run `php artisan optimize` again after every change to `.env`. If you ran `admin:create` on your computer with the same database, the account already exists.

Then open the store on your phone, place an order, move it through the admin to "returned", and check the stock.

### 5. Database backups

Supabase's free plan makes no automatic backups and pauses a project after a week without activity. The Pro plan backs up daily and keeps 7 days. Use Pro for a store with real orders.

To make your own copy, start Docker Desktop and run this in PowerShell, with the host and user from `backend/.env`. It asks for the database password:

```powershell
docker run --rm -it -v "${PWD}:/backup" postgres:17 pg_dump -h DB_HOST -p 5432 -U DB_USERNAME -d postgres --schema=laravel --format=custom --no-owner --no-privileges -f "/backup/ellectroma-$(Get-Date -Format yyyy-MM-dd).dump"
```

The file contains customers' names, phones and addresses: keep it private and outside this project. To test a backup, restore it into a **new** Supabase project, never the live one:

```powershell
docker run --rm -it -v "${PWD}:/backup" postgres:17 pg_restore -h NEW_HOST -p 5432 -U NEW_USERNAME -d postgres --no-owner --no-privileges /backup/FILE.dump
```

Database backups do not contain the photos. Keep the originals.

### 6. Pixels and search engines

- Put the pixel numbers in `META_PIXEL_ID` and `TIKTOK_PIXEL_ID`, then run `php artisan optimize`. The consent question appears only when one is set, and nothing loads before the visitor accepts.
- Keep "automatic advanced matching" off in both dashboards: it would read the customer's details from the form.
- `Purchase` is sent when an order is placed, not when it is delivered, so ad reports show more sales than the admin does.
- Add the site in Google Search Console and submit `https://shop.example/sitemap.xml`.

### Updating the store later

Build a new package, extract it over the old files (your `.env` is not in it), then run `php artisan down`, `php artisan migrate --force`, `php artisan optimize` and `php artisan up`.

## Put the store online with Docker

You need a Linux server (VPS) in Western Europe with Docker, at least 2 GB of memory, and ports 80 and 443 open. Ordinary PHP hosting cannot run this.

1. Point the domain to the server: an `A` record for `@` and another for `www`, both with the server's IP address. Wait until they work, or the HTTPS certificate cannot be created.
2. Copy the project to the server and create the settings file:

```bash
cp backend/.env.production.example backend/.env.production
chmod 600 backend/.env.production
echo "base64:$(openssl rand -base64 32)"      # paste the result in APP_KEY
nano backend/.env.production                  # domain, email, database and storage values
```

3. Put it online. Use the same command for every update:

```bash
./deploy.sh
```

4. The first time, create your account:

```bash
docker compose --env-file backend/.env.production -f compose.prod.yaml exec app php artisan admin:create
```

`deploy.sh` builds the images, updates the database once, restarts, then checks the store. It stops at the first problem. If the build or the database update fails, the current version keeps running; if the new version does not start, it prints the command that brings back the previous one. That command does not undo database changes. The store is unavailable for a few seconds during a restart.

- Keep the single quotes around the database password, and keep `DB_PORT=5432`: that is Supabase's session pooler.
- Caddy creates and renews the HTTPS certificates by itself.
- `docker compose --env-file backend/.env.production -f compose.prod.yaml logs -f` shows the logs.
- Old images take space. `docker image prune -a` removes every image on the server that is not in use, including the previous versions.
- Backups, pixels and search engines work as described above. After changing a setting, run `./deploy.sh` again.

## Put the store online for free with Render

Good for showing and testing the store. The free plan stops the site after 15 minutes without visitors, and the next visitor waits about a minute. Render says not to use it for a real business.

1. Create an account on <https://render.com> with GitHub.
2. Choose **New**, then **Blueprint**, and select this repository. Render reads `render.yaml`.
3. Render asks for the database and storage values. Copy each one from `backend/.env`, without the quotes. Type them only in Render, never in a file of the project.
4. Press **Deploy Blueprint**. The first build takes several minutes. The address is shown at the top of the service's page.
5. Log in at `/admin` with the account that is already in Supabase, or create one from your computer with `php artisan admin:create`.

- It uses the same Supabase database as your computer: a change made in one shows in the other.
- Every push to `main` puts the new version online and updates the database.
- With your own domain: add it in Render under **Custom Domains**, then set `APP_URL` to `https://your-domain` under **Environment**.
