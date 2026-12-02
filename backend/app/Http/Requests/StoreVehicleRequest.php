<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreVehicleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'brand' => 'nullable|string|max:100',
            'title' => 'nullable|string|max:150',
            'model' => 'nullable|string|max:150',
            'plate' => 'nullable|string|max:50',
            'category' => 'nullable|string|max:100',
            'transmission' => 'nullable|string|max:50',
            'fuel' => 'nullable|string|max:50',
            'pricePerDay' => 'nullable|numeric|min:50',
            'price' => 'nullable|numeric|min:50',
            'deposit' => 'nullable|numeric|min:500',
            'image' => 'nullable|string|max:500',
            'seats' => 'nullable|integer|min:2|max:9',
        ];
    }
}
