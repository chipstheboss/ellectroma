<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Requests\TrackOrderRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\TrackedOrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;

class OrderController extends Controller
{
    /** 201 for a new order, 200 when the same submission is repeated. */
    public function store(StoreOrderRequest $request, OrderService $orders): JsonResponse
    {
        $order = $orders->place($request->order(), $request->validated('idempotency_key'));

        return (new OrderResource($order))->response()->setStatusCode($order->wasRecentlyCreated ? 201 : 200);
    }

    /**
     * For the customer, who knows both the number and the phone. Sent by POST, so neither
     * ends up in an address. The answer never says which of the two was wrong.
     */
    public function track(TrackOrderRequest $request): TrackedOrderResource
    {
        return new TrackedOrderResource(
            Order::with(['items', 'statusHistory'])->where($request->safe()->only(['number', 'phone']))->firstOrFail()
        );
    }
}
