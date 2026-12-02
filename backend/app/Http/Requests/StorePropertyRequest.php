<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePropertyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'nullable|string|max:150',
            'title' => 'nullable|string|max:150',
            'city' => 'nullable|string|max:100',
            'type' => 'nullable|string|max:100',
            'price' => 'nullable|numeric|min:50',
            'guests' => 'nullable|integer|min:1|max:50',
            'rooms' => 'nullable|integer|min:1|max:30',
            'bathrooms' => 'nullable|integer|min:1|max:20',
            'address' => 'nullable|string|max:255',
            'description' => 'nullable|string',
        ];
    }
}
