<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class AdjustStockRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'change' => ['required', 'integer', 'not_in:0', 'between:-1000000,1000000'],
        ];
    }
}
