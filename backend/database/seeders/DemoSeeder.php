<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\City;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Starter catalogue with stock and an admin, for the local Docker database only.
 *
 * Runs at every "docker compose up" and does nothing once the database holds
 * anything. Creates no orders, reviews or ad spend.
 */
class DemoSeeder extends Seeder
{
    public const EMAIL = 'admin@ellectroma.test';

    /** Public on purpose: this account can only exist in a local database. */
    public const PASSWORD = 'local-demo-admin';

    public function run(): void
    {
        if (! $this->isLocal()) {
            throw new RuntimeException('Demo data stopped: this is not the local Docker database.');
        }

        foreach ([User::class, Order::class, Product::class, Category::class, City::class] as $model) {
            if ($model::exists()) {
                $this->command?->info('The database already has data. Nothing was added.');

                return;
            }
        }

        // All or nothing, so a failed start is tried again next time.
        DB::transaction(function () {
            $this->call(DatabaseSeeder::class);
            Product::query()->update(['stock' => 25]);

            $admin = new User(['name' => 'Admin', 'email' => self::EMAIL, 'password' => self::PASSWORD]);
            $admin->role = UserRole::Admin;
            $admin->save();
        });
    }

    private function isLocal(): bool
    {
        $connection = DB::connection()->getConfig();

        return app()->environment('local', 'testing') && match ($connection['driver']) {
            'pgsql' => $connection['host'] === 'db' && empty($connection['url']),
            'sqlite' => $connection['database'] === ':memory:',
            default => false,
        };
    }
}
