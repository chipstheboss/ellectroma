<?php

namespace Tests\Feature\Database;

use App\Models\AdSpend;
use App\Models\City;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Pack;
use App\Models\PackItem;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Rules only PostgreSQL can enforce. Run with: vendor/bin/phpunit -c phpunit.pgsql.xml */
class PostgresTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Needs PostgreSQL.');
        }
    }

    /** @return array<string, array{class-string, array<string, mixed>, string}> */
    public static function invalidRows(): array
    {
        return [
            'product price' => [Product::class, ['price' => -1], 'products_price_not_negative'],
            'product cost' => [Product::class, ['cost_price' => -1], 'products_cost_price_not_negative'],
            'product stock' => [Product::class, ['stock' => -1], 'products_stock_not_negative'],
            'product old price' => [Product::class, ['price' => 100, 'old_price' => 90], 'products_old_price_above_price'],
            'product warranty' => [Product::class, ['warranty_months' => -1], 'products_warranty_not_negative'],
            'product specs' => [Product::class, ['specs' => ['a' => 'b']], 'products_specs_is_list'],
            'pack price' => [Pack::class, ['price' => -1], 'packs_price_not_negative'],
            'pack quantity' => [PackItem::class, ['quantity' => 0], 'pack_items_quantity_positive'],
            'city fee' => [City::class, ['delivery_fee' => -1], 'cities_delivery_fee_not_negative'],
            'city cost' => [City::class, ['delivery_cost' => -1], 'cities_delivery_cost_not_negative'],
            'order total' => [Order::class, ['total' => 1], 'orders_total_matches'],
            'order subtotal' => [Order::class, ['subtotal' => -1, 'total' => 29], 'orders_subtotal_not_negative'],
            'item price' => [OrderItem::class, ['unit_price' => -1], 'order_items_unit_price_not_negative'],
            'item cost' => [OrderItem::class, ['unit_cost' => -1], 'order_items_unit_cost_not_negative'],
            'item quantity' => [OrderItem::class, ['quantity' => 0], 'order_items_quantity_positive'],
            'item without product or pack' => [OrderItem::class, ['product_id' => null], 'order_items_product_or_pack'],
            'review rating' => [Review::class, ['rating' => 6], 'reviews_rating_range'],
            'hidden for a bad rating' => [Review::class, ['hidden_reason' => 'bad rating'], 'reviews_hidden_reason_valid'],
            'hidden but approved' => [Review::class, ['hidden_reason' => 'spam', 'approved' => true], 'reviews_hidden_reason_valid'],
            'ad spend' => [AdSpend::class, ['amount' => -1], 'ad_spend_amount_not_negative'],
        ];
    }

    /** @param array<string, mixed> $values */
    #[DataProvider('invalidRows')]
    public function test_invalid_values_are_rejected(string $model, array $values, string $constraint): void
    {
        $this->expectException(QueryException::class);
        $this->expectExceptionMessage($constraint);

        $model::factory()->create($values);
    }

    public function test_unknown_order_status_and_role_are_rejected(): void
    {
        $order = Order::factory()->create();
        $user = User::factory()->create();

        foreach ([['orders', 'status', $order->id], ['users', 'role', $user->id]] as [$table, $column, $id]) {
            try {
                DB::transaction(fn () => DB::table($table)->where('id', $id)->update([$column => 'unknown']));
                $this->fail("{$table}.{$column} accepted an unknown value.");
            } catch (QueryException $e) {
                $this->assertStringContainsString("{$table}_{$column}_valid", $e->getMessage());
            }
        }
    }

    public function test_every_table_has_row_level_security_and_no_policies(): void
    {
        $tables = DB::select('select tablename, rowsecurity from pg_tables where schemaname = current_schema()');

        $this->assertNotEmpty($tables);
        foreach ($tables as $table) {
            $this->assertTrue($table->rowsecurity, "Row level security is off on {$table->tablename}.");
        }
        $this->assertSame(0, DB::table('pg_policies')->whereRaw('schemaname = current_schema()')->count());
    }

    public function test_another_role_sees_and_changes_nothing_even_with_full_grants(): void
    {
        Product::factory()->create();

        // Rolled back with the test's transaction.
        DB::statement('create role api_visitor');
        DB::statement('grant usage on schema laravel to api_visitor');
        DB::statement('grant all on all tables in schema laravel to api_visitor');
        DB::statement('set local role api_visitor');

        $this->assertSame(0, DB::table('products')->count());
        $this->assertSame(0, DB::table('products')->update(['price' => 0]));

        DB::statement('reset role');
        $this->assertSame(1, DB::table('products')->count());
    }
}
