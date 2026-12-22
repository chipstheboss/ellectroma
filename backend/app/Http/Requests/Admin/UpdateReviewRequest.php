<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReviewRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'approved' => ['required', 'boolean'],
            // Hiding needs one of these reasons. A bad rating is not one.
            'hidden_reason' => ['exclude_if:approved,true', 'required', Rule::in(['spam', 'abuse'])],
        ];
    }
}
