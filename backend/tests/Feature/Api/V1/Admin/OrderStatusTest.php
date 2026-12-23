<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Models\City;
use App\Models\Order;
use App\Models\Pack;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use App\Services\OrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class OrderStatusTest extends TestCase
{
    use RefreshDatabase;

    private Product $product;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->admin()->create(), 'web');

        $this->product = Product::factory()->create(['stock' => 10]);
        $pack = Pack::factory()->create();
        $pack->items()->create(['product_id' => $this->product->id, 'quantity' => 2]);
        $this->order = app(OrderService::class)->place([
            'name' => 'Client', 'phone' => '+212612345678', 'city_id' => City::factory()->create()->id, 'address' => 'Adresse',
            'items' => [['product_id' => $this->product->id, 'quantity' => 1], ['pack_id' => $pack->id, 'quantity' => 1]],
        ], (string) Str::uuid());
        // Changing the pack later must not change what is given back.
        $pack->items()->update(['quantity' => 5]);
    }

    private function move(string $status, int $expected = 200): void
    {
        $this->postJson("/api/v1/admin/orders/{$this->order->id}/status", ['status' => $status])->assertStatus($expected);
    }

    public function test_stock_is_restored_only_once(): void
    {
        $this->assertSame(7, $this->product->fresh()->stock);

        $this->move('confirmed');
        $this->move('shipped');
        $this->assertSame(7, $this->product->fresh()->stock);
        $this->move('refused');
        $this->assertSame(10, $this->product->fresh()->stock);
        $this->move('refused', 422);
        $this->move('returned');
        $this->move('returned', 422);

        $this->assertSame(10, $this->product->fresh()->stock);
        $this->assertSame(
            ['new', 'confirmed', 'shipped', 'refused', 'returned'],
            $this->order->statusHistory()->get()->map(fn ($entry) => $entry->status->value)->all(),
        );
    }

    public function test_a_delivered_order_restores_stock_when_returned(): void
    {
        foreach (['confirmed', 'shipped', 'out_for_delivery', 'delivered'] as $status) {
            $this->move($status);
        }
        $this->assertSame(7, $this->product->fresh()->stock);
        $this->move('returned');
        $this->assertSame(10, $this->product->fresh()->stock);
    }

    public function test_deleting_an_order_before_shipping_restores_stock(): void
    {
        $this->move('confirmed');
        $this->deleteJson("/api/v1/admin/orders/{$this->order->id}")->assertNoContent();

        $this->assertModelMissing($this->order);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseCount('order_stock_lines', 0);
        $this->assertSame(10, $this->product->fresh()->stock);
    }

    public function test_deleting_a_shipped_order_leaves_stock_unchanged(): void
    {
        $this->move('confirmed');
        $this->move('shipped');
        $this->deleteJson("/api/v1/admin/orders/{$this->order->id}")->assertNoContent();
        $this->assertSame(7, $this->product->fresh()->stock);
    }

    public function test_deleting_a_refused_order_does_not_restore_stock_twice(): void
    {
        $this->move('refused');
        $this->deleteJson("/api/v1/admin/orders/{$this->order->id}")->assertNoContent();
        $this->assertSame(10, $this->product->fresh()->stock);
    }

    public function test_an_order_with_reviews_cannot_be_deleted(): void
    {
        foreach (['confirmed', 'shipped', 'delivered'] as $status) {
            $this->move($status);
        }
        Review::factory()->for($this->order)->create();

        $this->deleteJson("/api/v1/admin/orders/{$this->order->id}")->assertConflict();
        $this->assertModelExists($this->order);
        $this->assertDatabaseCount('reviews', 1);
    }

    public function test_impossible_changes_are_refused(): void
    {
        $this->move('delivered', 422);
        $this->move('unknown', 422);
        $this->move('refused');
        $this->move('confirmed', 422);

        $this->assertSame(OrderStatus::Refused, $this->order->fresh()->status);
    }
}
