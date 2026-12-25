<?php

namespace App\Http\Resources\Admin;

use App\Models\ProductImage;
use App\Services\ImageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProductImage
 */
class AdminProductImageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'url' => ImageService::url($this->path),
            'alt_ar' => $this->alt_ar,
            'alt_fr' => $this->alt_fr,
            'alt_en' => $this->alt_en,
            'position' => $this->position,
        ];
    }
}
