<?php

namespace App\Http\Resources;

use App\Models\Pack;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public view: never add costs here.
 *
 * @mixin Pack
 */
class PackResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $locale = app()->getLocale();

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->{"name_{$locale}"},
            'description' => $this->{"description_{$locale}"},
            'image' => ImageService::url($this->image),
            'small_image' => ImageService::smallUrl($this->image),
            'price' => $this->price,
            'old_price' => $this->old_price,
            'in_stock' => $this->availableQuantity() > 0,
            'items' => $this->items->map(fn ($item) => [
                'slug' => $item->product->slug,
                'name' => $item->product->{"name_{$locale}"},
                'quantity' => $item->quantity,
            ]),
        ];
    }
}
