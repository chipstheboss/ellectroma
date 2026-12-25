<?php

namespace App\Http\Resources\Admin;

use App\Models\Pack;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Pack
 */
class AdminPackResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name_ar' => $this->name_ar,
            'name_fr' => $this->name_fr,
            'name_en' => $this->name_en,
            'slug' => $this->slug,
            'description_ar' => $this->description_ar,
            'description_fr' => $this->description_fr,
            'description_en' => $this->description_en,
            'image' => ImageService::url($this->image),
            'price' => $this->price,
            'old_price' => $this->old_price,
            'active' => $this->active,
            'available_quantity' => $this->availableQuantity(),
            'items' => $this->items->map(fn ($item) => [
                'product_id' => $item->product_id,
                'name_ar' => $item->product->name_ar,
                'name_fr' => $item->product->name_fr,
                'quantity' => $item->quantity,
            ]),
        ];
    }
}
