<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminIndexRequest;
use App\Http\Requests\Admin\UpdateReviewRequest;
use App\Http\Resources\Admin\AdminReviewResource;
use App\Models\Review;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class ReviewController extends Controller
{
    public function index(AdminIndexRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Review::class);

        $reviews = Review::with(['product', 'order'])
            ->when($request->validated('review_status'), fn ($query, $status) => match ($status) {
                'approved' => $query->where('approved', true),
                'hidden' => $query->whereNotNull('hidden_reason'),
                default => $query->where('approved', false)->whereNull('hidden_reason'),
            })
            ->orderByDesc('id');

        return AdminReviewResource::collection($reviews
            ->paginate($request->integer('per_page', 20))->withQueryString());
    }

    public function show(Review $review): AdminReviewResource
    {
        Gate::authorize('view', $review);

        return new AdminReviewResource($review->load(['product', 'order']));
    }

    /** Reviews can be approved, or hidden as spam or abuse. Their text and rating cannot be changed. */
    public function update(UpdateReviewRequest $request, Review $review): AdminReviewResource
    {
        Gate::authorize('update', $review);

        $review->update(['hidden_reason' => null, ...$request->validated()]);

        return new AdminReviewResource($review->load(['product', 'order']));
    }
}
