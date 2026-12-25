<?php

namespace App\Http\Resources\Admin;

use App\Models\Category;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Category
 */
class AdminCategoryResource extends JsonResource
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
            'image' => ImageService::url($this->image),
            'position' => $this->position,
            'products_count' => $this->whenCounted('products'),
        ];
    }
}
