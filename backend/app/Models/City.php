<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Database\Factories\CityFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name_ar', 'name_fr', 'name_en', 'delivery_fee', 'delivery_cost', 'active'])]
#[Hidden(['delivery_cost'])]
class City extends Model
{
    /** @use HasFactory<CityFactory> */
    use HasFactory;

    use HasTranslations;

    protected $attributes = [
        'active' => true,
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'delivery_fee' => 'decimal:2',
            'delivery_cost' => 'decimal:2',
            'active' => 'boolean',
        ];
    }

    /** @return HasMany<Order, $this> */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
