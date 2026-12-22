<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\ReviewLink;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ReviewService
{
    /** Create the order's review link. Any earlier unused link stops working. */
    public function createLink(Order $order, string $locale): string
    {
        $token = Str::random(48);

        DB::transaction(function () use ($order, $token) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            abort_if($order->status !== OrderStatus::Delivered, 409, __('api.review_not_delivered'));
            abort_if($order->reviewLink?->used_at !== null, 409, __('api.review_link_used'));

            $order->reviewLink()->updateOrCreate([], ['token_hash' => hash('sha256', $token)]);
        });

        return rtrim(config('app.frontend_url'), '/')."/{$locale}/review/{$token}";
    }

    public function findUsableLink(string $token): ReviewLink
    {
        $link = ReviewLink::with('order')->where('token_hash', hash('sha256', $token))->firstOrFail();

        abort_if($link->used_at !== null, 410, __('api.review_link_used'));
        abort_if($link->order->status !== OrderStatus::Delivered, 409, __('api.review_not_delivered'));

        return $link;
    }

    /** @param array{customer_name: string, reviews: list<array{product_id: int, rating: int, comment?: ?string}>} $data */
    public function submit(string $token, array $data): void
    {
        DB::transaction(function () use ($token, $data) {
            // Locking the order makes a second submission wait, then see the link as used.
            Order::whereKey($this->findUsableLink($token)->order_id)->lockForUpdate()->firstOrFail();
            $link = $this->findUsableLink($token);

            $allowed = $link->order->stockLines()->pluck('product_id')->all();
            foreach ($data['reviews'] as $i => $review) {
                if (! in_array((int) $review['product_id'], $allowed, true)) {
                    throw ValidationException::withMessages(["reviews.{$i}.product_id" => __('api.review_wrong_product')]);
                }
                $link->order->reviews()->create([
                    'product_id' => $review['product_id'],
                    'customer_name' => $data['customer_name'],
                    'rating' => $review['rating'],
                    'comment' => $review['comment'] ?? null,
                ]);
            }

            $link->update(['used_at' => now()]);
        });
    }
}
