<?php

namespace App\Http\Resources\Admin;

use App\Models\City;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin City
 */
class AdminCityResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name_ar' => $this->name_ar,
            'name_fr' => $this->name_fr,
            'name_en' => $this->name_en,
            'delivery_fee' => $this->delivery_fee,
            'delivery_cost' => $this->delivery_cost,
            'active' => $this->active,
        ];
    }
}
