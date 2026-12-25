<?php

namespace App\Http\Requests\Admin;

use App\Support\Languages;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateReviewLinkRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'locale' => ['nullable', Rule::in(Languages::ALL)],
        ];
    }
}
