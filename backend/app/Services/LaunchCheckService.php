<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Finds settings that are unsafe or unfinished before the store opens. */
class LaunchCheckService
{
    /** @return list<array{label: string, ok: bool, help: string}> */
    public function run(): array
    {
        $url = (string) config('app.url');
        $checks = [
            ['APP_ENV is production', app()->isProduction(), 'Set APP_ENV=production.'],
            ['APP_DEBUG is off', ! config('app.debug'), 'Set APP_DEBUG=false: error pages would show private settings.'],
            ['The address uses HTTPS', str_starts_with($url, 'https://'), 'Set APP_URL=https://your-domain.'],
            ['Store and API share one address', $url === config('app.frontend_url'), 'Give FRONTEND_URL the same value as APP_URL.'],
            ['Login cookie is HTTPS only', (bool) config('session.secure'), 'Remove SESSION_SECURE_COOKIE or set it to true.'],
            ['Login cookie is hidden from scripts', (bool) config('session.http_only'), 'Remove SESSION_HTTP_ONLY.'],
            ['Settings are cached', app()->configurationIsCached(), 'Run php artisan optimize.'],
            ['The React app is built', PageService::isBuilt(), 'Run npm run build in frontend, then upload backend/public/build.'],
            ['Images can be resized', function_exists('imagewebp'), 'Turn on the PHP extension gd with WebP.'],
            ['Photo storage is set up', $this->hasStorage(), 'Set IMAGE_DISK=supabase and fill in every SUPABASE_STORAGE_ value.'],
        ];

        return array_map(
            fn (array $check) => ['label' => $check[0], 'ok' => $check[1], 'help' => $check[2]],
            [...$checks, ...$this->database()],
        );
    }

    private function hasStorage(): bool
    {
        $disk = config('filesystems.disks.supabase');

        return config('filesystems.images') === 'supabase' && collect(['key', 'secret', 'region', 'bucket', 'url', 'endpoint'])->every(fn ($name) => (bool) $disk[$name]);
    }

    /** @return list<array{string, bool, string}> */
    private function database(): array
    {
        if (! rescue(fn () => Schema::hasTable('orders'), false, false)) {
            return [['The database is ready', false, 'Check the DB_ values, then run php artisan migrate --force.']];
        }

        $checks = [
            ['The database is ready', true, ''],
            ['An admin account exists', User::where('role', UserRole::Admin)->exists(), 'Run php artisan admin:create.'],
            ['Products are visible', Product::where('active', true)->exists() && Category::exists(), 'Add products in the admin.'],
            ['Every visible product has stock', Product::where('active', true)->where('stock', '<=', 0)->doesntExist(), 'Add stock or hide the product.'],
            ['Every visible product has a photo', Product::where('active', true)->doesntHave('images')->doesntExist(), 'Upload photos in the admin.'],
            ['Every visible product has a description', Product::where('active', true)->where(fn ($query) => $query->whereNull('description_ar')->orWhereNull('description_fr'))->doesntExist(), 'Write the Arabic and French descriptions in the admin.'],
            ['Every visible product has English text', Product::where('active', true)->where(fn ($query) => $query->whereNull('name_en')->orWhereNull('description_en'))->doesntExist(), 'Write the English name and description in the admin.'],
        ];

        if (DB::getDriverName() === 'pgsql') {
            $open = DB::scalar("select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') and n.nspname in ('public', ?) and not c.relrowsecurity", [DB::getConfig('search_path')]);
            $policies = DB::scalar("select count(*) from pg_policies where schemaname in ('public', ?)", [DB::getConfig('search_path')]);
            $checks[] = ['Supabase tables are closed to the public', $open === 0 && $policies === 0, 'A table has no row level security, or has a policy. Every table needs security on and no policy.'];
        }

        return $checks;
    }
}
