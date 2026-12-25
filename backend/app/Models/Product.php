<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['category_id', 'name_ar', 'name_fr', 'name_en', 'slug', 'description_ar', 'description_fr', 'description_en', 'box_contents_ar', 'box_contents_fr', 'box_contents_en', 'specs', 'uses', 'warranty_months', 'price', 'old_price', 'cost_price', 'stock', 'active'])]
#[Hidden(['cost_price'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    use HasTranslations;

    protected $attributes = [
        'specs' => '[]',
        'uses' => '[]',
        'stock' => 0,
        'active' => false,
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'specs' => 'array',
            'uses' => 'array',
            'warranty_months' => 'integer',
            'price' => 'decimal:2',
            'old_price' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'stock' => 'integer',
            'active' => 'boolean',
        ];
    }

    /** Hidden products are not on sale, so they never need a warning. */
    public function isLowStock(): bool
    {
        return $this->active && $this->stock <= config('store.low_stock');
    }

    /**
     * The same rule as isLowStock().
     *
     * @param  Builder<Product>  $query
     */
    public function scopeLowStock(Builder $query): void
    {
        $query->where('active', true)->where('stock', '<=', config('store.low_stock'));
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** @return HasMany<ProductImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('position');
    }

    /** @return HasMany<PackItem, $this> */
    public function packItems(): HasMany
    {
        return $this->hasMany(PackItem::class);
    }

    /** @return HasMany<OrderStockLine, $this> */
    public function stockLines(): HasMany
    {
        return $this->hasMany(OrderStockLine::class);
    }

    /** @return HasMany<Review, $this> */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}
