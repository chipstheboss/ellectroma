<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminIndexRequest;
use App\Http\Requests\Admin\ChangeOrderStatusRequest;
use App\Http\Requests\Admin\CreateReviewLinkRequest;
use App\Http\Requests\Admin\RecordReviewRequest;
use App\Http\Requests\Admin\UpdateOrderRequest;
use App\Http\Resources\Admin\AdminOrderResource;
use App\Http\Resources\Admin\AdminReviewResource;
use App\Models\Order;
use App\Models\Review;
use App\Services\OrderExportService;
use App\Services\OrderService;
use App\Services\ReviewService;
use App\Support\Languages;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController extends Controller
{
    private const DETAILS = ['city', 'items', 'statusHistory.user'];

    public function index(AdminIndexRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Order::class);

        return AdminOrderResource::collection($this->filtered($request)->with('city')->orderByDesc('id')
            ->paginate($request->integer('per_page', 20))->withQueryString());
    }

    /** The same filters as the list, without pages. */
    public function export(AdminIndexRequest $request, OrderExportService $export): StreamedResponse
    {
        Gate::authorize('viewAny', Order::class);
        $orders = $this->filtered($request);

        return response()->streamDownload(
            fn () => $export->write($orders, fopen('php://output', 'w')),
            'orders.csv',
            ['Content-Type' => 'text/csv; charset=UTF-8'],
        );
    }

    /** @return Builder<Order> */
    private function filtered(AdminIndexRequest $request): Builder
    {
        $day = fn (string $date) => Carbon::parse($date, 'Africa/Casablanca');

        return Order::query()
            ->when($request->validated('status'), fn ($query, $status) => $query->where('status', $status))
            ->when($request->validated('city_id'), fn ($query, $city) => $query->where('city_id', $city))
            ->when($request->validated('from'), fn ($query, $from) => $query->where('created_at', '>=', $day($from)->startOfDay()->utc()))
            ->when($request->validated('to'), fn ($query, $to) => $query->where('created_at', '<=', $day($to)->endOfDay()->utc()))
            ->when($request->validated('q'), function ($query, $term) {
                $like = '%'.addcslashes($term, '\\%_').'%';
                $query->where(fn ($query) => $query
                    ->whereLike('number', $like)
                    ->orWhereLike('customer_name', $like)
                    // Any part of the number, typed with or without spaces.
                    ->when($this->phoneDigits($term), fn ($query, $digits) => $query->orWhereLike('phone', "%{$digits}%")));
            });
    }

    private function phoneDigits(string $term): ?string
    {
        $digits = preg_replace('/[\s+.\-()]/', '', $term);

        // Numbers are stored as +212612345678.
        return preg_match('/^\d{4,}$/D', $digits) ? preg_replace('/^(00212|212|0)/', '', $digits) : null;
    }

    public function show(Order $order): AdminOrderResource
    {
        Gate::authorize('view', $order);

        return new AdminOrderResource($order->load(self::DETAILS));
    }

    public function update(UpdateOrderRequest $request, Order $order, OrderService $orders): AdminOrderResource
    {
        Gate::authorize('update', $order);

        $order = $orders->update($order, $request->validated());

        return new AdminOrderResource($order->load(self::DETAILS));
    }

    public function changeStatus(ChangeOrderStatusRequest $request, Order $order, OrderService $orders): AdminOrderResource
    {
        Gate::authorize('update', $order);

        $order = $orders->changeStatus(
            $order,
            $request->enum('status', OrderStatus::class),
            $request->user(),
            $request->validated('note'),
        );

        return new AdminOrderResource($order->load(self::DETAILS));
    }

    /** Products not yet shipped go back into stock. */
    public function destroy(Order $order, OrderService $orders): Response
    {
        Gate::authorize('delete', $order);

        $orders->delete($order);

        return response()->noContent();
    }

    /** A review the customer gave by phone or message. Visitors see that the store passed it on. */
    public function recordReview(RecordReviewRequest $request, Order $order, ReviewService $reviews): JsonResponse
    {
        Gate::authorize('create', Review::class);

        $review = $reviews->record($order, $request->validated());

        return (new AdminReviewResource($review->load(['product', 'order'])))->response()->setStatusCode(201);
    }

    /** The link is only shown once: the database keeps a hash of it. */
    public function reviewLink(CreateReviewLinkRequest $request, Order $order, ReviewService $reviews): JsonResponse
    {
        Gate::authorize('update', $order);

        $url = $reviews->createLink($order, $request->validated('locale') ?? Languages::ALL[0]);

        return response()->json(['data' => ['url' => $url]], 201);
    }
}
