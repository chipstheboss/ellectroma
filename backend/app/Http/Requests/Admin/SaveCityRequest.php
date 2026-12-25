<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveCityRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $required = $this->isMethod('POST') ? ['required'] : ['sometimes', 'required'];

        return [
            'name_ar' => [...$required, 'string', 'max:255', Rule::unique('cities')->ignore($this->route('city'))],
            'name_fr' => [...$required, 'string', 'max:255', Rule::unique('cities')->ignore($this->route('city'))],
            'name_en' => ['nullable', 'string', 'max:255'],
            'delivery_fee' => [...$required, 'numeric', 'decimal:0,2', 'min:0', 'max:99999.99'],
            'delivery_cost' => [...$required, 'numeric', 'decimal:0,2', 'min:0', 'max:99999.99'],
            'active' => ['sometimes', 'required', 'boolean'],
        ];
    }
}
