<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StatisticsRequest;
use App\Services\StatisticsService;
use Illuminate\Http\JsonResponse;

class StatisticsController extends Controller
{
    public function __invoke(StatisticsRequest $request, StatisticsService $statistics): JsonResponse
    {
        return response()->json(['data' => $statistics->between(
            $request->validated('from'),
            $request->validated('to'),
        )]);
    }
}
