<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateProductImageRequest;
use App\Http\Requests\Admin\UploadImageRequest;
use App\Http\Resources\Admin\AdminProductImageResource;
use App\Models\Product;
use App\Models\ProductImage;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class ProductImageController extends Controller
{
    private const MAX_IMAGES = 10;

    public function __construct(private readonly ImageService $images) {}

    public function store(UploadImageRequest $request, Product $product): JsonResponse
    {
        Gate::authorize('update', $product);
        abort_if($product->images()->count() >= self::MAX_IMAGES, 422, __('api.too_many_images'));

        $image = $this->images->store(
            $request->file('image'),
            'products',
            fn (string $path) => $product->images()->create([
                ...$request->safe()->except('image'),
                'path' => $path,
            ])->refresh(),
        );

        return (new AdminProductImageResource($image))->response()->setStatusCode(201);
    }

    public function update(UpdateProductImageRequest $request, Product $product, ProductImage $image): AdminProductImageResource
    {
        Gate::authorize('update', $product);

        $image->update($request->validated());

        return new AdminProductImageResource($image);
    }

    public function destroy(Product $product, ProductImage $image): Response
    {
        Gate::authorize('update', $product);

        $image->delete();
        $this->images->delete($image->path);

        return response()->noContent();
    }
}
