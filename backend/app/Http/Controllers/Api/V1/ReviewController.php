<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReviewIndexRequest;
use App\Services\StorefrontService;
use Illuminate\Http\JsonResponse;

class ReviewController extends Controller
{
    public function __construct(private readonly StorefrontService $store) {}

    public function index(ReviewIndexRequest $request): JsonResponse
    {
        return response()->json($this->store->reviews($request->validated()));
    }
}
