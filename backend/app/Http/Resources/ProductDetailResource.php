<?php

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public view: never add cost_price or the stock count here.
 *
 * @mixin Product
 */
class ProductDetailResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $locale = app()->getLocale();

        return [
            ...(new ProductResource($this->resource))->toArray($request),
            'description' => $this->{"description_{$locale}"},
            'box_contents' => $this->{"box_contents_{$locale}"},
            'specs' => array_map(fn (array $spec) => [
                'label' => $spec["label_{$locale}"],
                'value' => $spec["value_{$locale}"],
            ], $this->specs),
            'warranty_months' => $this->warranty_months,
            'reviews_count' => $this->approved_reviews_count,
            // Null until there is a real approved review.
            'rating_average' => $this->approved_rating === null ? null : round((float) $this->approved_rating, 1),
        ];
    }
}
