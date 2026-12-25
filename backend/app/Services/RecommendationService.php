<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\ProductUse;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\PackResource;
use App\Http\Resources\ProductResource;
use App\Models\OrderStockLine;
use App\Models\Pack;
use App\Models\PackItem;
use App\Models\Product;
use App\Support\Money;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/** Chooses what to suggest beside a cart or in the guide, from real orders, packs and product details only. */
class RecommendationService
{
    /** Fewer orders than this could be a coincidence, so nothing is called "bought together". */
    public const MIN_ORDERS = 3;

    private const LIMIT = 6;

    /** More choices than this would not help anyone choose. */
    private const GUIDE_LIMIT = 3;

    /** Budgets are offered in round amounts of this many dirhams. */
    private const BUDGET_STEP = 50;

    /**
     * @param  list<string>  $productSlugs
     * @param  list<string>  $packSlugs
     * @return array{products: list<array{reason: string, with: string|null, product: ProductResource}>, pack_offer: array{pack: PackResource, saving: string}|null}
     */
    public function forCart(array $productSlugs, array $packSlugs): array
    {
        $packs = Pack::with('items.product')->where('active', true)->orderBy('id')->get();
        $inCart = Product::where('active', true)->whereIn('slug', $productSlugs)->get()->keyBy('id');
        $chosenPacks = $packs->whereIn('slug', $packSlugs);

        // Someone who takes a pack already has what is inside.
        $owned = $inCart->union($chosenPacks->flatMap(fn (Pack $pack) => $pack->items->pluck('product'))->keyBy('id'));

        return [
            'products' => $this->products($owned, $packs),
            'pack_offer' => $this->packOffer($inCart, $packs->diff($chosenPacks)),
        ];
    }

    /**
     * The guide: fixed rules, no guessing. Answers remove what does not fit, then the most
     * sold come first and the cheapest after them. Every answer offered next leads to a product.
     *
     * @return array{categories: list<CategoryResource>, uses: list<string>, budgets: list<int>, total: int, products: list<array{reasons: list<string>, product: ProductResource}>}
     */
    public function guide(?string $category, ?string $use, ?int $budget): array
    {
        $all = $this->available()->get();
        $inCategory = $category === null ? $all : $all->where('category.slug', $category);
        $suited = $use === null ? $inCategory : $inCategory->filter(fn (Product $product) => in_array($use, $product->uses, true));
        $matches = $suited
            ->filter(fn (Product $product) => $budget === null || (float) $product->price <= $budget)
            ->sortBy([
                fn (Product $a, Product $b) => $this->unitsSold($b) <=> $this->unitsSold($a),
                fn (Product $a, Product $b) => (float) $a->price <=> (float) $b->price,
                fn (Product $a, Product $b) => $b->id <=> $a->id,
            ])->values();

        $chosen = $matches->take(self::GUIDE_LIMIT)->load('images');
        // "Most sold" and "cheapest" need something to be compared with, and no equal.
        $most = $chosen->max($this->unitsSold(...));
        $topSeller = $most >= self::MIN_ORDERS && $chosen->filter(fn (Product $product) => $this->unitsSold($product) === $most)->count() === 1;
        $lowest = $chosen->min(fn (Product $product) => (float) $product->price);
        $oneCheapest = $chosen->filter(fn (Product $product) => (float) $product->price === $lowest)->count() === 1;

        return [
            'categories' => $all->pluck('category')->unique('id')->sortBy([['position', 'asc'], ['id', 'asc']])
                ->map(fn ($item) => new CategoryResource($item))->values()->all(),
            'uses' => array_values(array_filter(
                array_column(ProductUse::cases(), 'value'),
                fn (string $value) => $inCategory->contains(fn (Product $product) => in_array($value, $product->uses, true)),
            )),
            'budgets' => $this->budgets($suited),
            'total' => $matches->count(),
            'products' => $chosen->map(fn (Product $product) => [
                'reasons' => array_keys(array_filter([
                    'use' => $use !== null,
                    'budget' => $budget !== null,
                    'best_selling' => $chosen->count() > 1 && $topSeller && $this->unitsSold($product) === $most,
                    'cheapest' => $chosen->count() > 1 && $oneCheapest && (float) $product->price === $lowest,
                ])),
                'product' => new ProductResource($product),
            ])->all(),
        ];
    }

    /**
     * Up to three round limits taken from real prices. The highest is left out: it would hide nothing.
     *
     * @param  Collection<int, Product>  $products
     * @return list<int>
     */
    private function budgets(Collection $products): array
    {
        $limits = $products->map(fn (Product $product) => (int) ceil((float) $product->price / self::BUDGET_STEP) * self::BUDGET_STEP)
            ->unique()->sort()->values()->slice(0, -1);

        if ($limits->count() <= 3) {
            return $limits->all();
        }

        return [$limits->first(), $limits[intdiv($limits->count(), 2)], $limits->last()];
    }

