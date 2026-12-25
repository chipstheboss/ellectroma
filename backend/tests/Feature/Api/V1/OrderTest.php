<?php

namespace Tests\Feature\Api\V1;

use App\Models\City;
use App\Models\Order;
use App\Models\Pack;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    private Product $product;

    private City $city;

    protected function setUp(): void
    {
        parent::setUp();
        $this->product = Product::factory()->create(['price' => 199.90, 'cost_price' => 80, 'stock' => 5]);
        $this->city = City::factory()->create(['delivery_fee' => 30, 'delivery_cost' => 22]);
    }

    /** @param array<string, mixed> $changes */
    private function order(array $changes = [], ?string $key = null): TestResponse
    {
        return $this->postJson('/api/v1/orders', [
            'name' => 'Client de test',
            'phone' => '0612345678',
            'city_id' => $this->city->id,
            'address' => '12 rue de test',
            'items' => [['product_id' => $this->product->id, 'quantity' => 2]],
            ...$changes,
        ], ['Idempotency-Key' => $key ?? (string) Str::uuid()]);
    }

    private function pack(int $perPack = 2): Pack
    {
        $pack = Pack::factory()->create(['price' => 300]);
        $pack->items()->create(['product_id' => $this->product->id, 'quantity' => $perPack]);

        return $pack;
    }

    public function test_it_creates_an_order_with_server_prices_and_reduces_stock(): void
    {
        $this->order()->assertCreated()
            ->assertJsonPath('data.subtotal', '399.80')
            ->assertJsonPath('data.delivery_fee', '30.00')
            ->assertJsonPath('data.total', '429.80')
            ->assertJsonPath('data.status', 'new');

        $this->assertSame(3, $this->product->fresh()->stock);
        $order = Order::sole();
        $this->assertSame('22.00', $order->delivery_cost);
        $this->assertSame('80.00', $order->items->sole()->unit_cost);
        $this->assertSame('new', $order->statusHistory->sole()->status->value);
    }

    public function test_prices_sent_by_the_visitor_are_ignored(): void
    {
        $this->order([
            'subtotal' => 1, 'total' => 1, 'delivery_fee' => 0, 'delivery_cost' => 0, 'status' => 'delivered',
            'items' => [[
                'product_id' => $this->product->id, 'quantity' => 1,
                'price' => 0.01, 'unit_price' => 0.01, 'unit_cost' => 0, 'name' => 'Gratuit',
            ]],
        ])->assertCreated()->assertJsonPath('data.total', '229.90')->assertJsonPath('data.status', 'new');

        $item = Order::sole()->items->sole();
        $this->assertSame('199.90', $item->unit_price);
        $this->assertSame('Produit de test', $item->name);
    }

    public function test_the_response_hides_costs_and_personal_details(): void
    {
        $body = $this->order()->assertCreated()->getContent();

        foreach (['cost', 'phone', 'address', '612345678'] as $private) {
            $this->assertStringNotContainsString($private, $body);
        }
    }

    public function test_packs_reduce_the_stock_of_their_products(): void
    {
        $pack = $this->pack();

        $this->order(['items' => [
            ['pack_id' => $pack->id, 'quantity' => 2],
            ['product_id' => $this->product->id, 'quantity' => 1],
        ]])->assertCreated()->assertJsonPath('data.subtotal', '799.90');

        $this->assertSame(0, $this->product->fresh()->stock);
        $this->assertSame('160.00', Order::sole()->items->firstWhere('pack_id', $pack->id)->unit_cost);
        $this->assertSame(5, Order::sole()->stockLines->sole()->quantity);
    }

    public function test_pack_and_product_together_cannot_exceed_stock(): void
    {
        $this->order(['items' => [
            ['pack_id' => $this->pack()->id, 'quantity' => 2],
            ['product_id' => $this->product->id, 'quantity' => 2],
        ]])->assertUnprocessable()->assertJsonValidationErrors('items');

        $this->assertSame(5, $this->product->fresh()->stock);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_repeated_lines_are_added_together_before_checking_stock(): void
    {
        $line = ['product_id' => $this->product->id, 'quantity' => 3];

        $this->order(['items' => [$line, $line]])->assertUnprocessable();
        $this->assertSame(5, $this->product->fresh()->stock);
    }

    public function test_hidden_products_packs_and_cities_cannot_be_ordered(): void
    {
        $hidden = Product::factory()->create(['active' => false]);
        $hiddenPack = $this->pack();
        $hiddenPack->update(['active' => false]);

        $this->order(['items' => [['product_id' => $hidden->id, 'quantity' => 1]]])->assertUnprocessable();
        $this->order(['items' => [['pack_id' => $hiddenPack->id, 'quantity' => 1]]])->assertUnprocessable();
        $this->order(['items' => [['pack_id' => Pack::factory()->create()->id, 'quantity' => 1]]])->assertUnprocessable();
        $this->order(['items' => [['product_id' => 999999, 'quantity' => 1]]])->assertUnprocessable();
        $this->order(['city_id' => City::factory()->create(['active' => false])->id])->assertJsonValidationErrors('city_id');
        $this->assertDatabaseCount('orders', 0);
    }

    /** @return array<string, array{mixed}> */
    public static function invalidItems(): array
    {
        return [
            'empty' => [[]],
            'zero' => [[['product_id' => 1, 'quantity' => 0]]],
            'negative' => [[['product_id' => 1, 'quantity' => -3]]],
            'fraction' => [[['product_id' => 1, 'quantity' => 1.5]]],
            'too many' => [[['product_id' => 1, 'quantity' => 11]]],
            'product and pack' => [[['product_id' => 1, 'pack_id' => 1, 'quantity' => 1]]],
            'neither' => [[['quantity' => 1]]],
            'not a list' => ['x'],
        ];
    }

    #[DataProvider('invalidItems')]
    public function test_invalid_items_are_refused(mixed $items): void
    {
        $this->order(['items' => $items])->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_submitting_twice_creates_one_order(): void
    {
        $key = (string) Str::uuid();

        $first = $this->order(key: $key)->assertCreated();
        $second = $this->order(key: $key)->assertOk();

        $this->assertSame($first->json('data.number'), $second->json('data.number'));
        $this->assertDatabaseCount('orders', 1);
        $this->assertSame(3, $this->product->fresh()->stock);
    }

    public function test_repeating_an_order_that_took_the_last_items_still_succeeds(): void
    {
        $key = (string) Str::uuid();
        $items = ['items' => [['product_id' => $this->product->id, 'quantity' => 5]]];

        $this->order($items, $key)->assertCreated();
        $this->order($items, $key)->assertOk();
    }

    public function test_a_key_cannot_be_reused_for_another_order(): void
    {
        $key = (string) Str::uuid();
        $this->order(key: $key)->assertCreated();

        $this->order(['address' => 'Une autre adresse'], $key)->assertConflict();
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_the_idempotency_key_is_required(): void
    {
        $this->order(key: '')->assertJsonValidationErrors('idempotency_key');
        $this->order(key: 'short')->assertJsonValidationErrors('idempotency_key');
    }

    /** @return array<string, array{string}> */
    public static function validPhones(): array
    {
        return [
            '05' => ['0512345678'], '06' => ['0612345678'], '07' => ['0712345678'],
            '+212' => ['+212612345678'], 'spaces' => ['06 12 34 56 78'], 'dashes' => ['+212 6-12-34-56-78'],
        ];
    }

    #[DataProvider('validPhones')]
    public function test_moroccan_phones_are_saved_as_212(string $phone): void
    {
        $this->order(['phone' => $phone])->assertCreated();
        $this->assertMatchesRegularExpression('/^\+212[567]12345678$/', Order::sole()->phone);
    }

    /** @return array<string, array{mixed}> */
    public static function invalidPhones(): array
    {
        return [
            'empty' => [''], 'letters' => ['06abcdefgh'], 'short' => ['061234567'], 'long' => ['06123456789'],
            '08' => ['0812345678'], 'france' => ['+33612345678'], 'no prefix' => ['612345678'],
            '+2120' => ['+2120612345678'], 'extra text' => ["0612345678\nx"], 'list' => [['0612345678']], 'number' => [612345678],
        ];
    }

    #[DataProvider('invalidPhones')]
    public function test_other_phones_are_refused(mixed $phone): void
    {
        $this->order(['phone' => $phone])->assertUnprocessable()->assertJsonValidationErrors('phone');
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_the_honeypot_refuses_bots(): void
    {
        $this->order(['company_website' => 'https://spam.example'])->assertUnprocessable();
        $this->order(['company_website' => ''])->assertCreated();
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_orders_are_rate_limited(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->order(['phone' => 'x'.$i])->assertUnprocessable();
        }
        $this->order()->assertTooManyRequests()->assertHeader('Retry-After');
    }

    public function test_errors_use_the_requested_language(): void
    {
        $this->order(['phone' => ''])->assertJsonPath('errors.phone.0', 'Le champ téléphone est obligatoire.');
        $this->withHeader('Accept-Language', 'fr');
        $this->order(['phone' => ''])->assertJsonPath('errors.phone.0', 'Le champ téléphone est obligatoire.');
    }
}
