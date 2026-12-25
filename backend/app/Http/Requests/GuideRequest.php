<?php

namespace App\Http\Requests;

use App\Enums\ProductUse;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GuideRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'category' => ['nullable', 'string', 'max:255'],
            'use' => ['nullable', Rule::enum(ProductUse::class)],
            'budget' => ['nullable', 'integer', 'min:1', 'max:99999'],
        ];
    }
}
