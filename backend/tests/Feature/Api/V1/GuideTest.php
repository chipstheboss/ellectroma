<?php

namespace Tests\Feature\Api\V1;

use App\Enums\OrderStatus;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GuideTest extends TestCase
{
    use RefreshDatabase;

    private Category $earbuds;

    protected function setUp(): void
    {
        parent::setUp();
        $this->earbuds = Category::factory()->create(['slug' => 'earbuds', 'position' => 1]);
    }

    /** @param array<string, mixed> $values */
    private function product(string $slug, int $price, array $values = []): Product
    {
        return Product::factory()->create(['category_id' => $this->earbuds->id, 'slug' => $slug, 'price' => $price, 'cost_price' => 54.32, 'stock' => 4321, ...$values]);
    }

    private function sell(Product $product, int $count, OrderStatus $status = OrderStatus::Delivered): void
    {
        Order::factory($count)->create(['status' => $status])
            ->each(fn (Order $order) => $order->stockLines()->create(['product_id' => $product->id, 'quantity' => 1]));
    }

    /** @return array<string, mixed> */
    private function ask(string $query = ''): array
    {
        return $this->getJson("/api/v1/guide?{$query}")->assertOk()->json('data');
    }

    /**
     * @param  array<string, mixed>  $guide
     * @return array<string, list<string>>
     */
    private function reasons(array $guide): array
    {
        return array_combine(array_column(array_column($guide['products'], 'product'), 'slug'), array_column($guide['products'], 'reasons'));
    }

    public function test_every_product_fits_all_the_answers(): void
    {
        $watches = Category::factory()->create(['slug' => 'smartwatches', 'position' => 2]);
        $this->product('fits', 200, ['uses' => ['sport', 'calls']]);
        $this->product('too-dear', 201, ['uses' => ['sport']]);
        $this->product('other-use', 150, ['uses' => ['music']]);
        $this->product('no-use', 150);
        $this->product('sold-out', 150, ['uses' => ['sport'], 'stock' => 0]);
        $this->product('hidden', 150, ['uses' => ['sport'], 'active' => false]);
        $this->product('watch', 150, ['uses' => ['sport'], 'category_id' => $watches->id]);

        $guide = $this->ask('category=earbuds&use=sport&budget=200');

        $this->assertSame(['fits' => ['use', 'budget']], $this->reasons($guide));
        $this->assertSame(1, $guide['total']);
        $this->assertStringNotContainsString('54.32', json_encode($guide));
        $this->assertStringNotContainsString('4321', json_encode($guide));
    }

    public function test_real_sales_come_first_then_the_lowest_price(): void
    {
        $sold = $this->product('sold', 400);
        $this->sell($sold, 3);
        $returned = $this->product('returned', 390);
        $this->sell($returned, 9, OrderStatus::Returned);
        $this->product('cheap', 100);
        $this->product('middle', 200);

        $guide = $this->ask();

        $this->assertSame(['sold' => ['best_selling'], 'cheap' => ['cheapest'], 'middle' => []], $this->reasons($guide));
        $this->assertSame(4, $guide['total']);
    }

    public function test_nothing_is_called_best_or_cheapest_without_a_comparison(): void
    {
        $this->sell($this->product('few-sales', 100), 2);
        $this->product('same-price', 100);
        $this->assertSame(['few-sales' => [], 'same-price' => []], $this->reasons($this->ask()));

        $this->assertSame([], $this->ask('category=unknown')['products']);
    }

    public function test_it_only_offers_answers_that_lead_to_a_product(): void
    {
        Category::factory()->create(['slug' => 'empty']);
        $this->product('a', 199, ['uses' => ['travel', 'sport']]);
        $this->product('b', 249, ['uses' => ['sport']]);
        $this->product('c', 299);
        $this->product('d', 90, ['uses' => ['music'], 'stock' => 0]);

        $guide = $this->ask();
        $this->assertSame(['earbuds'], array_column($guide['categories'], 'slug'));
        $this->assertSame(['sport', 'travel'], $guide['uses']);
        $this->assertSame([200, 250], $guide['budgets']);

        $this->assertSame([200], $this->ask('use=sport')['budgets']);
        $this->assertSame([], $this->ask('use=travel')['budgets']);

        foreach ([400, 500, 600] as $price) {
            $this->product("p{$price}", $price);
        }
        $this->assertSame([200, 300, 500], $this->ask()['budgets']);
    }

    public function test_wrong_answers_are_refused(): void
    {
        $this->getJson('/api/v1/guide?use=flying&budget=abc')->assertUnprocessable()->assertJsonValidationErrors(['use', 'budget']);
    }
}
