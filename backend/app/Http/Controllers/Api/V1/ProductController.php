<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductIndexRequest;
use App\Services\StorefrontService;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function __construct(private readonly StorefrontService $store) {}

    public function index(ProductIndexRequest $request): JsonResponse
    {
        return response()->json($this->store->products($request->validated()));
    }

    public function show(string $slug): JsonResponse
    {
        return response()->json($this->store->product($slug));
    }
}
