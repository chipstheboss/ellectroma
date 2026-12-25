<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\User;
use App\Services\StorefrontService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** The pages Laravel serves around the React app. */
class WebTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('supabase');
        config(['app.url' => 'https://shop.test']);

        // A small stand-in for the built app, so tests do not need npm.
        $folder = sys_get_temp_dir().'/ellectroma-web-test';
        @mkdir("{$folder}/build/.vite", recursive: true);
        file_put_contents("{$folder}/build/index.html", "<!doctype html>\n<html lang=\"ar\" dir=\"rtl\">\n<head><title>x</title></head><body><div id=\"root\"></div></body></html>");
        file_put_contents("{$folder}/build/.vite/manifest.json", json_encode([
            'index.html' => ['file' => 'assets/index.js', 'isEntry' => true],
            '_Cards.js' => ['file' => 'assets/Cards.js', 'imports' => ['index.html']],
            'src/pages/ProductPage.tsx' => ['file' => 'assets/ProductPage.js', 'imports' => ['_Cards.js', 'index.html']],
        ]));
        $this->app->usePublicPath($folder);
    }

    /** @return array<string, mixed> */
    private function script(string $html, string $attribute): array
    {
        $this->assertSame(1, preg_match("#<script[^>]*{$attribute}[^>]*>(.*?)</script>#s", $html, $match));

        return json_decode($match[1], true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_a_product_page_describes_the_product_in_its_language(): void
    {
        $product = Product::factory()->create([
            'slug' => 'test', 'price' => 199, 'cost_price' => 54.32, 'stock' => 4321,
            'name_fr' => 'Casque </script><script>alert(1)</script> $1', 'description_fr' => 'Un "bon" casque',
        ]);
        ProductImage::factory()->for($product)->create(['path' => 'products/a.webp']);

        $html = $this->get('/fr/product/test')->assertOk()
            ->assertSee('<html lang="fr" dir="ltr">', false)
            ->assertSee('<meta data-page name="description" content="Un &quot;bon&quot; casque">', false)
            ->assertSee('<link data-page rel="canonical" href="https://shop.test/fr/product/test">', false)
            ->assertSee('hreflang="ar" href="https://shop.test/ar/product/test"', false)
            ->assertSee('products/a-480.webp 480w', false)
            ->assertSee('/build/assets/Cards.js', false)
            ->assertDontSee('<script>alert(1)', false)
            ->assertCookieMissing(config('session.cookie'))
            ->getContent();

        $this->assertStringContainsString('&lt;script&gt;alert(1)&lt;/script&gt; $1 | Ellectroma</title>', $html);
        $this->assertMatchesRegularExpression('#property="og:image" content="[^"]+products/a\.jpg"#', $html);
        $this->assertStringNotContainsString('54.32', $html);
        $this->assertStringNotContainsString('4321', $html);

        $schema = $this->script($html, 'ld\+json');
        $this->assertSame($product->name_fr, $schema['name']);
        $this->assertSame(['199.00', 'MAD', 'https://schema.org/InStock'], [$schema['offers']['price'], $schema['offers']['priceCurrency'], $schema['offers']['availability']]);
        $this->assertArrayNotHasKey('aggregateRating', $schema);

        // The first answers are the same as the API's.
        $queries = $this->script($html, 'page-data')['queries'];
        $this->assertContains([
            ['fr', '/products/test'], $this->getJson('/api/v1/products/test', ['Accept-Language' => 'fr'])->json('data'),
        ], $queries);

        $this->get('/ar/product/test')->assertSee('<html lang="ar" dir="rtl">', false)->assertSee('منتج تجريبي | إلكتروما</title>', false);
    }

    public function test_ratings_and_stock_follow_the_database_at_once(): void
    {
        $product = Product::factory()->create(['slug' => 'test', 'stock' => 1]);
        $schema = fn () => $this->script($this->get('/fr/product/test')->getContent(), 'ld\+json');
        $this->assertStringEndsWith('InStock', $schema()['offers']['availability']);

        $review = Review::factory()->for($product)->create(['rating' => 4, 'approved' => false]);
        $this->assertArrayNotHasKey('aggregateRating', $schema());
        $review->update(['approved' => true]);
        $product->decrement('stock');

        $this->assertSame(1, $schema()['aggregateRating']['reviewCount']);
        $this->assertStringEndsWith('OutOfStock', $schema()['offers']['availability']);
    }

    public function test_repeated_visits_do_not_query_the_database(): void
    {
        Product::factory()->create(['slug' => 'test']);
        foreach (['/ar', '/ar/product/test', '/ar/products'] as $page) {
            $this->get($page)->assertOk();
        }
        DB::enableQueryLog();
        foreach (['/ar', '/ar/product/test', '/ar/products'] as $page) {
            $this->get($page)->assertOk();
        }
        $this->getJson('/api/v1/products/test')->assertOk();
        $this->assertSame([], DB::getQueryLog());
    }

    public function test_unknown_and_hidden_pages_are_not_found(): void
    {
        Product::factory()->create(['slug' => 'hidden', 'active' => false]);
        foreach (['/fr/product/hidden', '/fr/product/none', '/fr/category/none', '/fr/anything', '/ar/product/a/b', '/wp-login.php', '/.env'] as $page) {
            $this->get($page)->assertNotFound()->assertSee('noindex', false)->assertDontSee('canonical', false);
        }
        $this->get('/')->assertRedirect('/ar');
    }

    public function test_private_pages_are_not_indexed(): void
    {
        foreach (['/ar/cart', '/fr/checkout', '/fr/thank-you', '/ar/review/secret', '/admin', '/admin/orders/1'] as $page) {
            $this->get($page)->assertOk()->assertSee('noindex', false)->assertDontSee('canonical', false);
        }
        $this->assertStringNotContainsString('page-data', $this->get('/admin')->getContent());
    }

    public function test_english_pages_are_served_and_linked_to_the_other_languages(): void
    {
        Product::factory()->create(['slug' => 'test', 'name_en' => 'Headphones']);

        $this->get('/en/product/test')->assertOk()->assertHeader('Content-Language', 'en')
            ->assertSee('<html lang="en" dir="ltr">', false)->assertSee('<title>Headphones | Ellectroma</title>', false)
            ->assertSee('hreflang="en" href="https://shop.test/en/product/test"', false)
            ->assertSee('hreflang="x-default" href="https://shop.test/ar/product/test"', false);
        $this->get('/en/nothing')->assertNotFound()->assertSee('This page does not exist');
    }

    public function test_the_guide_page_comes_with_its_first_question(): void
    {
        Product::factory()->create(['slug' => 'test']);

        $page = $this->get('/fr/choose')->assertOk()->assertSee('<title>Aide au choix | Ellectroma</title>', false)->getContent();
        $queries = $this->script($page, 'page-data')['queries'];
        $this->assertSame(['fr', '/guide'], $queries[1][0]);
        $this->assertCount(1, $queries[1][1]['categories']);
        $this->get('/ar/choose?category=earbuds')->assertOk();
    }

    public function test_sitemap_lists_visible_pages_only(): void
    {
        Category::factory()->create(['slug' => 'earbuds']);
        Product::factory()->create(['slug' => 'visible']);
        Product::factory()->create(['slug' => 'hidden', 'active' => false]);

        $xml = $this->get('/sitemap.xml')->assertOk()->getContent();
        $this->assertNotFalse(simplexml_load_string($xml));
        foreach (['/ar', '/fr/products', '/ar/choose', '/ar/category/earbuds', '/fr/product/visible', '/ar/privacy'] as $page) {
            $this->assertStringContainsString("<loc>https://shop.test{$page}</loc>", $xml);
        }
        $this->assertStringNotContainsString('hidden', $xml);
        $this->assertStringNotContainsString('admin', $xml);
        $this->get('/robots.txt')->assertSee('Sitemap: https://shop.test/sitemap.xml');
    }

    public function test_pixels_are_allowed_only_when_set_up_and_never_in_the_admin(): void
    {
        $policy = fn (string $page) => $this->get($page)->headers->get('Content-Security-Policy');
        $this->assertStringNotContainsString('facebook', $policy('/ar'));

        config(['pixels.meta' => '1234567890', 'pixels.tiktok' => '<bad>']);
        $this->assertStringContainsString('https://connect.facebook.net', $policy('/ar'));
        $this->assertStringNotContainsString('facebook', $policy('/admin'));
        $this->assertSame(['meta' => '1234567890'], $this->script($this->get('/ar')->getContent(), 'page-data')['pixels']);
    }

    public function test_every_answer_has_security_headers(): void
    {
        foreach (['/ar', '/admin', '/api/v1/health', '/api/v1/admin/orders', '/missing'] as $page) {
            $this->get($page)->assertHeader('X-Content-Type-Options', 'nosniff')->assertHeader('X-Frame-Options', 'DENY')
                ->assertHeader('Content-Security-Policy')->assertHeaderMissing('Strict-Transport-Security');
        }
        $this->get('https://localhost/ar')->assertHeader('Strict-Transport-Security');
    }

    public function test_production_uses_one_address(): void
    {
        $this->app['env'] = 'production';
        $this->get('https://www.shop.test/fr/products?page=2')->assertRedirect('https://shop.test/fr/products?page=2');
    }

    public function test_production_hides_error_details(): void
    {
        $this->app['env'] = 'production';
        config(['app.debug' => false]);
        $this->app->bind(StorefrontService::class, fn () => throw new \RuntimeException('secret detail'));
        $this->get('https://shop.test/fr')->assertStatus(500)->assertDontSee('secret detail')->assertSee('Une erreur est survenue');
        $this->getJson('https://shop.test/api/v1/cities')->assertStatus(500)->assertDontSee('secret detail');
    }

    public function test_launch_check_reports_what_is_missing(): void
    {
        $this->artisan('store:check')->expectsOutputToContain('An admin account exists. Run')->assertFailed();
        User::factory()->admin()->create();
        $this->artisan('store:check')->doesntExpectOutputToContain('admin:create')->assertFailed();
    }
}
