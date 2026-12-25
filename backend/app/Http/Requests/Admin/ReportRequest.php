<?php

namespace App\Http\Requests\Admin;

use Closure;
use Illuminate\Support\Carbon;

class ReportRequest extends StatisticsRequest
{
    private const YEARS = 3;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $rules = parent::rules();
        $rules['to'][] = function (string $attribute, mixed $value, Closure $fail) {
            $from = $this->input('from');
            if (is_string($from) && is_string($value)
                && Carbon::canBeCreatedFromFormat($from, 'Y-m-d') && Carbon::canBeCreatedFromFormat($value, 'Y-m-d')
                && Carbon::parse($from)->addYears(self::YEARS)->lessThanOrEqualTo(Carbon::parse($value))) {
                $fail('validation.period_too_long')->translate();
            }
        };

        return $rules;
    }
}
