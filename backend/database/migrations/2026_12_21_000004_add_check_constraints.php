<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const STATUSES = "('new', 'confirmed', 'refused', 'shipped', 'out_for_delivery', 'delivered', 'returned')";

    /** @return array<string, array<string, string>> */
    private function checks(): array
    {
        return [
            'users' => [
                'role_valid' => "role in ('user', 'admin')",
            ],
            'categories' => [
                'position_not_negative' => 'position >= 0',
            ],
            'products' => [
                'price_not_negative' => 'price >= 0',
                'old_price_above_price' => 'old_price > price',
                'cost_price_not_negative' => 'cost_price >= 0',
                'stock_not_negative' => 'stock >= 0',
                'warranty_not_negative' => 'warranty_months >= 0',
                'specs_is_list' => "jsonb_typeof(specs) = 'array'",
            ],
            'product_images' => [
                'position_not_negative' => 'position >= 0',
            ],
            'packs' => [
                'price_not_negative' => 'price >= 0',
                'old_price_above_price' => 'old_price > price',
            ],
            'pack_items' => [
                'quantity_positive' => 'quantity > 0',
            ],
            'cities' => [
                'delivery_fee_not_negative' => 'delivery_fee >= 0',
                'delivery_cost_not_negative' => 'delivery_cost >= 0',
            ],
            'orders' => [
                'subtotal_not_negative' => 'subtotal >= 0',
                'delivery_fee_not_negative' => 'delivery_fee >= 0',
                'delivery_cost_not_negative' => 'delivery_cost >= 0',
                'total_matches' => 'total = subtotal + delivery_fee',
                'status_valid' => 'status in '.self::STATUSES,
            ],
            'order_items' => [
                'product_or_pack' => 'num_nonnulls(product_id, pack_id) = 1',
                'unit_price_not_negative' => 'unit_price >= 0',
                'unit_cost_not_negative' => 'unit_cost >= 0',
                'quantity_positive' => 'quantity > 0',
            ],
            'order_status_history' => [
                'status_valid' => 'status in '.self::STATUSES,
            ],
            'reviews' => [
                'rating_range' => 'rating between 1 and 5',
            ],
            'ad_spend' => [
                'amount_not_negative' => 'amount >= 0',
            ],
        ];
    }

    public function up(): void
    {
        // The quick local tests use SQLite, which cannot add checks to a table.
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        foreach ($this->checks() as $table => $checks) {
            foreach ($checks as $name => $condition) {
                DB::statement("alter table {$table} add constraint {$table}_{$name} check ({$condition})");
            }
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        foreach ($this->checks() as $table => $checks) {
            foreach (array_keys($checks) as $name) {
                DB::statement("alter table {$table} drop constraint if exists {$table}_{$name}");
            }
        }
    }
};
