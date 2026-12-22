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
        $name = 'name_'.app()->getLocale();
        $lines = $this->reviews->findUsableLink($token)->order->stockLines()->with('product')->get();

        return response()->json(['data' => [
            'products' => $lines->map(fn ($line) => [
                'id' => $line->product_id,
                'name' => $line->product->{$name},
            ]),
        ]]);
    }

    public function store(SubmitReviewRequest $request, string $token): JsonResponse
    {
        $this->reviews->submit($token, $request->validated());

        return response()->json(['message' => __('api.review_thanks')], 201);
    }
}
