<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Database\Factories\PackFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name_ar', 'name_fr', 'name_en', 'slug', 'description_ar', 'description_fr', 'description_en', 'image', 'price', 'old_price', 'active'])]
class Pack extends Model
{
    /** @use HasFactory<PackFactory> */
    use HasFactory;

    use HasTranslations;

    protected $attributes = [
        'active' => false,
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'old_price' => 'decimal:2',
            'active' => 'boolean',
        ];
    }

    /** How many of this pack the current stock allows. */
    public function availableQuantity(): int
    {
        return (int) $this->items->min(fn (PackItem $item) => intdiv($item->product->stock, $item->quantity));
    }

    /** @return HasMany<PackItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(PackItem::class);
    }
}
