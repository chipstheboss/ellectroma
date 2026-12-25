<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdjustStockRequest;
use App\Http\Requests\Admin\AdminIndexRequest;
use App\Http\Requests\Admin\SaveProductRequest;
use App\Http\Resources\Admin\AdminProductResource;
use App\Models\Product;
use App\Services\CatalogService;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ProductController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalog,
        private readonly ImageService $images,
    ) {}

    public function index(AdminIndexRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Product::class);

        $products = Product::with('images')
            ->when($request->has('active'), fn ($query) => $query->where('active', $request->boolean('active')))
            ->when($request->boolean('low_stock'), fn ($query) => $query->lowStock());

        return AdminProductResource::collection($this->catalog->filterProducts($products, $request->validated())
            ->paginate($request->integer('per_page', 20))->withQueryString());
    }

    public function store(SaveProductRequest $request): JsonResponse
    {
        Gate::authorize('create', Product::class);

        $product = Product::create($request->validated())->refresh();

        return (new AdminProductResource($product))->response()->setStatusCode(201);
    }

    public function show(Product $product): AdminProductResource
    {
        Gate::authorize('view', $product);

        return new AdminProductResource($product->load('images'));
    }

    public function update(SaveProductRequest $request, Product $product): AdminProductResource
    {
        Gate::authorize('update', $product);

        $product->update($request->validated());

        return new AdminProductResource($product->load('images'));
    }

    public function destroy(Product $product): Response
    {
        Gate::authorize('delete', $product);

        $paths = $product->images()->pluck('path')->all();
        DB::transaction(fn () => $product->delete());
        $this->images->delete(...$paths);

        return response()->noContent();
    }

    public function adjustStock(AdjustStockRequest $request, Product $product): AdminProductResource
    {
        Gate::authorize('update', $product);

        $product = $this->catalog->adjustStock($product, (int) $request->validated('change'));

        return new AdminProductResource($product->load('images'));
    }
}
