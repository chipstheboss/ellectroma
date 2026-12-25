<?php

namespace Tests\Feature\Api\V1;

use App\Models\Category;
use App\Models\City;
use App\Models\Order;
use App\Models\Pack;
use App\Models\PackItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Support\Languages;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('supabase');
    }

    public function test_public_responses_never_contain_costs_or_stock_counts(): void
    {
        $product = Product::factory()->create(['cost_price' => 54.32, 'stock' => 4321]);
        ProductImage::factory()->for($product)->create();
        PackItem::factory()->for($product)->for(Pack::factory()->create(['slug' => 'p']))->create();
        City::factory()->create(['delivery_cost' => 54.32]);
        Review::factory()->for($product)->create(['approved' => true]);

        foreach (['categories', 'products', "products/{$product->slug}", 'packs', 'packs/p', 'cities', 'reviews'] as $path) {
            $body = $this->getJson("/api/v1/{$path}")->assertOk()->getContent();
            $this->assertNotSame('{"data":[]}', $body);
            foreach (['cost', '54.32', '4321'] as $private) {
                $this->assertStringNotContainsString($private, $body, $path);
            }
        }
    }

    public function test_responses_contain_one_language(): void
    {
        $product = Product::factory()->create(['name_en' => 'Test product', 'description_fr' => 'Texte']);

        $this->getJson("/api/v1/products/{$product->slug}")
            ->assertJsonPath('data.name', 'Produit de test')->assertJsonPath('data.description', 'Texte');
        $this->getJson("/api/v1/products/{$product->slug}", ['Accept-Language' => 'en'])
            ->assertJsonPath('data.name', 'Test product')->assertJsonPath('data.description', null);
        // The store has no Arabic: French is the default.
        $this->getJson("/api/v1/products/{$product->slug}", ['Accept-Language' => 'ar'])
            ->assertHeader('Content-Language', 'fr')->assertJsonPath('data.name', 'Produit de test');
    }

    public function test_products_can_be_filtered_searched_sorted_and_paged(): void
    {
        $category = Category::factory()->create(['slug' => 'earbuds']);
        Product::factory()->for($category)->create(['slug' => 'a', 'name_fr' => 'Casque pliable', 'price' => 100, 'cost_price' => 1, 'stock' => 0]);
        Product::factory()->for($category)->create(['slug' => 'b', 'name_fr' => 'Montre ronde', 'price' => 300, 'cost_price' => 1]);
        Product::factory()->create(['slug' => 'c', 'price' => 200, 'cost_price' => 1]);
        Product::factory()->create(['slug' => 'hidden', 'active' => false]);

        $slugs = fn (string $query) => $this->getJson("/api/v1/products?{$query}")->assertOk()->json('data.*.slug');

        $this->assertSame(['a', 'c', 'b'], $slugs('sort=price_asc'));
        $this->assertSame(['b', 'c', 'a'], $slugs('sort=price_desc'));
        $this->assertSame(['a', 'b'], $slugs('category=earbuds&sort=price_asc'));
        $this->assertSame(['a'], $slugs('q=casque'));
        $this->assertSame(['b'], $slugs('q='.urlencode('ronde')));
        $this->assertSame([], $slugs('q=%25'));
        $this->assertSame(['c'], $slugs('min_price=150&max_price=250'));
        $this->assertSame(['c', 'b'], $slugs('in_stock=1&sort=price_asc'));
        $this->assertSame(['b'], $slugs('sort=price_asc&per_page=2&page=2'));
        $this->getJson('/api/v1/products?per_page=1000')->assertUnprocessable();
        $this->getJson('/api/v1/products?sort=cost_price')->assertUnprocessable();
    }

    public function test_hidden_items_are_not_found(): void
    {
        Product::factory()->create(['slug' => 'x', 'active' => false]);
        Pack::factory()->create(['slug' => 'x', 'active' => false]);

        $this->getJson('/api/v1/products/x')->assertNotFound();
        $this->getJson('/api/v1/packs/x')->assertNotFound();
    }

    public function test_only_approved_reviews_are_shown_and_counted(): void
    {
        $product = Product::factory()->create();
        $this->getJson("/api/v1/products/{$product->slug}")
            ->assertJsonPath('data.reviews_count', 0)->assertJsonPath('data.rating_average', null);

        Review::factory()->for($product)->create(['rating' => 4, 'approved' => true]);
        Review::factory()->for($product)->create(['rating' => 1, 'approved' => false]);

        $this->getJson("/api/v1/products/{$product->slug}")
            ->assertJsonPath('data.reviews_count', 1)->assertJsonPath('data.rating_average', fn ($value) => $value == 4);
        $this->getJson("/api/v1/reviews?product={$product->slug}")->assertJsonCount(1, 'data')->assertJsonPath('data.0.rating', 4);
    }

    public function test_english_uses_its_own_text_and_never_french_descriptions(): void
    {
        $spec = ['label_fr' => 'Capacité', 'value_fr' => 'Grande'];
        Product::factory()->create(['slug' => 'full', 'name_fr' => 'Casque', 'name_en' => 'Headphones', 'description_fr' => 'Bon', 'description_en' => 'Good',
            'specs' => [[...$spec, 'label_en' => 'Capacity', 'value_en' => 'Large'], $spec]]);
        Product::factory()->create(['slug' => 'partial', 'name_fr' => 'Batterie', 'description_fr' => 'Fine', 'specs' => [$spec]]);
        $this->withHeader('Accept-Language', 'en');

        $this->getJson('/api/v1/products/full')->assertHeader('Content-Language', 'en')->assertJsonPath('data.name', 'Headphones')
            ->assertJsonPath('data.description', 'Good')->assertJsonPath('data.specs', [['label' => 'Capacity', 'value' => 'Large']]);
        // Without an English name the product can still be sold.
        $this->getJson('/api/v1/products/partial')->assertJsonPath('data.name', 'Batterie')
            ->assertJsonPath('data.description', null)->assertJsonPath('data.specs', []);
        $this->assertSame(['partial', 'full'], array_column($this->getJson('/api/v1/products?sort=name')->json('data'), 'slug'));
        $this->getJson('/api/v1/products?q=headph')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/products?min_price=x')->assertUnprocessable()->assertJsonPath('errors.min_price.0', 'The lowest price field must be a number.');
    }

    public function test_every_language_has_the_same_messages(): void
    {
        $keys = fn (string $language, string $file) => array_keys(Arr::dot(require lang_path("{$language}/{$file}.php")));
        foreach (['api', 'export', 'pages', 'validation'] as $file) {
            foreach ($file === 'pages' ? Languages::ALL : [...Languages::ALL, ...Languages::ADMIN] as $language) {
                $this->assertEqualsCanonicalizing($keys('fr', $file), $keys($language, $file), "{$language}/{$file}");
            }
        }
    }

    public function test_best_sellers_come_from_real_sales_only(): void
    {
        [$few, $many, $returned] = Product::factory(3)->create();
        Product::factory()->create();
        $this->getJson('/api/v1/products?sort=best_selling')->assertOk()->assertJsonCount(0, 'data');

        foreach ([[$few, 1, 'new'], [$many, 3, 'delivered'], [$returned, 9, 'returned'], [$few, 9, 'refused']] as [$product, $quantity, $status]) {
            Order::factory()->create(['status' => $status])->stockLines()->create(['product_id' => $product->id, 'quantity' => $quantity]);
        }

        $response = $this->getJson('/api/v1/products?sort=best_selling')->assertOk();
        $this->assertSame([$many->id, $few->id], $response->json('data.*.id'));
        $this->assertStringNotContainsString('units_sold', $response->getContent());
    }
}
