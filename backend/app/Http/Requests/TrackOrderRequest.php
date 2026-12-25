<?php

namespace App\Http\Requests;

use App\Support\MoroccanPhone;
use Illuminate\Foundation\Http\FormRequest;

class TrackOrderRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'number' => self::normalizeNumber($this->input('number')),
            'phone' => MoroccanPhone::normalize($this->input('phone')),
        ]);
    }

    /** Typed by hand: "el-261225-abc234 " is the same order as "EL-261225-ABC234". */
    public static function normalizeNumber(mixed $number): mixed
    {
        return is_string($number) ? strtoupper((string) preg_replace('/\s+/', '', $number)) : $number;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'number' => ['required', 'string', 'max:32'],
            'phone' => ['required', 'string', 'regex:'.MoroccanPhone::PATTERN],
        ];
    }
}
