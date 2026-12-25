<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\AdSpend;
use App\Models\City;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStockLine;
use App\Models\Pack;
use App\Models\Product;
use App\Support\Money;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class StatisticsService
{
    private const BEST = 5;

    private const ZONE = 'Africa/Casablanca';

    private const FINISHED = [OrderStatus::Delivered, OrderStatus::Refused, OrderStatus::Returned];

    /**
     * Figures for orders placed between two dates, Moroccan time, both included.
     *
     * @return array<string, mixed>
     */
    public function between(string $from, string $to): array
    {
        $delivered = fn () => $this->orders($from, $to)->where('status', OrderStatus::Delivered);

        return [
            ...$this->totals($from, $to),
            'best_products' => $this->bestProducts($delivered()),
            'best_cities' => $this->bestCities($delivered()),
        ];
    }

    /**
     * Sales report for orders placed between two dates, compared with the same
     * number of days just before.
     *
     * @return array<string, mixed>
     */
    public function report(string $from, string $to): array
    {
        $days = (int) Carbon::parse($from)->diffInDays(Carbon::parse($to)) + 1;
        $previousFrom = Carbon::parse($from)->subDays($days)->toDateString();
        $previousTo = Carbon::parse($from)->subDay()->toDateString();

        $totals = $this->totals($from, $to);
        $status = $totals['orders_by_status'];
        $items = $this->soldItems($from, $to);

        return [
            'from' => $from,
            'to' => $to,
            'previous_from' => $previousFrom,
            'previous_to' => $previousTo,
            // Their result is not known yet, so the figures of recent days can still rise.
            'orders_open' => $status['new'] + $status['confirmed'] + $status['shipped'] + $status['out_for_delivery'],
            'summary' => $this->compare($this->figures($totals), $this->figures($this->totals($previousFrom, $previousTo))),
            ...$this->breakdown($from, $to, $days),
            'items' => array_map(fn (array $item) => Arr::except($item, 'category'), $items),
            'categories' => $this->byCategory($items),
        ];
    }

    /** @return Builder<Order> */
    private function orders(string $from, string $to): Builder
    {
        return Order::query()->whereBetween('created_at', [
            Carbon::parse($from, self::ZONE)->startOfDay()->utc(),
            Carbon::parse($to, self::ZONE)->endOfDay()->utc(),
        ]);
    }

    /** @return Builder<AdSpend> */
    private function adSpend(string $from, string $to): Builder
    {
        return AdSpend::whereDate('date', '>=', $from)->whereDate('date', '<=', $to);
    }

    /** @return array<string, mixed> */
    private function totals(string $from, string $to): array
    {
        $orders = fn () => $this->orders($from, $to);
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
            ->whereIn('status', self::FINISHED);

        $revenue = Money::cents($delivered()->sum('total'));
        $productCost = Money::cents(OrderItem::whereIn('order_id', $delivered()->select('id'))
            ->toBase()->selectRaw('sum(unit_cost * quantity) as total')->value('total'));
        // The courier is paid for every finished order that was shipped, even if refused.
        $deliveryCost = Money::cents($finished()->sum('delivery_cost'));
        $adSpend = Money::cents($this->adSpend($from, $to)->sum('amount'));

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
        ];
    }

    /**
     * The figures compared between two periods. Amounts are texts, counts are
     * whole numbers and rates are percentages.
     *
     * @param  array<string, mixed>  $totals
     * @return array<string, array{0: 'money'|'count'|'rate', 1: string|int|float|null}>
     */
    private function figures(array $totals): array
    {
        $delivered = $totals['orders_by_status']['delivered'];
        $each = fn (string $amount) => $delivered === 0 ? null : Money::decimal((int) round(Money::cents($amount) / $delivered));

        return [
            'revenue' => ['money', $totals['revenue']],
            'profit' => ['money', $totals['profit']],
            'orders' => ['count', $totals['orders_total']],
            'delivered' => ['count', $delivered],
            'average_order' => ['money', $each($totals['revenue'])],
            'profit_margin' => ['rate', $this->percent(Money::cents($totals['profit']), Money::cents($totals['revenue']))],
            'confirmation_rate' => ['rate', $totals['confirmation_rate']],
            'delivery_rate' => ['rate', $totals['delivery_rate']],
            'ad_spend' => ['money', $totals['ad_spend']],
            'ad_cost_per_delivery' => ['money', $each($totals['ad_spend'])],
        ];
    }

    /**
     * Rates change in points, everything else in percent. A percentage of zero
     * or of a loss means nothing, so it is left empty.
     *
     * @param  array<string, array{0: string, 1: string|int|float|null}>  $current
     * @param  array<string, array{0: string, 1: string|int|float|null}>  $previous
     * @return array<string, array{value: string|int|float|null, previous: string|int|float|null, change: float|null}>
     */
    private function compare(array $current, array $previous): array
    {
        $result = [];
        foreach ($current as $name => [$type, $value]) {
            $before = $previous[$name][1];
            $change = match (true) {
                $value === null, $before === null => null,
                $type === 'rate' => round($value - $before, 1),
                (float) $before <= 0 => null,
                default => round(((float) $value - (float) $before) / (float) $before * 100, 1),
            };
            $result[$name] = ['value' => $value, 'previous' => $before, 'change' => $change];
        }

        return $result;
    }

    /**
     * Reads each order once and adds it to its dates, weekday, city and steps.
     *
     * @return array<string, mixed>
     */
    private function breakdown(string $from, string $to, int $days): array
    {
        $unit = match (true) {
            $days <= 31 => 'day',
            $days <= 183 => 'week',
            default => 'month',
        };
        $timeline = $this->emptyTimeline($from, $to, $unit);
        $weekdays = array_fill(1, 7, 0);
        $steps = ['placed' => 0, 'confirmed' => 0, 'shipped' => 0, 'delivered' => 0];
        $cities = [];

        $orders = $this->orders($from, $to)
            ->select(['id', 'city_id', 'status', 'total', 'delivery_cost', 'created_at'])
            ->addSelect(['product_cost' => OrderItem::query()->selectRaw('sum(unit_cost * quantity)')->whereColumn('order_id', 'orders.id')])
            ->withExists([
                'statusHistory as was_confirmed' => fn ($query) => $query->where('status', OrderStatus::Confirmed),
                'statusHistory as was_shipped' => fn ($query) => $query->where('status', OrderStatus::Shipped),
            ]);

        foreach ($orders->lazyById(1000) as $order) {
            $placed = $order->created_at->timezone(self::ZONE);
            $delivered = $order->status === OrderStatus::Delivered;
            $shipped = (bool) $order->getAttribute('was_shipped');
            $finished = $shipped && in_array($order->status, self::FINISHED, true);
            $revenue = $delivered ? Money::cents($order->total) : 0;

            $row = &$timeline[$this->bucket($placed->toDateString(), $from, $unit)];
            $row['orders']++;
            $row['delivered'] += (int) $delivered;
            $row['revenue'] += $revenue;
            $row['profit'] += $revenue
                - ($delivered ? Money::cents($order->getAttribute('product_cost')) : 0)
                - ($finished ? Money::cents($order->delivery_cost) : 0);
            unset($row);

            $weekdays[$placed->dayOfWeekIso]++;

            $steps['placed']++;
            $steps['confirmed'] += (int) $order->getAttribute('was_confirmed');
            $steps['shipped'] += (int) $shipped;
            $steps['delivered'] += (int) $delivered;

            $cities[$order->city_id] ??= ['orders' => 0, 'delivered' => 0, 'finished' => 0, 'revenue' => 0];
            $cities[$order->city_id]['orders']++;
            $cities[$order->city_id]['delivered'] += (int) $delivered;
            $cities[$order->city_id]['finished'] += (int) $finished;
            $cities[$order->city_id]['revenue'] += $revenue;
        }

        foreach ($this->adSpend($from, $to)->get() as $spend) {
            $timeline[$this->bucket($spend->date->toDateString(), $from, $unit)]['profit'] -= Money::cents($spend->amount);
        }

        return [
            'unit' => $unit,
            'timeline' => array_map(fn (array $row) => [
                ...$row,
                'revenue' => Money::decimal($row['revenue']),
                'profit' => Money::decimal($row['profit']),
            ], array_values($timeline)),
            'weekdays' => array_map(
                fn (int $day, int $count) => ['day' => $day, 'orders' => $count],
                array_keys($weekdays),
                $weekdays,
            ),
            'steps' => array_map(fn (string $step, int $count) => [
                'step' => $step,
                'orders' => $count,
                'rate' => $this->percent($count, $steps['placed']),
            ], array_keys($steps), $steps),
            'cities' => $this->cityRows($cities),
        ];
    }

    /**
     * Every day, week or month of the period, so a gap shows as zero.
     *
     * @return array<string, array{from: string, to: string, orders: int, delivered: int, revenue: int, profit: int}>
     */
    private function emptyTimeline(string $from, string $to, string $unit): array
    {
        $timeline = [];
        for ($start = $from; $start <= $to; $start = $next) {
            $date = Carbon::parse($start);
            $next = match ($unit) {
                'day' => $date->addDay(),
                'week' => $date->startOfWeek(Carbon::MONDAY)->addWeek(),
                default => $date->startOfMonth()->addMonth(),
            };
            $end = $next->copy()->subDay()->toDateString();
            $next = $next->toDateString();
            $timeline[$start] = [
                'from' => $start, 'to' => min($end, $to),
                'orders' => 0, 'delivered' => 0, 'revenue' => 0, 'profit' => 0,
            ];
        }

        return $timeline;
    }

    /** The first date of the day, week or month a date belongs to, never before the period. */
    private function bucket(string $date, string $from, string $unit): string
    {
        $start = match ($unit) {
            'day' => $date,
            'week' => Carbon::parse($date)->startOfWeek(Carbon::MONDAY)->toDateString(),
            default => Carbon::parse($date)->startOfMonth()->toDateString(),
        };

        return max($start, $from);
    }

    /**
     * @param  array<int, array{orders: int, delivered: int, finished: int, revenue: int}>  $cities
     * @return list<array<string, mixed>>
     */
    private function cityRows(array $cities): array
    {
        return City::findMany(array_keys($cities))
            ->sortBy(fn (City $city) => [-$cities[$city->id]['revenue'], -$cities[$city->id]['orders'], $city->id])
            ->map(fn (City $city) => [
                'id' => $city->id,
                'name_fr' => $city->name_fr,
                'orders' => $cities[$city->id]['orders'],
                'delivered' => $cities[$city->id]['delivered'],
                'delivery_rate' => $this->percent($cities[$city->id]['delivered'], $cities[$city->id]['finished']),
                'revenue' => Money::decimal($cities[$city->id]['revenue']),
            ])->values()->all();
    }

    /**
     * Products and packs as they were sold, in delivered orders. Delivery fees are not included.
     *
     * @return list<array<string, mixed>>
     */
    private function soldItems(string $from, string $to): array
    {
        $rows = OrderItem::query()
            ->whereIn('order_id', $this->orders($from, $to)->where('status', OrderStatus::Delivered)->select('id'))
            ->selectRaw('product_id, pack_id, sum(quantity) as units, sum(unit_price * quantity) as sales, sum(unit_cost * quantity) as cost')
            ->groupBy('product_id', 'pack_id')->toBase()->get();
        $products = Product::with('category')->findMany($rows->pluck('product_id')->filter())->keyBy('id');
        $packs = Pack::findMany($rows->pluck('pack_id')->filter())->keyBy('id');

        return $rows->map(function (object $row) use ($products, $packs) {
            $item = $row->product_id === null ? $packs[$row->pack_id] : $products[$row->product_id];

            return [
                'type' => $row->product_id === null ? 'pack' : 'product',
                'id' => $item->id,
                'name_fr' => $item->name_fr,
                'units' => (int) $row->units,
                ...$this->margin(Money::cents($row->sales), Money::cents($row->cost)),
                'category' => $item instanceof Product ? $item->category : null,
            ];
        })->sortBy(fn (array $item) => [-Money::cents($item['sales']), $item['type'], $item['id']])->values()->all();
    }

    /** @return array{sales: string, cost: string, margin: string, margin_rate: float|null} */
    private function margin(int $sales, int $cost): array
    {
        return [
            'sales' => Money::decimal($sales),
            'cost' => Money::decimal($cost),
            'margin' => Money::decimal($sales - $cost),
            'margin_rate' => $this->percent($sales - $cost, $sales),
        ];
    }

    /**
     * Packs mix categories, so they form their own group, without a category.
     *
     * @param  list<array<string, mixed>>  $items
     * @return list<array<string, mixed>>
     */
    private function byCategory(array $items): array
    {
        return collect($items)->groupBy(fn (array $item) => $item['category']->id ?? 0)
            ->map(fn (Collection $group) => [
                'id' => $group[0]['category']?->id,
                'name_fr' => $group[0]['category']?->name_fr,
                'units' => $group->sum('units'),
                ...$this->margin(
                    $group->sum(fn (array $item) => Money::cents($item['sales'])),
                    $group->sum(fn (array $item) => Money::cents($item['cost'])),
                ),
            ])->sortBy(fn (array $row) => [-Money::cents($row['sales']), $row['id'] ?? 0])->values()->all();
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
                'name_fr' => $row->city->name_fr,
                'orders' => (int) $row->getAttribute('delivered_orders'),
                'revenue' => Money::decimal(Money::cents($row->getAttribute('revenue'))),
            ])->all();
    }
}
