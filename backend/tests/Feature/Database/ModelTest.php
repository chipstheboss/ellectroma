<?php

namespace Tests\Feature\Database;

use App\Enums\OrderStatus;
use App\Models\AdSpend;
use App\Models\City;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\PackItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalogue_relations(): void
    {
        $specs = [['label_ar' => 'السعة', 'label_fr' => 'Capacité', 'value_ar' => 'كبيرة', 'value_fr' => 'Grande']];
        $product = Product::factory()->create(['specs' => $specs]);
        $image = ProductImage::factory()->for($product)->create();
        $packItem = PackItem::factory()->for($product)->create();

        $product = $product->fresh();
        $this->assertEquals($specs, $product->specs);
        $this->assertTrue($product->category->products->contains($product));
        $this->assertTrue($product->images->contains($image));
        $this->assertTrue($product->packItems->contains($packItem));
        $this->assertTrue($packItem->pack->items->contains($packItem));
    }

    public function test_order_relations(): void
    {
        $order = Order::factory()->create();
        $productItem = OrderItem::factory()->for($order)->create();
        $packItem = OrderItem::factory()->for($order)->forPack()->create();
        $admin = User::factory()->admin()->create();
        $history = OrderStatusHistory::factory()->for($order)->for($admin)->create();
        $review = Review::factory()->for($order)->for($productItem->product)->create();

        $order = $order->fresh();
        $this->assertSame(OrderStatus::New, $order->status);
        $this->assertCount(2, $order->items);
        $this->assertNotNull($packItem->pack);
        $this->assertTrue($order->city->orders->contains($order));
        $this->assertTrue($order->statusHistory->contains($history));
        $this->assertTrue($order->reviews->contains($review));
        $this->assertTrue($history->user->isAdmin());
        $this->assertNotNull(AdSpend::factory()->create()->fresh()->date);
    }

    public function test_private_amounts_are_left_out_of_json(): void
    {
        $this->assertArrayNotHasKey('cost_price', Product::factory()->create()->toArray());
        $this->assertArrayNotHasKey('delivery_cost', City::factory()->create()->toArray());
        $this->assertArrayNotHasKey('delivery_cost', Order::factory()->create()->toArray());
        $this->assertArrayNotHasKey('unit_cost', OrderItem::factory()->create()->toArray());
    }

    public function test_admin_role_cannot_be_mass_assigned(): void
    {
        $user = User::create(['name' => 'A', 'email' => 'a@example.com', 'password' => 'secret', 'role' => 'admin']);

        $this->assertFalse($user->fresh()->isAdmin());
    }

    public function test_the_same_idempotency_key_cannot_create_two_orders(): void
    {
        $order = Order::factory()->create();

        $this->expectException(QueryException::class);
        Order::factory()->create(['idempotency_key' => $order->idempotency_key]);
    }

    public function test_an_ordered_product_cannot_be_deleted(): void
    {
        $item = OrderItem::factory()->create();

        $this->expectException(QueryException::class);
        $item->product->delete();
    }
}
