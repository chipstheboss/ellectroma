# Ellectroma

Cash-on-delivery online store for Morocco selling unbranded electronics: earbuds, headphones, smartwatches, power banks.

## Structure

- `/frontend`: React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS
- `/backend`: PHP, current stable Laravel, REST API under `/api/v1`
- Database: Supabase PostgreSQL. Images: Supabase Storage.

## Rules

- React never connects to Supabase directly. It only calls the Laravel API.
- Database password and Supabase secret keys stay in `backend/.env`. Never put them in React.
- Mobile first. The store is in French (default) and English; it has no Arabic, and old `/ar` links open the French page. Never mix languages on a page.
- Languages are listed in `backend/app/Support/Languages.php` and `frontend/src/i18n/index.ts`. The admin itself is in Arabic (RTL) and French, but product, pack, category and city names have no Arabic: the old `_ar` columns are kept in the database and nothing reads them.
- English product text is optional: read names and texts with `translated()` (`HasTranslations`). A missing English name shows the French one; other missing text is left out.
- Original design and text. No third-party trademarks.
- Never invent reviews, ratings, statistics, stock counts or timers.

## Conventions

- Laravel 13 needs PHP 8.3+; this project uses PHP 8.4 (see `README.md`).
- API routes go in `backend/routes/api_v1.php`; the `/api/v1` prefix is added automatically.
- Document every endpoint change in `backend/docs/openapi.yaml`; a test compares it with the routes.
- Public answers use `app/Http/Resources`, admin answers use `app/Http/Resources/Admin`. Never return an admin resource from a public endpoint.
- Create orders and change stock or order status only through `OrderService` and `CatalogService`, which lock the rows.
- Customers follow an order at `/track` with its number and phone, always both, sent by POST. A failure never says which one was wrong, and `TrackedOrderResource` never shows personal details or admin notes.
- API messages go in `backend/lang/fr`, `en` and `ar` (admin only, so no `ar/pages.php`); a test compares their keys.
- Laravel's tables live in the private `laravel` schema, not `public`, which Supabase exposes through its Data API.
- Product images use the `supabase` disk in `backend/config/filesystems.php`.
- Change the database only through Laravel migrations, never in the Supabase dashboard.
- Every new table must enable row level security with no policies, in the migration that creates it.
- Price and stock checks, and row level security, only exist on PostgreSQL. Backend tests use in-memory SQLite; `phpunit.pgsql.xml` runs them on a local PostgreSQL. Tests must never touch Supabase.
- Money is in MAD, stored as `decimal(10,2)`. Never send `cost_price`, `unit_cost` or `delivery_cost` to the storefront.
- Every `VITE_` variable is visible to visitors, so never store a secret in one.
- Text goes in `frontend/src/i18n/fr.ts` and `en.ts`. The build fails if their keys differ.
- Write `[TO FILL]` for missing business facts, never a guess. The store hides any line that contains it, and any empty product field with its title. Contact details are in `frontend/src/config/business.ts`, long texts in `frontend/src/content`.
- API types in `frontend/src/api/schema.d.ts` are generated: run `npm run api:types` after changing `openapi.yaml`.
- In `frontend/src/router.tsx`, never share a route object between two routes: React Router empties `lazy` after loading.
- The admin is in `frontend/src/admin`, loaded only at `/admin`. Never import it from the store. Its text is in `admin/ar.ts` and `admin/fr.ts`.
- All statistics come from `StatisticsService`; React only displays them. When a formula changes, update its explanation (`f...` keys) in both languages.
- The sales report (`/admin/reports`) is `StatisticsService::report`. It uses the same totals as the dashboard, so the two never disagree. Its CSV files contain costs; the orders CSV must not.
- Reviews can only be hidden with the reason `spam` or `abuse`, never for a low rating, and are never deleted. An admin can record what a customer said, only through `ReviewService::record`: it needs their delivered order and is shown as passed on by the store (`from_store`).
- In production Laravel serves the built app from `backend/public/build`. `PageService` writes the title, tags, product data and first API answers into the HTML. Its addresses, query keys and image `sizes` must match `frontend/src/router.tsx`, `queries.ts` and the pages.
- Public catalogue reads go through `StorefrontService`, which caches them. A new model shown in the store must be added to `clearStorefrontOnChange` in `AppServiceProvider`. Never use this cache for orders.
- Suggestions come from `RecommendationService`. Say "bought together" only from real orders (`MIN_ORDERS`), and show a pack saving only from current prices.
- The guide at `/choose` uses fixed rules in `RecommendationService::guide`, not AI. A product is only recommended for a use ticked in the admin (`ProductUse`); a new use needs its text in the store and the admin, and `openapi.yaml`.
- Images go through `ImageService`, which saves `x.webp`, `x-480.webp` and `x.jpg`; the database keeps `x.webp`.
- Pixels load only after consent, never in `/admin` or on review links, and never receive customer details. A new outside script also needs `SecurityHeaders`.
- New orders are announced by `TelegramService`, after the answer is sent. Never put customer details in the message, and never log its errors as they come: the address contains the token.
- Read settings with `config()`, never `env()` outside `backend/config`: production caches them.
- `php artisan store:check` lists what is unsafe or unfinished before launch. `scripts/package.ps1` builds the upload.
- Docker: `compose.yaml` is development, with its own local database; `compose.prod.yaml` and `deploy.sh` are production on a server. Render (free) uses `render.yaml` and the last stage of `docker/php/Dockerfile`, which must stay last; every push to `main` deploys there and migrates. Never put `${...}` or Supabase values in `compose.yaml`, and never add seeding to production.
- `DemoSeeder` runs at every local start and does nothing if data exists. It refuses any database other than Docker's `db`.
- `IMAGE_DISK` chooses where photos go: `public` (local folder) or `supabase`. Read it through `config('filesystems.images')`.
- In `backend/phpunit*.xml`, every `<env>` needs the same `<server>` line, or Docker's variables win over the test settings.
- Image versions are pinned. Shell scripts need LF line endings (`.gitattributes`).
- Store colors, radius, shadows, type sizes and spacing are theme values in `frontend/src/index.css`: use them, never hard-coded values. The admin keeps its own look in `frontend/src/admin/theme.css`; check it after changing a shared class.
- Dark mode (store only) gives the same color names other values in `frontend/src/index.css`: no `dark:` classes. There `navy` is light and `white` is dark, except inside `bg-mint`, `bg-image` and `bg-navy` blocks. A new way to color a block (such as `focus:bg-mint`) must join those lists. The choice is read in `public/theme.js` and `src/theme.ts`.
- Movement is in the "Motion" part of `frontend/src/index.css` and `components/Motion.tsx`. Endless or entering animations go inside `prefers-reduced-motion: no-preference`, and everything must be visible without them.
- Scrolling rows of cards use `ProductShelf`; grids use `ProductGrid`. Every card shows its photo on `bg-image`, square.
- Show availability with `Stock` (in stock or not), never the number of items left.
- Nothing floats over the page except the order bar on phones, the consent question, the guide button (`GuideButton`, never shown together with those two or while ordering), and the cart panel (`CartPanel`), which only opens when the visitor adds something or presses the cart. WhatsApp is in the header.
- Use Tailwind's logical utilities (`ms-`, `pe-`, `text-start`), not left/right ones, so the Arabic admin works.

## Checks

- With Docker: `docker compose up`, then the commands under "Quick start with Docker" in `README.md`
- In `backend`: `php artisan test` and `vendor/bin/pint --test`
- In `frontend`: `npm run lint` and `npm run build` (includes the type check)
