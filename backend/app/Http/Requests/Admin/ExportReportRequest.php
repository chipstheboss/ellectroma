<?php

namespace App\Http\Requests\Admin;

use App\Services\ReportExportService;
use Illuminate\Validation\Rule;

class ExportReportRequest extends ReportRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [...parent::rules(), 'table' => ['required', Rule::in(ReportExportService::TABLES)]];
    }
}
