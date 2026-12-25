<?php

namespace Tests\Feature;

use App\Models\AdSpend;
use App\Models\City;
use App\Models\Pack;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

/** One order from the shop window to the return, with stock and profit checked after every step. */
class LifecycleTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = ['Origin' => 'http://localhost:5173'];

    #[TestWith(['ar', 'منتج تجريبي'])]
    #[TestWith(['fr', 'Produit de test'])]
    #[TestWith(['en', 'Test product'])]
    public function test_browse_order_confirm_deliver_and_return(string $locale, string $name): void
    {
        $product = Product::factory()->create(['name_en' => 'Test product', 'price' => 200, 'cost_price' => 80, 'stock' => 10]);
        $pack = Pack::factory()->create(['price' => 350]);
        $pack->items()->create(['product_id' => $product->id, 'quantity' => 2]);
        $city = City::factory()->create(['delivery_fee' => 35, 'delivery_cost' => 25]);
        AdSpend::factory()->create(['date' => now('Africa/Casablanca')->format('Y-m-d'), 'amount' => 50]);
        $admin = User::factory()->admin()->create();
        $language = ['Accept-Language' => $locale];

        $this->getJson("/api/v1/products/{$product->slug}", $language)
            ->assertJsonPath('data.name', $name)->assertJsonPath('data.in_stock', true);

        // 1 product and 2 packs of 2: 5 pieces, 200 + 700 + 35 = 935 DH.
        $body = [
            'name' => 'Client Test', 'phone' => '0612345678', 'city_id' => $city->id, 'address' => '12 rue du Test',
            'items' => [['product_id' => $product->id, 'quantity' => 1], ['pack_id' => $pack->id, 'quantity' => 2]],
        ];
        $key = ['Idempotency-Key' => (string) Str::uuid(), ...$language];
        $this->postJson('/api/v1/orders', $body, $key)->assertCreated()
            ->assertJsonPath('data.total', '935.00')->assertJsonPath('data.items.0.name', $name);
        $this->postJson('/api/v1/orders', $body, $key)->assertOk();

        $this->actingAs($admin, 'web')->withHeaders([...self::ORIGIN, ...$language]);
        $id = $this->getJson('/api/v1/admin/orders')->assertJsonCount(1, 'data')->json('data.0.id');

        $today = now('Africa/Casablanca')->format('Y-m-d');
        $state = fn () => [
            $product->fresh()->stock,
            ...array_values($this->getJson("/api/v1/admin/statistics?from={$today}&to={$today}")->assertOk()->collect('data')
                ->only(['revenue', 'product_cost', 'delivery_cost', 'profit'])->all()),
        ];
        $move = fn (string $status) => $this->postJson("/api/v1/admin/orders/{$id}/status", ['status' => $status])->assertOk();

        $nothingYet = [5, '0.00', '0.00', '0.00', '-50.00'];
        $this->assertSame($nothingYet, $state());
        foreach (['confirmed', 'shipped', 'out_for_delivery'] as $status) {
            $move($status);
            $this->assertSame($nothingYet, $state(), $status);
        }

        // 5 pieces cost 400: 935 - 400 - 25 - 50 = 460.
        $move('delivered');
        $this->assertSame([5, '935.00', '400.00', '25.00', '460.00'], $state());

        // The pieces come back, the courier and the ads are still paid.
        $move('returned');
        $this->assertSame([10, '0.00', '0.00', '25.00', '-75.00'], $state());
    }
}
