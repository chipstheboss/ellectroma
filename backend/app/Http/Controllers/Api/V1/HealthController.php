<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class HealthController extends Controller
{
    /**
     * Report that the API is running. This does not check the database.
     */
    public function __invoke(): JsonResponse
    {
        return response()->json(['data' => ['status' => 'ok']]);
    }
}
