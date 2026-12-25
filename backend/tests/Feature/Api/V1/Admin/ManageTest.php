<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Models\AdSpend;
use App\Models\Category;
use App\Models\City;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Pack;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ManageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('supabase');
        config(['filesystems.disks.supabase.key' => 'test']);
        $this->actingAs(User::factory()->admin()->create(), 'web');
    }

    public function test_manage_products(): void
    {
        $data = [
            'category_id' => Category::factory()->create()->id, 'name_ar' => 'منتج', 'name_fr' => 'Produit', 'slug' => 'produit',
            'price' => 200, 'old_price' => 250, 'cost_price' => 90.5, 'stock' => 4, 'active' => true,
            'specs' => [['label_ar' => 'أ', 'label_fr' => 'A', 'value_ar' => 'ب', 'value_fr' => 'B']],
        ];
        $id = $this->postJson('/api/v1/admin/products', $data)->assertCreated()
            ->assertJsonPath('data.cost_price', '90.50')->assertJsonPath('data.stock', 4)->json('data.id');

        $this->postJson('/api/v1/admin/products', $data)->assertJsonValidationErrors('slug');
        $this->patchJson("/api/v1/admin/products/{$id}", ['price' => 260])->assertJsonValidationErrors('old_price');
        $this->patchJson("/api/v1/admin/products/{$id}", ['price' => -1])->assertJsonValidationErrors('price');
        $this->patchJson("/api/v1/admin/products/{$id}", ['uses' => ['sport', 'flying']])->assertJsonValidationErrors('uses.1');
        $this->patchJson("/api/v1/admin/products/{$id}", ['uses' => ['sport', 'calls']])->assertJsonPath('data.uses', ['sport', 'calls']);
        $this->patchJson("/api/v1/admin/products/{$id}", ['uses' => []])->assertJsonPath('data.uses', []);
        $spec = $data['specs'][0];
        $this->patchJson("/api/v1/admin/products/{$id}", ['specs' => [[...$spec, 'label_en' => 'A']]])->assertJsonValidationErrors('specs.0.value_en');
        $this->patchJson("/api/v1/admin/products/{$id}", ['name_en' => 'Product', 'specs' => [[...$spec, 'label_en' => 'A', 'value_en' => 'B']]])
            ->assertJsonPath('data.name_en', 'Product')->assertJsonPath('data.specs.0.value_en', 'B');
        $this->patchJson("/api/v1/admin/products/{$id}", ['stock' => 99])->assertJsonValidationErrors('stock');
        $this->patchJson("/api/v1/admin/products/{$id}", ['active' => false])->assertOk()->assertJsonPath('data.price', '200.00');
        $this->getJson('/api/v1/admin/products?active=0&q=produit')->assertJsonCount(1, 'data');
        $this->postJson("/api/v1/admin/products/{$id}/stock", ['change' => -3])->assertJsonPath('data.stock', 1);
        $this->postJson("/api/v1/admin/products/{$id}/stock", ['change' => -2])->assertUnprocessable();
        $this->deleteJson("/api/v1/admin/products/{$id}")->assertNoContent();
        $this->assertDatabaseCount('products', 0);
    }

    public function test_low_stock_lists_visible_products_at_or_under_the_limit(): void
    {
        config(['store.low_stock' => 3]);
        $empty = Product::factory()->create(['stock' => 0]);
        $low = Product::factory()->create(['stock' => 3]);
        $enough = Product::factory()->create(['stock' => 4]);
        $hidden = Product::factory()->create(['stock' => 0, 'active' => false]);

        $products = $this->getJson('/api/v1/admin/products?low_stock=1&sort=stock')->assertOk()->assertJsonPath('meta.total', 2);
        $this->assertSame([$empty->id, $low->id], $products->json('data.*.id'));
        $this->assertSame([true, true], $products->json('data.*.low_stock'));

        $this->getJson('/api/v1/admin/products')->assertJsonCount(4, 'data');
        $this->getJson("/api/v1/admin/products/{$enough->id}")->assertJsonPath('data.low_stock', false);
        $this->getJson("/api/v1/admin/products/{$hidden->id}")->assertJsonPath('data.low_stock', false);

        $this->postJson("/api/v1/admin/products/{$low->id}/stock", ['change' => 1])->assertJsonPath('data.low_stock', false);
        $this->getJson('/api/v1/admin/products?low_stock=1')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/products?low_stock=maybe')->assertJsonValidationErrors('low_stock');
        $this->assertArrayNotHasKey('low_stock', $this->getJson('/api/v1/products')->json('data.0'));
    }

    public function test_an_ordered_product_is_kept(): void
    {
        $item = OrderItem::factory()->create();

        $this->deleteJson("/api/v1/admin/products/{$item->product_id}")->assertConflict();
        $this->assertModelExists($item->product);
    }

    public function test_manage_packs(): void
    {
        [$a, $b] = Product::factory(2)->create(['stock' => 5]);
        $id = $this->postJson('/api/v1/admin/packs', [
            'name_ar' => 'حزمة', 'name_fr' => 'Pack', 'slug' => 'pack', 'price' => 300,
            'items' => [['product_id' => $a->id, 'quantity' => 2], ['product_id' => $b->id, 'quantity' => 1]],
        ])->assertCreated()->assertJsonPath('data.available_quantity', 2)->json('data.id');

        $this->patchJson("/api/v1/admin/packs/{$id}", ['price' => 280])->assertOk()->assertJsonCount(2, 'data.items');
        $this->patchJson("/api/v1/admin/packs/{$id}", ['items' => []])->assertUnprocessable();
        $this->patchJson("/api/v1/admin/packs/{$id}", ['items' => [['product_id' => $b->id, 'quantity' => 1]]])
            ->assertOk()->assertJsonCount(1, 'data.items');
        $this->getJson('/api/v1/admin/packs')->assertJsonCount(1, 'data');
        $this->deleteJson("/api/v1/admin/packs/{$id}")->assertNoContent();
    }

    public function test_manage_categories_cities_and_ad_spend(): void
    {
        $id = $this->postJson('/api/v1/admin/categories', ['name_ar' => 'أ', 'name_fr' => 'A', 'slug' => 'a'])->assertCreated()->json('data.id');
        $this->putJson("/api/v1/admin/categories/{$id}", ['slug' => 'a', 'position' => 3])->assertOk()->assertJsonPath('data.position', 3);
        Product::factory()->create(['category_id' => $id]);
        $this->deleteJson("/api/v1/admin/categories/{$id}")->assertConflict();

        $id = $this->postJson('/api/v1/admin/cities', ['name_ar' => 'أ', 'name_fr' => 'A', 'delivery_fee' => 30, 'delivery_cost' => 20])
            ->assertCreated()->assertJsonPath('data.active', true)->json('data.id');
        $this->patchJson("/api/v1/admin/cities/{$id}", ['delivery_cost' => 25])->assertJsonPath('data.delivery_cost', '25.00');
        $this->deleteJson("/api/v1/admin/cities/{$id}")->assertNoContent();

        $spend = ['date' => '2026-12-01', 'platform' => 'test', 'amount' => 50];
        $id = $this->postJson('/api/v1/admin/ad-spend', $spend)->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/ad-spend', $spend)->assertJsonValidationErrors('platform');
        $this->patchJson("/api/v1/admin/ad-spend/{$id}", ['amount' => 60])->assertOk()->assertJsonPath('data.date', '2026-12-01');
        $this->getJson('/api/v1/admin/ad-spend?from=2026-12-01&to=2026-12-01')->assertJsonCount(1, 'data');
        $this->deleteJson("/api/v1/admin/ad-spend/{$id}")->assertNoContent();
    }

    public function test_manage_orders(): void
    {
        $order = Order::factory()->create(['phone' => '+212611111111']);
        Order::factory()->create();

        $this->getJson('/api/v1/admin/orders?q=0611111111')->assertJsonCount(1, 'data')->assertJsonPath('data.0.delivery_cost', '25.00');
        $this->getJson('/api/v1/admin/orders?status=delivered')->assertJsonCount(0, 'data');
        $this->patchJson("/api/v1/admin/orders/{$order->id}", ['phone' => '0722222222', 'notes' => 'Appeler', 'total' => 1])
            ->assertOk()->assertJsonPath('data.phone', '+212722222222')->assertJsonPath('data.total', '230.00');
        $this->postJson("/api/v1/admin/orders/{$order->id}/review-link")->assertConflict();
        $order->update(['status' => OrderStatus::Delivered]);
        $this->postJson("/api/v1/admin/orders/{$order->id}/review-link")->assertCreated();
    }

    public function test_reviews_can_be_approved_but_not_edited_or_written_without_an_order(): void
    {
        $review = Review::factory()->create(['rating' => 2]);

        $this->patchJson("/api/v1/admin/reviews/{$review->id}", ['approved' => true, 'rating' => 5, 'comment' => 'x'])->assertOk();
        $this->assertTrue($review->fresh()->approved);
        $this->assertSame(2, $review->fresh()->rating);
        $this->getJson('/api/v1/admin/reviews?review_status=pending')->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/admin/reviews?review_status=approved')->assertJsonCount(1, 'data');
        $this->postJson('/api/v1/admin/reviews', [])->assertMethodNotAllowed();
    }

    public function test_a_review_told_to_the_store_needs_a_delivered_order(): void
    {
        [$product, $other] = Product::factory(2)->create();
        $order = Order::factory()->create();
        $order->stockLines()->create(['product_id' => $product->id, 'quantity' => 1]);
        $url = "/api/v1/admin/orders/{$order->id}/reviews";
        $review = ['product_id' => $product->id, 'customer_name' => 'Sara', 'rating' => 2, 'comment' => 'Son faible', 'from_store' => false];

        $this->postJson($url, $review)->assertConflict();
        $order->update(['status' => OrderStatus::Delivered]);
        $this->getJson("/api/v1/admin/orders/{$order->id}")->assertJsonPath('data.reviewable_products.0.id', $product->id);
        $this->postJson($url, ['product_id' => $other->id] + $review)->assertJsonValidationErrors('product_id');
        $this->postJson($url, ['rating' => 6] + $review)->assertJsonValidationErrors('rating');
        $this->assertDatabaseCount('reviews', 0);

        $this->postJson($url, $review)->assertCreated()->assertJsonPath('data.from_store', true)->assertJsonPath('data.approved', true);
        $this->postJson($url, $review)->assertConflict();
        $this->getJson("/api/v1/admin/orders/{$order->id}")->assertJsonCount(0, 'data.reviewable_products');
        $this->getJson('/api/v1/reviews')->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.from_store', true)->assertJsonPath('data.0.rating', 2);
    }

    public function test_reviews_are_only_hidden_as_spam_or_abuse(): void
    {
        $review = Review::factory()->create(['rating' => 1, 'approved' => true]);
        $url = "/api/v1/admin/reviews/{$review->id}";

        $this->patchJson($url, ['approved' => false])->assertJsonValidationErrors('hidden_reason');
        $this->patchJson($url, ['approved' => false, 'hidden_reason' => 'bad rating'])->assertJsonValidationErrors('hidden_reason');
        $this->deleteJson($url)->assertMethodNotAllowed();
        $this->assertTrue($review->fresh()->approved);

        $this->patchJson($url, ['approved' => false, 'hidden_reason' => 'spam'])->assertOk()->assertJsonPath('data.hidden_reason', 'spam');
        $this->getJson('/api/v1/admin/reviews?review_status=hidden')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/reviews?review_status=pending')->assertJsonCount(0, 'data');
        $this->patchJson($url, ['approved' => true, 'hidden_reason' => 'spam'])->assertOk()->assertJsonPath('data.hidden_reason', null);
    }

    public function test_orders_can_be_found_by_part_of_the_phone_number(): void
    {
        Order::factory()->create(['phone' => '+212612345678']);
        Order::factory()->create(['phone' => '+212799999999']);

        foreach (['06 12 34', '0612345678', '+212 612', '345678'] as $term) {
            $this->getJson('/api/v1/admin/orders?q='.urlencode($term))->assertJsonCount(1, 'data');
        }
    }

    public function test_changing_the_city_updates_the_total_until_shipping(): void
    {
        $order = Order::factory()->create();
        $city = City::factory()->create(['delivery_fee' => 45, 'delivery_cost' => 35]);
        $url = "/api/v1/admin/orders/{$order->id}";

        $this->patchJson($url, ['city_id' => City::factory()->create(['active' => false])->id])->assertJsonValidationErrors('city_id');
        $this->patchJson($url, ['city_id' => $city->id, 'delivery_fee' => 1])->assertOk()
            ->assertJsonPath('data.city.id', $city->id)->assertJsonPath('data.delivery_fee', '45.00')
            ->assertJsonPath('data.delivery_cost', '35.00')->assertJsonPath('data.total', '245.00');

        $order->update(['status' => OrderStatus::Shipped]);
        $this->patchJson($url, ['city_id' => City::factory()->create()->id])->assertJsonValidationErrors('city_id');
        // The form sends the city every time, so the same one is accepted.
        $this->patchJson($url, ['city_id' => $city->id, 'notes' => 'ok'])->assertOk()->assertJsonPath('data.city_editable', false);
    }

    public function test_orders_are_exported_with_the_same_filters(): void
    {
        $order = Order::factory()->create(['customer_name' => '=HYPERLINK("x")', 'address' => 'Rue 1; "A"', 'phone' => '+212612345678']);
        OrderItem::factory()->for($order)->create(['name' => 'Montre', 'quantity' => 2, 'unit_cost' => 77.77]);
        Order::factory()->create(['status' => OrderStatus::Delivered]);

        $response = $this->get('/api/v1/admin/orders/export?status=new', ['Accept-Language' => 'fr'])->assertOk()->assertDownload('orders.csv');
        $csv = $response->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $lines = explode("\n", trim(substr($csv, 3)));
        $this->assertCount(2, $lines);

        $row = array_combine(str_getcsv($lines[0], ';', '"', ''), str_getcsv($lines[1], ';', '"', ''));
        $this->assertSame("'=HYPERLINK(\"x\")", $row['Nom']);
        $this->assertSame('Rue 1; "A"', $row['Adresse']);
        $this->assertSame('06 12 34 56 78', $row['Téléphone']);
        $this->assertSame('2 x Montre', $row['Articles']);
        $this->assertSame('230,00', $row['Total']);
        $this->assertStringNotContainsString('77,77', $csv);
    }

    public function test_images_are_stored_replaced_and_deleted(): void
    {
        $product = Product::factory()->create();
        $disk = Storage::disk('supabase');

        $id = $this->post("/api/v1/admin/products/{$product->id}/images", ['image' => UploadedFile::fake()->image('a.jpg', 2000, 1000), 'alt_fr' => 'Vue'])
            ->assertCreated()->assertJsonPath('data.alt_fr', 'Vue')->json('data.id');
        $path = ProductImage::sole()->path;
        // Redrawn as WebP in two sizes, and as JPEG for sharing.
        $files = [$path, str_replace('.webp', '-480.webp', $path), str_replace('.webp', '.jpg', $path)];
        $this->assertSame([[1200, 600, IMAGETYPE_WEBP], [480, 240, IMAGETYPE_WEBP], [1200, 600, IMAGETYPE_JPEG]], array_map(
            fn ($file) => array_slice(getimagesizefromstring($disk->get($file)), 0, 3), $files));
        $this->patchJson("/api/v1/admin/products/{$product->id}/images/{$id}", ['position' => 2])->assertJsonPath('data.position', 2);
        $this->deleteJson('/api/v1/admin/products/'.Product::factory()->create()->id."/images/{$id}")->assertNotFound();
        $this->deleteJson("/api/v1/admin/products/{$product->id}/images/{$id}")->assertNoContent();
        $disk->assertMissing($files);

        foreach (['categories' => $product->category, 'packs' => Pack::factory()->create()] as $type => $model) {
            $this->post("/api/v1/admin/{$type}/{$model->id}/image", ['image' => UploadedFile::fake()->image('a.png')])->assertOk();
            $first = $model->fresh()->image;
            $this->post("/api/v1/admin/{$type}/{$model->id}/image", ['image' => UploadedFile::fake()->image('b.webp')])->assertOk();
            $disk->assertMissing($first);
            $disk->assertExists($model->fresh()->image);
        }
    }

    public function test_hidden_data_in_a_photo_is_removed(): void
    {
        $photo = UploadedFile::fake()->image('a.jpg');
        file_put_contents($photo->path(), '<?php echo "payload"; ?>', FILE_APPEND);
        $this->post('/api/v1/admin/products/'.Product::factory()->create()->id.'/images', ['image' => $photo])->assertCreated();

        $files = Storage::disk('supabase')->allFiles();
        $this->assertCount(3, $files);
        foreach ($files as $file) {
            $this->assertStringNotContainsString('payload', Storage::disk('supabase')->get($file));
        }
    }

    public function test_unsafe_or_large_files_are_refused(): void
    {
        $url = '/api/v1/admin/products/'.Product::factory()->create()->id.'/images';
        $script = UploadedFile::fake()->createWithContent('photo.jpg', '<?php echo 1;');
        $svg = UploadedFile::fake()->createWithContent('a.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
        $large = UploadedFile::fake()->image('a.jpg')->size(5001);

        foreach ([$script, $svg, $large, UploadedFile::fake()->image('a.gif'), 'text'] as $file) {
            $this->postJson($url, ['image' => $file])->assertJsonValidationErrors('image');
        }
        $this->assertSame([], Storage::disk('supabase')->allFiles());
    }

    public function test_statistics(): void
    {
        $city = City::factory()->create();
        $this->travelTo('2026-12-10 12:00:00');
        $delivered = Order::factory()->for($city)->create(['status' => OrderStatus::Delivered]);
        OrderItem::factory()->for($delivered)->create(['unit_cost' => 40, 'quantity' => 2]);
        $refused = Order::factory()->for($city)->create(['status' => OrderStatus::Refused]);
        foreach ([$delivered, $refused] as $order) {
            $order->statusHistory()->create(['status' => OrderStatus::Confirmed]);
            $order->statusHistory()->create(['status' => OrderStatus::Shipped]);
        }
        $product = Product::factory()->create();
        $delivered->stockLines()->create(['product_id' => $product->id, 'quantity' => 3]);
        $refused->stockLines()->create(['product_id' => Product::factory()->create()->id, 'quantity' => 9]);
        // Not answered yet, so it does not lower the confirmation rate.
        Order::factory()->for($city)->create();
        // Refused by phone, so the courier was never paid.
        Order::factory()->for($city)->create(['status' => OrderStatus::Refused]);
        AdSpend::create(['date' => '2026-12-10', 'platform' => 'test', 'amount' => 15.5]);
        $this->travelTo('2026-11-01 12:00:00');
        Order::factory()->for($city)->create(['status' => OrderStatus::Delivered]);

        $this->getJson('/api/v1/admin/statistics?from=2026-12-10&to=2026-12-10')->assertOk()
            ->assertJsonPath('data.orders_total', 4)->assertJsonPath('data.orders_by_status.refused', 2)
            ->assertJsonPath('data.confirmation_rate', 66.7)
            ->assertJsonPath('data.best_products', [['id' => $product->id, 'name_ar' => $product->name_ar, 'name_fr' => $product->name_fr, 'units' => 3]])
            ->assertJsonPath('data.best_cities', [['id' => $city->id, 'name_ar' => $city->name_ar, 'name_fr' => $city->name_fr, 'orders' => 1, 'revenue' => '230.00']])
            ->assertJsonPath('data.delivery_rate', 50)->assertJsonPath('data.revenue', '230.00')
            ->assertJsonPath('data.product_cost', '80.00')->assertJsonPath('data.delivery_cost', '50.00')
            ->assertJsonPath('data.ad_spend', '15.50')->assertJsonPath('data.profit', '84.50');
        $this->getJson('/api/v1/admin/statistics?from=2020-01-01&to=2020-01-01')->assertJsonPath('data.delivery_rate', null);
        $this->getJson('/api/v1/admin/statistics')->assertUnprocessable();
    }
}
