<?php

namespace Tests\Feature\Api\V1;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class TrackOrderTest extends TestCase
{
    use RefreshDatabase;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->order = Order::factory()->create([
            'number' => 'EL-261225-ABC234', 'phone' => '+212612345678', 'customer_name' => 'Private Name', 'address' => 'Private Street',
        ]);
        $this->order->statusHistory()->create(['status' => OrderStatus::New]);
    }

    private function track(string $number = 'EL-261225-ABC234', string $phone = '0612345678'): TestResponse
    {
        return $this->postJson('/api/v1/orders/track', ['number' => $number, 'phone' => $phone]);
    }

    public function test_it_shows_each_step_and_nothing_private(): void
    {
        $this->order->items()->create(['product_id' => Product::factory()->create()->id, 'name' => 'Casque', 'unit_price' => 200, 'unit_cost' => 54.32, 'quantity' => 1]);
        $admin = User::factory()->admin()->create(['name' => 'Private Admin']);
        app(OrderService::class)->changeStatus($this->order, OrderStatus::Confirmed, $admin, 'Private note');

        $response = $this->track(' el-261225-abc234 ', '+212 6 12 34 56 78')->assertOk()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.items.0.name', 'Casque')
            ->assertJsonPath('data.history.0.status', 'new')
            ->assertJsonPath('data.history.1.status', 'confirmed');

        $this->assertEqualsCanonicalizing(['number', 'status', 'items', 'subtotal', 'delivery_fee', 'total', 'history'], array_keys($response->json('data')));
        $this->assertSame(['status', 'at'], array_keys($response->json('data.history.0')));
        foreach (['Private', '612345678', '54.32'] as $private) {
            $this->assertStringNotContainsString($private, (string) $response->getContent());
        }
    }

    public function test_a_wrong_number_and_a_wrong_phone_get_the_same_answer(): void
    {
        $phone = $this->track(phone: '0699999999')->assertNotFound();
        $number = $this->track('EL-261225-ZZZ999')->assertNotFound();

        $this->assertSame($phone->getContent(), $number->getContent());
    }

    public function test_incomplete_details_are_refused(): void
    {
        $this->track('', '123')->assertUnprocessable()->assertJsonValidationErrors(['number', 'phone']);
        $this->postJson('/api/v1/orders/track', ['number' => ['a'], 'phone' => ['b']])->assertUnprocessable();
    }

    public function test_guessing_is_stopped_for_one_visitor(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->track("EL-261225-AAAA{$i}")->assertNotFound();
        }
        $this->track()->assertTooManyRequests();
    }

    public function test_guessing_one_order_is_stopped_from_many_addresses(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])->track(phone: '06999999'.($i + 10))->assertNotFound();
        }
        // Other ways to write the number count as the same order.
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.1.1'])->track('el-261225-abc234')->assertTooManyRequests();
    }
}
