<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminIndexRequest;
use App\Http\Requests\Admin\SavePackRequest;
use App\Http\Requests\Admin\UploadImageRequest;
use App\Http\Resources\Admin\AdminPackResource;
use App\Models\Pack;
use App\Services\CatalogService;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class PackController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalog,
        private readonly ImageService $images,
    ) {}

    public function index(AdminIndexRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Pack::class);

        return AdminPackResource::collection(Pack::with('items.product')->orderByDesc('id')
            ->paginate($request->integer('per_page', 20))->withQueryString());
    }

    public function store(SavePackRequest $request): JsonResponse
    {
        Gate::authorize('create', Pack::class);

        $pack = $this->catalog->savePack(new Pack, $request->validated());

        return (new AdminPackResource($pack))->response()->setStatusCode(201);
    }

    public function show(Pack $pack): AdminPackResource
    {
        Gate::authorize('view', $pack);

        return new AdminPackResource($pack->load('items.product'));
    }

    public function update(SavePackRequest $request, Pack $pack): AdminPackResource
    {
        Gate::authorize('update', $pack);

        $this->catalog->savePack($pack, $request->validated());

        return new AdminPackResource($pack->load('items.product'));
    }

    public function destroy(Pack $pack): Response
    {
        Gate::authorize('delete', $pack);

        DB::transaction(fn () => $pack->delete());
        $this->images->delete($pack->image);

        return response()->noContent();
    }

    public function image(UploadImageRequest $request, Pack $pack): AdminPackResource
    {
        Gate::authorize('update', $pack);

        $this->images->replace($pack, $request->file('image'), 'packs');

        return new AdminPackResource($pack->load('items.product'));
    }
}
