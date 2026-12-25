<?php

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public view for someone who knows the number and the phone: never the name, phone,
 * address, costs, or the notes and names of admins in the history.
 *
 * @mixin Order
 */
class TrackedOrderResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            ...(new OrderResource($this->resource))->toArray($request),
            'history' => $this->statusHistory->map(fn ($step) => [
                'status' => $step->status,
                'at' => $step->created_at,
            ]),
        ];
    }
}
