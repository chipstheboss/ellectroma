<?php

namespace App\Services;

use App\Models\Order;
use App\Support\Csv;
use Illuminate\Database\Eloquent\Builder;

/** Writes orders as CSV that Excel opens directly with French or Moroccan settings. */
class OrderExportService
{
    private const COLUMNS = [
        'number', 'date', 'status', 'customer_name', 'phone', 'city', 'address',
        'items', 'subtotal', 'delivery_fee', 'total', 'notes',
    ];

    /**
     * Product and courier costs are left out, because this file may be given to a courier.
     *
     * @param  Builder<Order>  $orders
     * @param  resource  $output
     */
    public function write(Builder $orders, $output): void
    {
        $csv = new Csv($output);
        $csv->line(array_map(fn ($column) => __("export.columns.{$column}"), self::COLUMNS));

        foreach ($orders->with(['city', 'items'])->lazyByIdDesc(500) as $order) {
            $csv->line([
                $order->number,
                $order->created_at->timezone('Africa/Casablanca')->format('Y-m-d H:i'),
                __("export.status.{$order->status->value}"),
                $order->customer_name,
                // 06 12 34 56 78: with spaces, Excel keeps the first zero.
                trim(chunk_split('0'.substr($order->phone, 4), 2, ' ')),
                $order->city->translated('name'),
                $order->address,
                $order->items->map(fn ($item) => "{$item->quantity} x {$item->name}")->implode(' + '),
                Csv::number($order->subtotal),
                Csv::number($order->delivery_fee),
                Csv::number($order->total),
                $order->notes,
            ]);
        }
    }
}
