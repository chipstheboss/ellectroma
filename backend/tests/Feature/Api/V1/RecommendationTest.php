<?php

namespace Tests\Feature\Api\V1;

use App\Enums\OrderStatus;
use App\Models\Category;
use App\Models\Order;
use App\Models\Pack;
use App\Models\Product;
use App\Services\RecommendationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecommendationTest extends TestCase
{
    use RefreshDatabase;

    /** @param array<string, mixed> $values */
    private function product(string $slug, array $values = []): Product
    {
        return Product::factory()->create(['slug' => $slug, 'name_fr' => $slug, 'price' => 200, 'cost_price' => 54.32, 'stock' => 4321, ...$values]);
    }

    /** @param list<Product> $products */
    private function pack(string $slug, int $price, array $products): Pack
    {
        $pack = Pack::factory()->create(['slug' => $slug, 'price' => $price]);
        $pack->items()->createMany(array_map(fn ($product) => ['product_id' => $product->id, 'quantity' => 1], $products));

        return $pack;
    }

    /** @param list<Product> $products */
    private function orders(int $count, array $products, OrderStatus $status = OrderStatus::Delivered): void
    {
        Order::factory($count)->create(['status' => $status])->each(fn (Order $order) => $order->stockLines()
            ->createMany(array_map(fn ($product) => ['product_id' => $product->id, 'quantity' => 1], $products)));
    }

    /** @return array<string, mixed> */
    private function ask(string $query = ''): array
    {
        return $this->getJson("/api/v1/recommendations?{$query}", ['Accept-Language' => 'fr'])->assertOk()->json('data');
    }

    public function test_real_orders_come_first_then_pack_partners_then_other_categories(): void
    {
        $category = Category::factory()->create();
        $cart = $this->product('cart', ['category_id' => $category->id]);
        $this->product('same-category', ['category_id' => $category->id]);
        $this->product('other-category');
        $partner = $this->product('partner');
        $together = $this->product('together');
        $this->pack('pack', 300, [$cart, $partner]);
        $this->orders(RecommendationService::MIN_ORDERS, [$cart, $together]);

        $products = $this->ask('products[]=cart')['products'];

        $this->assertSame(['together', 'partner', 'other-category', 'same-category'], array_column(array_column($products, 'product'), 'slug'));
        $this->assertSame(['bought_together', 'same_pack', 'other', 'other'], array_column($products, 'reason'));
        $this->assertSame([null, 'cart', null, null], array_column($products, 'with'));
    }

    public function test_too_few_or_refused_orders_are_never_called_bought_together(): void
    {
        [$cart, $few, $refused] = [$this->product('cart'), $this->product('few'), $this->product('refused')];
        $this->orders(RecommendationService::MIN_ORDERS - 1, [$cart, $few]);
        $this->orders(RecommendationService::MIN_ORDERS, [$cart, $refused], OrderStatus::Refused);

        $this->assertSame(['other', 'other'], array_column($this->ask('products[]=cart')['products'], 'reason'));
    }

    public function test_only_what_can_be_added_is_suggested(): void
    {
        [$cart, $inside] = [$this->product('cart'), $this->product('inside')];
        $this->product('empty', ['stock' => 0]);
        $this->product('hidden', ['active' => false]);
        $this->product('good');
        $this->pack('pack', 300, [$cart, $inside]);

        $slugs = fn (string $query) => array_column(array_column($this->ask($query)['products'], 'product'), 'slug');

        $this->assertSame(['good'], $slugs('packs[]=pack'));
        $this->assertEqualsCanonicalizing(['good', 'inside'], $slugs('products[]=cart&products[]=unknown'));
        $this->assertCount(3, $slugs(''));
    }

    public function test_a_pack_is_offered_only_when_it_saves_money(): void
    {
        [$a, $b, $c] = [$this->product('a'), $this->product('b'), $this->product('c')];
        $this->pack('dear', 400, [$a, $b]);
        $this->assertNull($this->ask('products[]=a')['pack_offer']);

        $this->pack('cheap', 350, [$a, $b]);
        $this->pack('large', 400, [$a, $b, $c]);
        $offer = $this->ask('products[]=a&products[]=b')['pack_offer'];
        $this->assertSame(['cheap', '50.00'], [$offer['pack']['slug'], $offer['saving']]);

        $this->assertSame('large', $this->ask('products[]=a&packs[]=cheap')['pack_offer']['pack']['slug']);
        $this->assertNull($this->ask()['pack_offer']);

        $b->update(['stock' => 0]);
        $this->assertNull($this->ask('products[]=a')['pack_offer']);
    }

    public function test_it_is_public_safe_and_checks_its_input(): void
    {
        [$a, $b] = [$this->product('a'), $this->product('b')];
        $this->pack('pack', 300, [$a, $b]);

        $body = (string) $this->getJson('/api/v1/recommendations?products[]=a')->assertOk()->getContent();
        foreach (['cost', '54.32', '4321', 'units_sold', 'score'] as $private) {
            $this->assertStringNotContainsString($private, $body);
        }

        $this->getJson('/api/v1/recommendations?products=a')->assertUnprocessable();
        $this->getJson('/api/v1/recommendations?'.http_build_query(['products' => array_fill(0, 21, 'a')]))->assertUnprocessable();
    }
}
