<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminIndexRequest;
use App\Http\Requests\Admin\SaveAdSpendRequest;
use App\Http\Resources\Admin\AdminAdSpendResource;
use App\Models\AdSpend;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class AdSpendController extends Controller
{
    public function index(AdminIndexRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', AdSpend::class);

        return AdminAdSpendResource::collection(AdSpend::query()
            ->when($request->validated('from'), fn ($query, $from) => $query->whereDate('date', '>=', $from))
            ->when($request->validated('to'), fn ($query, $to) => $query->whereDate('date', '<=', $to))
            ->orderByDesc('date')->orderByDesc('id')
            ->paginate($request->integer('per_page', 20))->withQueryString());
    }

    public function store(SaveAdSpendRequest $request): JsonResponse
    {
        Gate::authorize('create', AdSpend::class);

        $adSpend = AdSpend::create($request->validated())->refresh();

        return (new AdminAdSpendResource($adSpend))->response()->setStatusCode(201);
    }

    public function show(AdSpend $adSpend): AdminAdSpendResource
    {
        Gate::authorize('view', $adSpend);

        return new AdminAdSpendResource($adSpend);
    }

    public function update(SaveAdSpendRequest $request, AdSpend $adSpend): AdminAdSpendResource
    {
        Gate::authorize('update', $adSpend);

        $adSpend->update($request->validated());

        return new AdminAdSpendResource($adSpend);
    }

    public function destroy(AdSpend $adSpend): Response
    {
        Gate::authorize('delete', $adSpend);

        $adSpend->delete();

        return response()->noContent();
    }
}
