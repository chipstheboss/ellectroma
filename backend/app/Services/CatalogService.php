<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Pack;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CatalogService
{
    /**
     * @param  Builder<Product>  $query
     * @param  array<string, mixed>  $filters
     * @return Builder<Product>
     */
    public function filterProducts(Builder $query, array $filters): Builder
    {
        $name = 'name_'.app()->getLocale();

        $query
            ->when($filters['category'] ?? null, fn ($q, $slug) => $q->whereRelation('category', 'slug', $slug))
            ->when($filters['q'] ?? null, function ($q, $term) {
                $like = '%'.addcslashes($term, '\\%_').'%';
                $q->where(fn ($q) => $q->whereLike('name_ar', $like)->orWhereLike('name_fr', $like));
            })
            ->when(isset($filters['min_price']), fn ($q) => $q->where('price', '>=', $filters['min_price']))
            ->when(isset($filters['max_price']), fn ($q) => $q->where('price', '<=', $filters['max_price']))
            ->when($filters['in_stock'] ?? false, fn ($q) => $q->where('stock', '>', 0));

        match ($filters['sort'] ?? 'newest') {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'name' => $query->orderBy($name),
            'stock' => $query->orderBy('stock'),
            'best_selling' => $this->orderBySales($query),
            default => $query->orderByDesc('created_at'),
        };

        return $query->orderByDesc('id');
    }

    /**
     * Real sales only: products never sold are left out, and so are refused or returned orders.
     *
     * @param  Builder<Product>  $query
     */
    private function orderBySales(Builder $query): void
    {
        $sold = fn ($lines) => $lines->whereHas('order', fn ($order) => $order
            ->whereNotIn('status', [OrderStatus::Refused, OrderStatus::Returned]));

        $query->whereHas('stockLines', $sold)
            ->withSum(['stockLines as units_sold' => $sold], 'quantity')
            ->orderByDesc('units_sold');
    }

    /** Add or remove stock relative to its current value, so orders placed meanwhile still count. */
    public function adjustStock(Product $product, int $change): Product
    {
        return DB::transaction(function () use ($product, $change) {
            $product = Product::whereKey($product->id)->lockForUpdate()->firstOrFail();

            if ($product->stock + $change < 0) {
                throw ValidationException::withMessages(['change' => __('api.stock_negative')]);
            }

            $product->increment('stock', $change);

            return $product;
        });
    }

    /** @param array<string, mixed> $data */
    public function savePack(Pack $pack, array $data): Pack
    {
        return DB::transaction(function () use ($pack, $data) {
            if ($pack->exists) {
                // Orders lock the pack too, so none can read it half changed.
                Pack::whereKey($pack->id)->lockForUpdate()->firstOrFail();
            }

            $pack->fill(collect($data)->except('items')->all())->save();

            if (isset($data['items'])) {
                $pack->items()->delete();
                $pack->items()->createMany($data['items']);
            }

            return $pack->load('items.product');
        });
    }
}
