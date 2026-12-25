<?php

namespace App\Http\Resources\Admin;

use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Review
 */
class AdminReviewResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customer_name' => $this->customer_name,
            'rating' => $this->rating,
            'comment' => $this->comment,
            'from_store' => $this->from_store,
            'approved' => $this->approved,
            'hidden_reason' => $this->hidden_reason,
            'product' => ['id' => $this->product->id, 'name_ar' => $this->product->name_ar, 'name_fr' => $this->product->name_fr],
            'order_number' => $this->order->number,
            'created_at' => $this->created_at,
        ];
    }
}
