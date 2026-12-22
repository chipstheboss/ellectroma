<?php

namespace App\Http\Requests;

use App\Support\MoroccanPhone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'phone' => MoroccanPhone::normalize($this->input('phone')),
            'idempotency_key' => $this->header('Idempotency-Key'),
        ]);
    }

    /**
     * Prices and totals are not listed, so anything a visitor sends for them is ignored.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'phone' => ['required', 'string', 'regex:'.MoroccanPhone::PATTERN],
            'city_id' => ['required', 'integer', Rule::exists('cities', 'id')->where('active', true)],
            'address' => ['required', 'string', 'min:5', 'max:500'],
            'items' => ['required', 'array', 'list', 'max:20'],
            'items.*' => ['array'],
            'items.*.product_id' => ['required_without:items.*.pack_id', 'missing_with:items.*.pack_id', 'integer', 'min:1'],
            'items.*.pack_id' => ['integer', 'min:1'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:10'],
            'idempotency_key' => ['required', 'string', 'min:16', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/D'],
            // Hidden from people in the form. Bots that fill it are refused.
            'company_website' => ['prohibited'],
        ];
    }

    /** @return array{name: string, phone: string, city_id: int, address: string, items: list<array{product_id?: int, pack_id?: int, quantity: int}>} */
    public function order(): array
    {
        return $this->safe()->only(['name', 'phone', 'city_id', 'address', 'items']);
    }
}
