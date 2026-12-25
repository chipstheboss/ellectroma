<?php

namespace App\Http\Resources\Admin;

use App\Models\Order;
use App\Services\ReviewService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
class AdminOrderResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'customer_name' => $this->customer_name,
            'phone' => $this->phone,
            'city' => ['id' => $this->city->id, 'name_ar' => $this->city->name_ar, 'name_fr' => $this->city->name_fr],
            'address' => $this->address,
            'subtotal' => $this->subtotal,
            'delivery_fee' => $this->delivery_fee,
            'delivery_cost' => $this->delivery_cost,
            'total' => $this->total,
            'status' => $this->status,
            'next_statuses' => $this->status->next(),
            'city_editable' => $this->status->isBeforeShipping(),
            'notes' => $this->notes,
            'stock_restored' => $this->stock_restored_at !== null,
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'product_id' => $item->product_id,
                'pack_id' => $item->pack_id,
                'name' => $item->name,
                'unit_price' => $item->unit_price,
                'unit_cost' => $item->unit_cost,
                'quantity' => $item->quantity,
            ])),
            'status_history' => $this->whenLoaded('statusHistory', fn () => $this->statusHistory->map(fn ($entry) => [
                'status' => $entry->status,
                'note' => $entry->note,
                'user' => $entry->user?->name,
                'created_at' => $entry->created_at,
            ])),
            // Only with the details of one order: the list does not need it.
            'reviewable_products' => $this->whenLoaded('items', fn () => ReviewService::reviewable($this->resource)
                ->map(fn ($product) => ['id' => $product->id, 'name_ar' => $product->name_ar, 'name_fr' => $product->name_fr])),
            'created_at' => $this->created_at,
        ];
    }
}
