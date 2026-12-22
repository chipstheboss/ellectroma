<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\StorefrontService;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function __construct(private readonly StorefrontService $store) {}

    public function index(): JsonResponse
    {
        return response()->json($this->store->categories());
    }
}
