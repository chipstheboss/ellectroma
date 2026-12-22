<?php

namespace App\Http\Requests\Admin;

use App\Models\AdSpend;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SaveAdSpendRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $required = $this->isMethod('POST') ? ['required'] : ['sometimes', 'required'];

        return [
            'date' => [...$required, 'date_format:Y-m-d'],
            'platform' => [...$required, 'string', 'max:50'],
            'amount' => [...$required, 'numeric', 'decimal:0,2', 'min:0', 'max:9999999.99'],
        ];
    }

    /** @return list<callable> */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $current = $this->route('ad_spend');
            $taken = AdSpend::whereDate('date', $this->input('date', $current?->date?->format('Y-m-d')))
                ->where('platform', $this->input('platform', $current?->platform))
                ->when($current, fn ($q) => $q->whereKeyNot($current->id))
                ->exists();

            if ($taken) {
                $validator->errors()->add('platform', __('api.ad_spend_exists'));
            }
        }];
    }
}
