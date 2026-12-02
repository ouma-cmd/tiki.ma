<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'property_id' => 'nullable|integer',
            'car_id' => 'nullable|integer',
            'arrival_date' => 'nullable|date',
            'departure_date' => 'nullable|date',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'check_in' => 'nullable|date',
            'check_out' => 'nullable|date',
            'guests_count' => 'nullable|integer|min:1',
            'total_price' => 'nullable|numeric|min:0',
            'totalPrice' => 'nullable|numeric|min:0',
            'first_name' => 'nullable|string|max:100',
            'last_name' => 'nullable|string|max:100',
            'email' => 'nullable|email|max:150',
            'phone' => 'nullable|string|max:50',
            'pickup_location' => 'nullable|string|max:200',
        ];
    }

    public function messages(): array
    {
        return [
            'total_price.min' => 'Le montant total doit être supérieur ou égal à 0 MAD.',
            'guests_count.min' => 'Le nombre de voyageurs doit être au minimum de 1.',
        ];
    }
}
