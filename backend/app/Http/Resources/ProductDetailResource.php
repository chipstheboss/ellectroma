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
            'description' => $this->translated('description'),
            'box_contents' => $this->translated('box_contents'),
            // A line without its text in this language is left out.
            'specs' => collect($this->specs)
                ->filter(fn (array $spec) => isset($spec["label_{$locale}"], $spec["value_{$locale}"]))
                ->map(fn (array $spec) => ['label' => $spec["label_{$locale}"], 'value' => $spec["value_{$locale}"]])
                ->values()->all(),
            'warranty_months' => $this->warranty_months,
            'reviews_count' => $this->approved_reviews_count,
            // Null until there is a real approved review.
            'rating_average' => $this->approved_rating === null ? null : round((float) $this->approved_rating, 1),
        ];
    }
}
