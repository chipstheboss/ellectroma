<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class TelegramTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
        config(['services.telegram' => ['token' => 'secret-token', 'chat_id' => '42']]);
    }

    private function order(?string $key = null, int $quantity = 2): TestResponse
    {
        $product = Product::first() ?? Product::factory()->create(['name_fr' => 'Montre <Pro>', 'price' => 100, 'stock' => 5]);
        $city = City::first() ?? City::factory()->create(['name_fr' => 'Rabat', 'delivery_fee' => 30]);

        return $this->postJson('/api/v1/orders', [
            'name' => 'Client de test',
            'phone' => '0612345678',
            'city_id' => $city->id,
            'address' => '12 rue de test',
            'items' => [['product_id' => $product->id, 'quantity' => $quantity]],
        ], ['Idempotency-Key' => $key ?? (string) Str::uuid()]);
    }

    public function test_a_new_order_sends_one_message_without_customer_details(): void
    {
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => []])]);

        $key = (string) Str::uuid();
        $this->order($key)->assertCreated();
        $this->order($key)->assertOk();

        Http::assertSentCount(1);
        Http::assertSent(function (Request $request) {
            $order = Order::sole();
            $this->assertSame('https://api.telegram.org/botsecret-token/sendMessage', $request->url());
            $this->assertSame('42', $request['chat_id']);
            foreach ([$order->number, '2 × Montre <Pro>', '230.00', 'Rabat', "/admin/orders/{$order->id}"] as $text) {
                $this->assertStringContainsString($text, $request['text']);
            }
            foreach (['Client de test', '612345678', 'rue de test'] as $private) {
                $this->assertStringNotContainsString($private, $request['text']);
            }

            return true;
        });
    }

    public function test_a_refused_order_sends_nothing(): void
    {
        Http::fake();
        $this->order(quantity: 6)->assertUnprocessable();
        Http::assertNothingSent();
    }

    public function test_nothing_is_sent_until_telegram_is_set_up(): void
    {
        Http::fake();
        config(['services.telegram.chat_id' => null]);
        $this->order()->assertCreated();
        Http::assertNothingSent();
    }

    public function test_an_order_is_kept_when_telegram_fails_and_the_token_is_not_logged(): void
    {
        Log::shouldReceive('error')->twice()->withArgs(
            fn (string $message) => str_contains($message, 'Telegram') && ! str_contains($message, 'secret-token')
        );

        Http::fakeSequence('api.telegram.org/*')
            ->push(['ok' => false, 'description' => 'Forbidden'], 403)
            ->pushFailedConnection('cURL error for https://api.telegram.org/botsecret-token/sendMessage');

        $this->order(quantity: 1)->assertCreated();
        $this->order(quantity: 1)->assertCreated();
        $this->assertSame(2, Order::count());
    }

    public function test_the_command_finds_the_chat_then_sends_a_test(): void
    {
        Http::fake([
            '*/getUpdates' => Http::response(['ok' => true, 'result' => [['message' => ['chat' => ['id' => 42, 'first_name' => 'Sara']]]]]),
            '*/sendMessage' => Http::response(['ok' => true, 'result' => []]),
        ]);

        config(['services.telegram.chat_id' => null]);
        $this->artisan('telegram:test')->expectsOutputToContain('TELEGRAM_CHAT_ID=42')->assertFailed();

        config(['services.telegram.chat_id' => '42']);
        $this->artisan('telegram:test')->expectsOutputToContain('Message sent')->assertSuccessful();
    }
}
