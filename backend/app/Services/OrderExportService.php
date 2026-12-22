<?php

namespace App\Services;

use App\Models\Order;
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
        // Tells Excel the file is UTF-8, otherwise Arabic is unreadable.
        fwrite($output, "\xEF\xBB\xBF");
        $this->line($output, array_map(fn ($column) => __("export.columns.{$column}"), self::COLUMNS));

        $locale = app()->getLocale();
        foreach ($orders->with(['city', 'items'])->lazyByIdDesc(500) as $order) {
            $this->line($output, [
                $order->number,
                $order->created_at->timezone('Africa/Casablanca')->format('Y-m-d H:i'),
                __("export.status.{$order->status->value}"),
                $order->customer_name,
                // 06 12 34 56 78: with spaces, Excel keeps the first zero.
                trim(chunk_split('0'.substr($order->phone, 4), 2, ' ')),
                $order->city->{"name_{$locale}"},
                $order->address,
                $order->items->map(fn ($item) => "{$item->quantity} x {$item->name}")->implode(' + '),
                $this->amount($order->subtotal),
                $this->amount($order->delivery_fee),
                $this->amount($order->total),
                $order->notes,
            ]);
        }
    }

    /**
     * @param  resource  $output
     * @param  list<string|null>  $values
     */
    private function line($output, array $values): void
    {
        // Customers type some of these values. A quote stops Excel from running one as a formula.
        $values = array_map(fn ($value) => preg_match('/^\s*[=+\-@]/', (string) $value) ? "'{$value}" : (string) $value, $values);

        fputcsv($output, $values, ';', '"', '');
    }

    private function amount(string $amount): string
    {
        return str_replace('.', ',', $amount);
    }
}
