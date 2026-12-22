<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveCityRequest;
use App\Http\Resources\Admin\AdminCityResource;
use App\Models\City;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CityController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', City::class);

        return AdminCityResource::collection(City::orderBy('name_fr')->get());
    }

    public function store(SaveCityRequest $request): JsonResponse
    {
        Gate::authorize('create', City::class);

        $city = City::create($request->validated())->refresh();

        return (new AdminCityResource($city))->response()->setStatusCode(201);
    }

    public function show(City $city): AdminCityResource
    {
        Gate::authorize('view', $city);

        return new AdminCityResource($city);
    }

    public function update(SaveCityRequest $request, City $city): AdminCityResource
    {
        Gate::authorize('update', $city);

        $city->update($request->validated());

        return new AdminCityResource($city);
    }

    public function destroy(City $city): Response
    {
        Gate::authorize('delete', $city);

        DB::transaction(fn () => $city->delete());

        return response()->noContent();
    }
}
