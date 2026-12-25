<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Models\AdSpend;
use App\Models\City;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Pack;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportTest extends TestCase
{
    use RefreshDatabase;

    private City $city;

    protected function setUp(): void
    {
        parent::setUp();
        $this->city = City::factory()->create();
        $this->actingAs(User::factory()->admin()->create(), 'web');
    }

    /** @param  list<OrderStatus>  $reached */
    private function order(string $at, OrderStatus $status, array $reached = [], float $total = 200): Order
    {
        $order = Order::factory()->for($this->city)->create([
            'status' => $status, 'subtotal' => $total - 30, 'delivery_fee' => 30, 'total' => $total, 'delivery_cost' => 25, 'created_at' => $at,
        ]);
        foreach ($reached as $step) {
            $order->statusHistory()->create(['status' => $step]);
        }

        return $order;
    }

    public function test_report_compares_two_periods_and_adds_up(): void
    {
        $path = [OrderStatus::Confirmed, OrderStatus::Shipped];
        $product = Product::factory()->create();
        $pack = Pack::factory()->create();

        $first = $this->order('2026-12-10 12:00:00', OrderStatus::Delivered, $path, 300);
        OrderItem::factory()->for($first)->create(['product_id' => $product->id, 'pack_id' => null, 'unit_price' => 100, 'unit_cost' => 40, 'quantity' => 2]);
        OrderItem::factory()->for($first)->create(['product_id' => null, 'pack_id' => $pack->id, 'unit_price' => 80, 'unit_cost' => 50, 'quantity' => 1]);
        $refused = $this->order('2026-12-11 12:00:00', OrderStatus::Refused, $path);
        OrderItem::factory()->for($refused)->create(['product_id' => $product->id, 'pack_id' => null, 'unit_cost' => 40, 'quantity' => 5]);
        $this->order('2026-12-11 13:00:00', OrderStatus::New);
        AdSpend::create(['date' => '2026-12-11', 'platform' => 'test', 'amount' => 15.5]);
        $this->order('2026-12-08 12:00:00', OrderStatus::Delivered, $path, 200);

        $data = $this->getJson('/api/v1/admin/reports?from=2026-12-10&to=2026-12-11')->assertOk()
            ->assertJsonPath('data.previous_from', '2026-12-08')->assertJsonPath('data.previous_to', '2026-12-09')
            ->assertJsonPath('data.orders_open', 1)
            ->assertJsonPath('data.summary.revenue', ['value' => '300.00', 'previous' => '200.00', 'change' => 50])
            ->assertJsonPath('data.summary.orders', ['value' => 3, 'previous' => 1, 'change' => 200])
            ->assertJsonPath('data.summary.delivery_rate', ['value' => 50, 'previous' => 100, 'change' => -50])
            // 300 - 130 of products - 2 deliveries - 15.50 of ads.
            ->assertJsonPath('data.summary.profit.value', '104.50')
            ->assertJsonPath('data.summary.profit_margin.value', 34.8)
            ->assertJsonPath('data.summary.average_order.value', '300.00')
            // Nothing was spent before, so there is no percentage to show.
            ->assertJsonPath('data.summary.ad_spend', ['value' => '15.50', 'previous' => '0.00', 'change' => null])
            ->assertJsonPath('data.unit', 'day')
            ->assertJsonPath('data.timeline', [
                ['from' => '2026-12-10', 'to' => '2026-12-10', 'orders' => 1, 'delivered' => 1, 'revenue' => '300.00', 'profit' => '145.00'],
                ['from' => '2026-12-11', 'to' => '2026-12-11', 'orders' => 2, 'delivered' => 0, 'revenue' => '0.00', 'profit' => '-40.50'],
            ])
            ->assertJsonPath('data.weekdays.3', ['day' => 4, 'orders' => 1])
            ->assertJsonPath('data.weekdays.4', ['day' => 5, 'orders' => 2])
            ->assertJsonPath('data.steps', [
                ['step' => 'placed', 'orders' => 3, 'rate' => 100],
                ['step' => 'confirmed', 'orders' => 2, 'rate' => 66.7],
                ['step' => 'shipped', 'orders' => 2, 'rate' => 66.7],
                ['step' => 'delivered', 'orders' => 1, 'rate' => 33.3],
            ])
            ->assertJsonPath('data.cities', [[
                'id' => $this->city->id, 'name_fr' => $this->city->name_fr,
                'orders' => 3, 'delivered' => 1, 'delivery_rate' => 50, 'revenue' => '300.00',
            ]])
            ->assertJsonPath('data.items', [
                ['type' => 'product', 'id' => $product->id, 'name_fr' => $product->name_fr, 'units' => 2, 'sales' => '200.00', 'cost' => '80.00', 'margin' => '120.00', 'margin_rate' => 60],
                ['type' => 'pack', 'id' => $pack->id, 'name_fr' => $pack->name_fr, 'units' => 1, 'sales' => '80.00', 'cost' => '50.00', 'margin' => '30.00', 'margin_rate' => 37.5],
            ])
            ->assertJsonPath('data.categories.0.id', $product->category_id)
            ->assertJsonPath('data.categories.1.id', null)
            ->json('data');

        // The dashboard and the report never disagree.
        $dashboard = $this->getJson('/api/v1/admin/statistics?from=2026-12-10&to=2026-12-11')->json('data');
        $this->assertSame($dashboard['profit'], $data['summary']['profit']['value']);
        $this->assertSame($dashboard['revenue'], $data['summary']['revenue']['value']);
    }

    public function test_long_periods_are_grouped_without_losing_an_order(): void
    {
        foreach (['2026-01-07', '2026-01-11', '2026-01-12', '2026-02-28', '2026-06-30'] as $date) {
            $this->order("{$date} 12:00:00", OrderStatus::New);
            AdSpend::create(['date' => $date, 'platform' => 'test', 'amount' => 10]);
        }

        // Starts on a Wednesday: the first week is short, the next one starts on Monday.
        $weeks = $this->getJson('/api/v1/admin/reports?from=2026-01-07&to=2026-03-04')->assertJsonPath('data.unit', 'week')->json('data');
        $this->assertSame(['2026-01-07', '2026-01-11', 2], [$weeks['timeline'][0]['from'], $weeks['timeline'][0]['to'], $weeks['timeline'][0]['orders']]);
        $this->assertSame('2026-01-12', $weeks['timeline'][1]['from']);
        $this->assertSame('2026-03-04', end($weeks['timeline'])['to']);
        $this->assertSame(4, array_sum(array_column($weeks['timeline'], 'orders')));

        $months = $this->getJson('/api/v1/admin/reports?from=2026-01-07&to=2026-12-31')->assertJsonPath('data.unit', 'month')->json('data');
        $this->assertCount(12, $months['timeline']);
        $this->assertSame(5, array_sum(array_column($months['timeline'], 'orders')));
        $this->assertEquals(-50, array_sum(array_column($months['timeline'], 'profit')));
        $this->assertSame('-50.00', $months['summary']['profit']['value']);
    }

    public function test_days_follow_moroccan_time(): void
    {
        // Morocco was one hour ahead of UTC, so this is already the 10th there.
        $this->order('2025-06-09 23:30:00', OrderStatus::New);

        $this->getJson('/api/v1/admin/reports?from=2025-06-09&to=2025-06-10')
            ->assertJsonPath('data.timeline.0.orders', 0)->assertJsonPath('data.timeline.1.orders', 1);
    }

    public function test_empty_and_wrong_periods(): void
    {
        $this->getJson('/api/v1/admin/reports?from=2020-01-01&to=2020-01-01')->assertOk()
            ->assertJsonPath('data.summary.average_order', ['value' => null, 'previous' => null, 'change' => null])
            ->assertJsonPath('data.steps.0.rate', null)->assertJsonPath('data.items', [])->assertJsonPath('data.cities', []);
        $this->getJson('/api/v1/admin/reports')->assertJsonValidationErrors(['from', 'to']);
        $this->getJson('/api/v1/admin/reports?from=abc&to=2026-01-01')->assertJsonValidationErrors('from');
        $this->getJson('/api/v1/admin/reports?from=2026-01-02&to=2026-01-01')->assertJsonValidationErrors('to');
        $this->getJson('/api/v1/admin/reports?from=2023-01-01&to=2025-12-31')->assertOk();
        $this->getJson('/api/v1/admin/reports?from=2023-01-01&to=2026-01-01')->assertJsonValidationErrors('to');
    }

    public function test_export(): void
    {
        $url = '/api/v1/admin/reports/export?from=2026-12-10&to=2026-12-10';
        $this->order('2026-12-10 12:00:00', OrderStatus::Refused, [OrderStatus::Shipped]);

        $csv = $this->withHeader('Accept-Language', 'fr')->get("{$url}&table=timeline")->assertOk()->streamedContent();
        $this->assertStringContainsString('Chiffre d’affaires', $csv);
        // A loss stays a number in Excel.
        $this->assertStringContainsString('2026-12-10;2026-12-10;1;0;0,00;-25,00', $csv);
        $this->assertStringContainsString($this->city->name_fr, $this->get("{$url}&table=cities")->streamedContent());
        $this->get("{$url}&table=items")->assertOk();
        $this->getJson("{$url}&table=customers")->assertJsonValidationErrors('table');
    }

    public function test_only_admins_see_reports(): void
    {
        $url = '/api/v1/admin/reports?from=2026-12-10&to=2026-12-10';
        $this->actingAs(User::factory()->create(), 'web')->getJson($url)->assertForbidden();
        $this->getJson('/api/v1/admin/reports/export?from=2026-12-10&to=2026-12-10&table=items')->assertForbidden();
    }
}
