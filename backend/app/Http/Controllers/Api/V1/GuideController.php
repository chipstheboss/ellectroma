<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\GuideRequest;
use App\Services\StorefrontService;
use Illuminate\Http\JsonResponse;

class GuideController extends Controller
{
    public function __invoke(GuideRequest $request, StorefrontService $store): JsonResponse
    {
        return response()->json($store->guide($request->validated()));
    }
}
