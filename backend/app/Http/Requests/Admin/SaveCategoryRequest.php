<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveCategoryRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $required = $this->isMethod('POST') ? ['required'] : ['sometimes', 'required'];

        return [
            'name_ar' => [...$required, 'string', 'max:255'],
            'name_fr' => [...$required, 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'slug' => [...$required, 'string', 'max:255', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/D', Rule::unique('categories')->ignore($this->route('category'))],
            'position' => ['sometimes', 'required', 'integer', 'min:0', 'max:10000'],
        ];
    }
}
