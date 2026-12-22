<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Http\Requests\Admin\UploadImageRequest;
use App\Http\Resources\Admin\AdminCategoryResource;
use App\Models\Category;
use App\Services\ImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CategoryController extends Controller
{
    public function __construct(private readonly ImageService $images) {}

    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Category::class);

        return AdminCategoryResource::collection(
            Category::withCount('products')->orderBy('position')->orderBy('id')->get()
        );
    }

    public function store(SaveCategoryRequest $request): JsonResponse
    {
        Gate::authorize('create', Category::class);

        $category = Category::create($request->validated())->refresh();

        return (new AdminCategoryResource($category))->response()->setStatusCode(201);
    }

    public function show(Category $category): AdminCategoryResource
    {
        Gate::authorize('view', $category);

        return new AdminCategoryResource($category->loadCount('products'));
    }

    public function update(SaveCategoryRequest $request, Category $category): AdminCategoryResource
    {
        Gate::authorize('update', $category);

        $category->update($request->validated());

        return new AdminCategoryResource($category->loadCount('products'));
    }

    public function destroy(Category $category): Response
    {
        Gate::authorize('delete', $category);

        DB::transaction(fn () => $category->delete());
        $this->images->delete($category->image);

        return response()->noContent();
    }

    public function image(UploadImageRequest $request, Category $category): AdminCategoryResource
    {
        Gate::authorize('update', $category);

        $this->images->replace($category, $request->file('image'), 'categories');

        return new AdminCategoryResource($category->loadCount('products'));
    }
}
