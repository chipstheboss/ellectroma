<?php

namespace Tests\Feature\Api\V1;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Services\ReviewService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class ReviewLinkTest extends TestCase
{
    use RefreshDatabase;

    private Order $order;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();
        $this->order = Order::factory()->create(['status' => OrderStatus::Delivered]);
        $this->product = Product::factory()->create();
        $this->order->stockLines()->create(['product_id' => $this->product->id, 'quantity' => 1]);
    }

    private function path(): string
    {
        $url = app(ReviewService::class)->createLink($this->order, 'fr');
        $this->assertStringStartsWith('http://localhost:5173/fr/review/', $url);

        return '/api/v1/review-links/'.basename($url);
    }

    /** @return array<string, mixed> */
    private function review(?int $productId = null): array
    {
        return ['customer_name' => 'Client', 'approved' => true, 'reviews' => [
            ['product_id' => $productId ?? $this->product->id, 'rating' => 5, 'comment' => 'Test'],
        ]];
    }

    public function test_a_link_works_once_and_the_review_waits_for_approval(): void
    {
        $path = $this->path();

        $this->getJson($path)->assertOk()->assertJsonPath('data.products.0.id', $this->product->id);
        $this->postJson("{$path}/reviews", $this->review())->assertCreated();
        $this->assertFalse(Review::sole()->approved);

        $this->postJson("{$path}/reviews", $this->review())->assertGone();
        $this->getJson($path)->assertGone();
        $this->assertDatabaseCount('reviews', 1);
    }

    public function test_only_products_from_the_order_can_be_reviewed(): void
    {
        $path = $this->path();

        $this->postJson("{$path}/reviews", $this->review(Product::factory()->create()->id))->assertUnprocessable();
        $this->assertDatabaseCount('reviews', 0);
        // A refused attempt does not use up the link.
        $this->postJson("{$path}/reviews", $this->review())->assertCreated();
    }

    public function test_a_product_the_store_already_recorded_is_left_out(): void
    {
        $path = $this->path();
        app(ReviewService::class)->record($this->order, ['product_id' => $this->product->id, 'customer_name' => 'Client', 'rating' => 4]);

        $this->getJson($path)->assertOk()->assertJsonCount(0, 'data.products');
        $this->postJson("{$path}/reviews", $this->review())->assertUnprocessable();
        $this->assertDatabaseCount('reviews', 1);
    }

    public function test_a_link_stops_working_if_the_order_is_no_longer_delivered(): void
    {
        $path = $this->path();
        $this->order->update(['status' => OrderStatus::Returned]);

        $this->postJson("{$path}/reviews", $this->review())->assertConflict();
        $this->assertDatabaseCount('reviews', 0);
    }

    public function test_undelivered_orders_get_no_link(): void
    {
        $this->order->update(['status' => OrderStatus::Shipped]);

        $this->expectException(HttpException::class);
        $this->path();
    }

    public function test_unknown_links_and_invalid_ratings_are_refused(): void
    {
        $this->postJson('/api/v1/review-links/unknown/reviews', $this->review())->assertNotFound();

        $data = $this->review();
        $data['reviews'][0]['rating'] = 6;
        $this->postJson($this->path().'/reviews', $data)->assertUnprocessable();
    }
}
