<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Starter catalogue. Safe to run again: existing rows are never changed.
 *
 * Creates no reviews, orders, ad spend or users. Prices, costs and delivery
 * amounts are placeholders. Stock is 0 until real quantities are entered.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([CitySeeder::class, CatalogSeeder::class]);
    }
}
