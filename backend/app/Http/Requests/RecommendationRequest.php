<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RecommendationRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // A cart has at most 20 lines.
            'products' => ['nullable', 'array', 'list', 'max:20'],
            'products.*' => ['required', 'string', 'max:255'],
            'packs' => ['nullable', 'array', 'list', 'max:20'],
            'packs.*' => ['required', 'string', 'max:255'],
        ];
    }
}
