<?php

namespace App\Http\Resources\Admin;

use App\Models\AdSpend;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin AdSpend
 */
class AdminAdSpendResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'date' => $this->date->format('Y-m-d'),
            'platform' => $this->platform,
            'amount' => $this->amount,
        ];
    }
}
