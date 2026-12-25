<?php

namespace App\Http\Resources\Admin;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class AdminProductResource extends JsonResource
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
            'category_id' => $this->category_id,
            'description_ar' => $this->description_ar,
            'description_fr' => $this->description_fr,
            'description_en' => $this->description_en,
            'box_contents_ar' => $this->box_contents_ar,
            'box_contents_fr' => $this->box_contents_fr,
            'box_contents_en' => $this->box_contents_en,
            'specs' => $this->specs,
            'uses' => $this->uses,
            'warranty_months' => $this->warranty_months,
            'price' => $this->price,
            'old_price' => $this->old_price,
            'cost_price' => $this->cost_price,
            'stock' => $this->stock,
            'low_stock' => $this->isLowStock(),
            'active' => $this->active,
            'images' => AdminProductImageResource::collection($this->whenLoaded('images')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