    /** @return Builder<Product> */
    private function available(): Builder
    {
        return Product::with('category')
            ->withSum(['stockLines as units_sold' => fn ($lines) => $lines->whereHas('order', fn ($order) => $order
                ->whereNotIn('status', [OrderStatus::Refused, OrderStatus::Returned]))], 'quantity')
            ->where('active', true)->where('stock', '>', 0);
    }

    private function unitsSold(Product $product): int
    {
        return (int) $product->getAttribute('units_sold');
    }

    /**
     * @param  Collection<int, Product>  $owned
     * @param  Collection<int, Pack>  $packs
     * @return list<array{reason: string, with: string|null, product: ProductResource}>
     */
    private function products(Collection $owned, Collection $packs): array
    {
        $together = $this->ordersTogether($owned->keys()->all());
        $partners = $this->packPartners($owned, $packs);
        $categories = $owned->pluck('category_id')->unique();
        $budget = (float) $owned->max('price');

        $left = $this->available()->with('images')->whereNotIn('id', $owned->keys())
            ->orderByDesc('id')->limit(200)->get()
            ->map(function (Product $product) use ($together, $partners, $categories, $budget) {
                $orders = $together[$product->id] ?? 0;
                $sold = $this->unitsSold($product);

                return [
                    'product' => $product,
                    'reason' => match (true) {
                        $orders >= self::MIN_ORDERS => 'bought_together',
                        isset($partners[$product->id]) => 'same_pack',
                        default => 'other',
                    },
                    // What customers really did counts most, then what the store pairs in a pack.
                    'score' => ($orders >= self::MIN_ORDERS ? 100 + min($orders, 50) : 0)
                        + (isset($partners[$product->id]) ? 60 : 0)
                        // A second pair of headphones is rarely what is missing.
                        + ($categories->contains($product->category_id) ? 0 : 20)
                        + min($sold, 15)
                        // A small extra is easier to add than something dearer than the cart.
                        + ($budget > 0 && (float) $product->price <= $budget ? 10 : 0),
                ];
            });

        $result = [];
        while ($left->isNotEmpty() && count($result) < self::LIMIT) {
            // Each product already suggested from a category makes the next one from it less useful.
            $used = array_count_values(array_map(fn ($item) => $item['product']->category_id, $result));
            $key = $left->map(fn ($item) => $item['score'] - 15 * ($used[$item['product']->category_id] ?? 0))
                ->sortDesc()->keys()->first();
            $result[] = $left->pull($key);
        }

        return array_map(fn ($item) => [
            'reason' => $item['reason'],
            'with' => $item['reason'] === 'same_pack' ? $partners[$item['product']->id]->translated('name') : null,
            'product' => new ProductResource($item['product']),
        ], $result);
    }

    /**
     * How many kept orders contain each product along with something from the cart.
     *
     * @param  list<int>  $ids
     * @return array<int, int>
     */
    private function ordersTogether(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        return OrderStockLine::query()
            ->whereIn('order_id', OrderStockLine::select('order_id')->whereIn('product_id', $ids))
            ->whereNotIn('product_id', $ids)
            ->whereHas('order', fn ($order) => $order->whereNotIn('status', [OrderStatus::Refused, OrderStatus::Returned]))
            // One line per product in each order, so this counts orders.
            ->selectRaw('product_id, count(*) as orders')->groupBy('product_id')
            ->pluck('orders', 'product_id')->map(fn ($count) => (int) $count)->all();
    }

    /**
     * Products sold in the same pack as something in the cart, with that cart product.
     *
     * @param  Collection<int, Product>  $owned
     * @param  Collection<int, Pack>  $packs
     * @return array<int, Product>
     */
    private function packPartners(Collection $owned, Collection $packs): array
    {
        $partners = [];
        foreach ($packs as $pack) {
            $match = $pack->items->first(fn (PackItem $item) => $owned->has($item->product_id));
            foreach ($match ? $pack->items : [] as $item) {
                $partners[$item->product_id] ??= $match->product;
            }
        }

        return $partners;
    }

    /**
     * The pack closest to what is in the cart, only when it really costs less than its products.
     *
     * @param  Collection<int, Product>  $inCart
     * @param  Collection<int, Pack>  $packs
     * @return array{pack: PackResource, saving: string}|null
     */
    private function packOffer(Collection $inCart, Collection $packs): ?array
    {
        $best = $packs
            ->filter(fn (Pack $pack) => $pack->items->contains(fn (PackItem $item) => $inCart->has($item->product_id))
                && $pack->availableQuantity() > 0)
            ->map(fn (Pack $pack) => [
                'pack' => $pack,
                'missing' => $pack->items->reject(fn (PackItem $item) => $inCart->has($item->product_id))->count(),
                'saving' => $pack->items->sum(fn (PackItem $item) => Money::cents($item->product->price) * $item->quantity)
                    - Money::cents($pack->price),
            ])
            ->filter(fn ($offer) => $offer['saving'] > 0)
            ->sortBy([['missing', 'asc'], ['saving', 'desc']])->first();

        return $best ? ['pack' => new PackResource($best['pack']), 'saving' => Money::decimal($best['saving'])] : null;
    }
}
