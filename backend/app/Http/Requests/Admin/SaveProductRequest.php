<?php

namespace App\Http\Requests\Admin;

use App\Enums\ProductUse;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveProductRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $required = $this->isMethod('POST') ? ['required'] : ['sometimes', 'required'];

        return [
            'category_id' => [...$required, 'integer', Rule::exists('categories', 'id')],
            'name_ar' => [...$required, 'string', 'max:255'],
            'name_fr' => [...$required, 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'slug' => [...$required, 'string', 'max:255', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/D', Rule::unique('products')->ignore($this->route('product'))],
            'description_ar' => ['nullable', 'string', 'max:5000'],
            'description_fr' => ['nullable', 'string', 'max:5000'],
            'description_en' => ['nullable', 'string', 'max:5000'],
            'box_contents_ar' => ['nullable', 'string', 'max:2000'],
            'box_contents_fr' => ['nullable', 'string', 'max:2000'],
            'box_contents_en' => ['nullable', 'string', 'max:2000'],
            'specs' => ['sometimes', 'present', 'array', 'list', 'max:30'],
            'specs.*.label_ar' => ['required', 'string', 'max:255'],
            'specs.*.label_fr' => ['required', 'string', 'max:255'],
            'specs.*.label_en' => ['nullable', 'required_with:specs.*.value_en', 'string', 'max:255'],
            'specs.*.value_ar' => ['required', 'string', 'max:255'],
            'specs.*.value_fr' => ['required', 'string', 'max:255'],
            'specs.*.value_en' => ['nullable', 'required_with:specs.*.label_en', 'string', 'max:255'],
            'uses' => ['sometimes', 'present', 'array', 'list'],
            'uses.*' => ['required', 'distinct', Rule::enum(ProductUse::class)],
            'warranty_months' => ['nullable', 'integer', 'min:0', 'max:120'],
            'price' => [...$required, 'numeric', 'decimal:0,2', 'min:0', 'max:99999.99'],
            'old_price' => ['nullable', 'numeric', 'decimal:0,2', 'max:99999.99'],
            'cost_price' => [...$required, 'numeric', 'decimal:0,2', 'min:0', 'max:99999.99'],
            // After creation, stock only changes through the stock endpoint.
            'stock' => $this->isMethod('POST') ? ['sometimes', 'required', 'integer', 'min:0', 'max:1000000'] : ['missing'],
            'active' => ['sometimes', 'required', 'boolean'],
        ];
    }

    /** @return list<callable> */
    public function after(): array
    {
        return [function (Validator $validator) {
            $current = $this->route('product');
            $price = $this->input('price', $current?->price);
            $oldPrice = $this->exists('old_price') ? $this->input('old_price') : $current?->old_price;

            if (is_numeric($price) && is_numeric($oldPrice) && (float) $oldPrice <= (float) $price) {
                $validator->errors()->add('old_price', __('api.old_price'));
            }
        }];
    }
}
