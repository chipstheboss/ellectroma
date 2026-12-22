<?php

namespace App\Http\Resources;

use App\Models\Product;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public view: never add cost_price or the stock count here.
 *
 * @mixin Product
 */
class ProductResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $locale = app()->getLocale();

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->{"name_{$locale}"},
            'category' => new CategoryResource($this->whenLoaded('category')),
            'price' => $this->price,
            'old_price' => $this->old_price,
            'in_stock' => $this->stock > 0,
            'images' => $this->whenLoaded('images', fn () => $this->images->map(fn ($image) => [
                'url' => ImageService::url($image->path),
                'small_url' => ImageService::smallUrl($image->path),
                'alt' => $image->{"alt_{$locale}"} ?? $this->{"name_{$locale}"},
            ])),
        ];
    }
}
