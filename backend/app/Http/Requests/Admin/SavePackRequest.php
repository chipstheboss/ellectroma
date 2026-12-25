<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SavePackRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $required = $this->isMethod('POST') ? ['required'] : ['sometimes', 'required'];

        return [
            'name_ar' => [...$required, 'string', 'max:255'],
            'name_fr' => [...$required, 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'slug' => [...$required, 'string', 'max:255', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/D', Rule::unique('packs')->ignore($this->route('pack'))],
            'description_ar' => ['nullable', 'string', 'max:5000'],
            'description_fr' => ['nullable', 'string', 'max:5000'],
            'description_en' => ['nullable', 'string', 'max:5000'],
            'price' => [...$required, 'numeric', 'decimal:0,2', 'min:0', 'max:99999.99'],
            'old_price' => ['nullable', 'numeric', 'decimal:0,2', 'max:99999.99'],
            'active' => ['sometimes', 'required', 'boolean'],
            'items' => [...$required, 'array', 'list', 'max:20'],
            'items.*.product_id' => ['required', 'integer', 'distinct', Rule::exists('products', 'id')],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }

    /** @return list<callable> */
    public function after(): array
    {
        return [function (Validator $validator) {
            $current = $this->route('pack');
            $price = $this->input('price', $current?->price);
            $oldPrice = $this->exists('old_price') ? $this->input('old_price') : $current?->old_price;

            if (is_numeric($price) && is_numeric($oldPrice) && (float) $oldPrice <= (float) $price) {
                $validator->errors()->add('old_price', __('api.old_price'));
            }
        }];
    }
}
