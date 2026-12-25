<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\RecommendationRequest;
use App\Services\StorefrontService;
use Illuminate\Http\JsonResponse;

class RecommendationController extends Controller
{
    public function __invoke(RecommendationRequest $request, StorefrontService $store): JsonResponse
    {
        return response()->json($store->recommendations(
            $request->validated('products') ?? [],
            $request->validated('packs') ?? [],
        ));
    }
}
