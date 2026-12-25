<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitReviewRequest;
use App\Services\ReviewService;
use Illuminate\Http\JsonResponse;

class ReviewLinkController extends Controller
{
    public function __construct(private readonly ReviewService $reviews) {}

    /** The products this link can review. */
    public function show(string $token): JsonResponse
    {
        $products = ReviewService::reviewable($this->reviews->findUsableLink($token)->order);

        return response()->json(['data' => [
            'products' => $products->map(fn ($product) => [
                'id' => $product->id,
                'name' => $product->translated('name'),
            ]),
        ]]);
    }

    public function store(SubmitReviewRequest $request, string $token): JsonResponse
    {
        $this->reviews->submit($token, $request->validated());

        return response()->json(['message' => __('api.review_thanks')], 201);
    }
}
