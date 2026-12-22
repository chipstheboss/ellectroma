<?php

namespace App\Http\Requests\Admin;

use App\Support\MoroccanPhone;
use Illuminate\Foundation\Http\FormRequest;

class UpdateOrderRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('phone')) {
            $this->merge(['phone' => MoroccanPhone::normalize($this->input('phone'))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'customer_name' => ['sometimes', 'required', 'string', 'min:2', 'max:100'],
            'phone' => ['sometimes', 'required', 'string', 'regex:'.MoroccanPhone::PATTERN],
            'city_id' => ['sometimes', 'required', 'integer'],
            'address' => ['sometimes', 'required', 'string', 'min:5', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
