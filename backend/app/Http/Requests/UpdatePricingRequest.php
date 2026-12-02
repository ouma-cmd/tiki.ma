<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePricingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'price' => 'nullable|numeric|min:0',
            'daily_rate' => 'nullable|numeric|min:0',
            'price_per_day' => 'nullable|numeric|min:0',
            'deposit' => 'nullable|numeric|min:0',
            'deposit_amount' => 'nullable|numeric|min:0',
            'caution_cmi' => 'nullable|numeric|min:0',
            'discount_7_days' => 'nullable|numeric|min:0|max:100',
            'discount_14_days' => 'nullable|numeric|min:0|max:100',
            'extras' => 'nullable|array',
        ];
    }
}
