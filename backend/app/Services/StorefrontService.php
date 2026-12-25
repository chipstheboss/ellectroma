<?php

namespace App\Services;

use App\Http\Resources\CategoryResource;
use App\Http\Resources\CityResource;
use App\Http\Resources\PackResource;
use App\Http\Resources\ProductDetailResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\ReviewResource;
use App\Models\Category;
use App\Models\City;
use App\Models\Pack;
use App\Models\Product;
use App\Models\Review;
use Closure;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Public catalogue answers in the current language, exactly as the API sends them.
 *
 * They are cached until something changes: AppServiceProvider calls clear().
 * Orders never use this cache, they read prices and stock from the database.
 */
class StorefrontService
{
    private const VERSION = 'storefront:version';

    private const SECONDS = 600;

    /** Forget every answer, once the current transaction is saved. */
    public static function clear(): void
    {
        DB::afterCommit(fn () => Cache::forever(self::VERSION, Str::random(16)));
    }

    /** @return array<string, mixed> */
    public function categories(): array
    {
        return $this->remember('categories', fn () => CategoryResource::collection(
            Category::orderBy('position')->orderBy('id')->get()
        ));
    }

    /** @return array<string, mixed> */
    public function cities(): array
    {
        return $this->remember('cities', fn () => CityResource::collection(
            City::where('active', true)->orderByName()->get()
        ));
    }

    /** @return array<string, mixed> */
    public function packs(): array
    {
        return $this->remember('packs', fn () => PackResource::collection(
            Pack::with('items.product')->where('active', true)->orderByDesc('id')->get()
        ));
    }

    /** @return array<string, mixed> */
    public function pack(string $slug): array
    {
        return $this->remember("pack:{$slug}", fn () => new PackResource(
            Pack::with('items.product')->where('active', true)->where('slug', $slug)->firstOrFail()
        ));
    }

    /** @return array<string, mixed> */
    public function product(string $slug): array
    {
        $approved = fn ($query) => $query->where('approved', true);

        return $this->remember("product:{$slug}", fn () => new ProductDetailResource(
            Product::with(['category', 'images'])
                ->withCount(['reviews as approved_reviews_count' => $approved])
                ->withAvg(['reviews as approved_rating' => $approved], 'rating')
                ->where('active', true)->where('slug', $slug)->firstOrFail()
        ));
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function products(array $filters): array
    {
        $filters = $this->clean($filters);
        $load = fn () => ProductResource::collection(
            app(CatalogService::class)->filterProducts(
                Product::with(['category', 'images'])->where('active', true),
                $filters,
            )->paginate((int) ($filters['per_page'] ?? 12), page: (int) ($filters['page'] ?? 1))
                ->withPath(url('/api/v1/products'))->appends($filters)
        );

        // Free text and prices have endless combinations, which would fill the disk.
        $cacheable = array_diff_key($filters, array_flip(['category', 'sort', 'in_stock', 'page', 'per_page'])) === []
            && (! isset($filters['category']) || in_array($filters['category'], array_column($this->categories()['data'], 'slug'), true))
            && (int) ($filters['page'] ?? 1) <= 20;

        return $cacheable ? $this->remember('products:'.json_encode($filters), $load) : $this->send($load());
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function reviews(array $filters): array
    {
        $filters = $this->clean($filters);
        $slug = $filters['product'] ?? null;
        $load = fn () => ReviewResource::collection(
            Review::with('product')
                ->where('approved', true)
                ->whereHas('product', fn ($query) => $query
                    ->where('active', true)
                    ->when($slug, fn ($query) => $query->where('slug', $slug)))
                ->orderByDesc('id')
                ->paginate((int) ($filters['per_page'] ?? 12), page: (int) ($filters['page'] ?? 1))
                ->withPath(url('/api/v1/reviews'))->appends($filters)
        );

        $cacheable = (int) ($filters['page'] ?? 1) <= 20 && ($slug === null || $this->hasProduct($slug));

        return $cacheable ? $this->remember('reviews:'.json_encode($filters), $load) : $this->send($load());
    }

    /**
     * @param  list<string>  $products
     * @param  list<string>  $packs
     * @return array<string, mixed>
     */
    public function recommendations(array $products, array $packs): array
    {
        $load = fn () => new JsonResource(app(RecommendationService::class)->forCart($products, $packs));

        // Carts have endless combinations. An empty one, or a single product, is what most people have.
        $cacheable = $packs === [] && ($products === [] || (count($products) === 1 && $this->hasProduct($products[0])));

        return $cacheable ? $this->remember('recommendations:'.json_encode($products), $load) : $this->send($load());
    }

    /**
     * @param  array<string, mixed>  $answers
     * @return array<string, mixed>
     */
    public function guide(array $answers): array
    {
        $answers = $this->clean($answers);
        $load = fn () => new JsonResource(app(RecommendationService::class)->guide(
            $answers['category'] ?? null,
            $answers['use'] ?? null,
            isset($answers['budget']) ? (int) $answers['budget'] : null,
        ));

        // Budgets and unknown categories have endless combinations.
        $cacheable = ! isset($answers['budget'])
            && (! isset($answers['category']) || in_array($answers['category'], array_column($this->categories()['data'], 'slug'), true));

        return $cacheable ? $this->remember('guide:'.json_encode($answers), $load) : $this->send($load());
    }

    private function hasProduct(string $slug): bool
    {
        try {
            return $this->product($slug) !== [];
        } catch (ModelNotFoundException) {
            return false;
        }
    }

    /**
     * The same filters always give the same key.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, string>
     */
    private function clean(array $filters): array
    {
        $filters = array_map(strval(...), array_filter($filters, fn ($value) => $value !== null && $value !== ''));
        ksort($filters);

        return $filters;
    }

    /**
     * The version is read before loading, so an answer that was overtaken by a change is never reused.
     *
     * @param  Closure(): JsonResource  $load
     * @return array<string, mixed>
     */
    private function remember(string $name, Closure $load): array
    {
        $key = 'storefront:'.app()->getLocale().':'.hash('xxh128', $name);
        $version = Cache::get(self::VERSION);
        $cached = Cache::get($key);

        if (is_array($cached) && $cached['version'] === $version) {
            return $cached['data'];
        }

        $data = $this->send($load());
        Cache::put($key, ['version' => $version, 'data' => $data], self::SECONDS);

        return $data;
    }

    /** @return array<string, mixed> */
    private function send(JsonResource $resource): array
    {
        return $resource->response()->getData(true);
    }
}
