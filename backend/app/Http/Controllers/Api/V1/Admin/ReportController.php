<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ExportReportRequest;
use App\Http\Requests\Admin\ReportRequest;
use App\Services\ReportExportService;
use App\Services\StatisticsService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function show(ReportRequest $request, StatisticsService $statistics): JsonResponse
    {
        return response()->json(['data' => $statistics->report(
            $request->validated('from'),
            $request->validated('to'),
        )]);
    }

    public function export(ExportReportRequest $request, StatisticsService $statistics, ReportExportService $export): StreamedResponse
    {
        $report = $statistics->report($request->validated('from'), $request->validated('to'));
        $table = $request->validated('table');

        return response()->streamDownload(
            fn () => $export->write($report, $table, fopen('php://output', 'w')),
            "{$table}.csv",
            ['Content-Type' => 'text/csv; charset=UTF-8'],
        );
    }
}
