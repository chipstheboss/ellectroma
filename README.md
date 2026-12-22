# Ellectroma

Cash-on-delivery store for Morocco. The React storefront calls a Laravel API, and only Laravel talks to Supabase.

- `frontend`: React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS
- `backend`: Laravel 13 REST API under `/api/v1`
- `CLAUDE.md`: project rules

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

Open <http://localhost:5173>. It goes to `/ar`; French is at `/fr`.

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
- **Reviews:** they can be published, or hidden as spam or abuse only. Nothing deletes them.
- **Figures:** Laravel calculates them in `backend/app/Services/StatisticsService.php`. The `?` next to each figure explains its formula, for orders placed in the chosen period.
- **Photos:** Laravel saves each one in two sizes for the store and one for link previews, without hidden data such as its location. They need the `SUPABASE_STORAGE_*` values in `backend/.env`.

## 5. Fill in your business details

The store shows a highlighted `[TO FILL]` wherever a fact is missing. Before opening, search `frontend/src` for `TO FILL` and complete:

- `src/config/business.ts`: WhatsApp number, phone and email. Until the number is set, WhatsApp buttons open the contact page.
- `src/content/ar.ts` and `fr.ts`: contact, delivery, returns, privacy and terms. Have the legal pages checked against Moroccan law.
- `src/i18n/ar.ts` and `fr.ts`: the common questions on the home page.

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
