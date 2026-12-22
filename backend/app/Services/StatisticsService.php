<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\AdSpend;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStockLine;
use App\Support\Money;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

class StatisticsService
{
    private const BEST = 5;

    /**
     * Figures for orders placed between two dates, Moroccan time, both included.
     *
     * @return array<string, mixed>
     */
    public function between(string $from, string $to): array
    {
        $range = [
            Carbon::parse($from, 'Africa/Casablanca')->startOfDay()->utc(),
            Carbon::parse($to, 'Africa/Casablanca')->endOfDay()->utc(),
        ];
        $orders = fn () => Order::query()->whereBetween('created_at', $range);
        $delivered = fn () => $orders()->where('status', OrderStatus::Delivered);

        $counts = $orders()->toBase()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $byStatus = [];
        foreach (OrderStatus::cases() as $status) {
            $byStatus[$status->value] = (int) ($counts[$status->value] ?? 0);
        }
        $total = array_sum($byStatus);

        $reached = fn (OrderStatus $status) => $orders()
            ->whereHas('statusHistory', fn ($q) => $q->where('status', $status));
        $confirmed = $reached(OrderStatus::Confirmed)->count();
        // Every order that left "new" was either confirmed or refused.
        $answered = $total - $byStatus['new'];
        // Orders the courier took and that are no longer on the way.
        $finished = fn () => $reached(OrderStatus::Shipped)
            ->whereIn('status', [OrderStatus::Delivered, OrderStatus::Refused, OrderStatus::Returned]);

        $revenue = Money::cents($delivered()->sum('total'));
        $productCost = Money::cents(OrderItem::whereIn('order_id', $delivered()->select('id'))
            ->toBase()->selectRaw('sum(unit_cost * quantity) as total')->value('total'));
        // The courier is paid for every finished order that was shipped, even if refused.
        $deliveryCost = Money::cents($finished()->sum('delivery_cost'));
        $adSpend = Money::cents(AdSpend::whereDate('date', '>=', $from)->whereDate('date', '<=', $to)->sum('amount'));

        return [
            'from' => $from,
            'to' => $to,
            'orders_total' => $total,
            'orders_by_status' => $byStatus,
            'confirmation_rate' => $this->percent($confirmed, $answered),
            'delivery_rate' => $this->percent($byStatus['delivered'], $finished()->count()),
            'revenue' => Money::decimal($revenue),
            'product_cost' => Money::decimal($productCost),
            'delivery_cost' => Money::decimal($deliveryCost),
            'ad_spend' => Money::decimal($adSpend),
            'profit' => Money::decimal($revenue - $productCost - $deliveryCost - $adSpend),
            'best_products' => $this->bestProducts($delivered()),
            'best_cities' => $this->bestCities($delivered()),
        ];
    }

    private function percent(int $part, int $whole): ?float
    {
        return $whole === 0 ? null : round($part / $whole * 100, 1);
    }

    /**
     * Units delivered, including units sold inside packs.
     *
     * @param  Builder<Order>  $delivered
     * @return list<array<string, mixed>>
     */
    private function bestProducts(Builder $delivered): array
    {
        return OrderStockLine::with('product')->whereIn('order_id', $delivered->select('id'))
            ->selectRaw('product_id, sum(quantity) as units')
            ->groupBy('product_id')->orderByDesc('units')->orderBy('product_id')->limit(self::BEST)->get()
            ->map(fn (OrderStockLine $line) => [
                'id' => $line->product_id,
                'name_ar' => $line->product->name_ar,
                'name_fr' => $line->product->name_fr,
                'units' => (int) $line->getAttribute('units'),
            ])->all();
    }

    /**
     * @param  Builder<Order>  $delivered
     * @return list<array<string, mixed>>
     */
    private function bestCities(Builder $delivered): array
    {
        return $delivered->with('city')
            ->selectRaw('city_id, count(*) as delivered_orders, sum(total) as revenue')
            ->groupBy('city_id')->orderByDesc('revenue')->orderBy('city_id')->limit(self::BEST)->get()
            ->map(fn (Order $row) => [
                'id' => $row->city_id,
                'name_ar' => $row->city->name_ar,
                'name_fr' => $row->city->name_fr,
                'orders' => (int) $row->getAttribute('delivered_orders'),
                'revenue' => Money::decimal(Money::cents($row->getAttribute('revenue'))),
            ])->all();
    }
}
