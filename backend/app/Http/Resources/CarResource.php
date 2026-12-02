<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CarResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $c = $this->resource;

        $status = $c->status ?: 'Disponible';
        if (in_array(strtolower($status), ['entretien', 'maintenance', 'en panne', 'en révision', 'revision'])) {
            $status = 'Entretien';
        } elseif (in_array(strtolower($status), ['en location', 'loué', 'rented'])) {
            $status = 'En location';
        } else {
            $status = 'Disponible';
        }

        $img = 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80';
        if (is_array($c->photos) && !empty($c->photos[0]['url'])) {
            $img = $c->photos[0]['url'];
        } elseif (!empty($c->image)) {
            $img = $c->image;
        }

        return [
            'id' => $c->id,
            'raw_id' => $c->id,
            'brand' => $c->brand,
            'model' => trim(($c->brand ?? '') . ' ' . ($c->model ?? 'Véhicule')),
            'plate' => $c->plate ?: ($c->registration_number ?: ('12' . str_pad($c->id, 3, '0', STR_PAD_LEFT) . '-A-26')),
            'category' => is_array($c->categories) ? ($c->categories[0] ?? 'SUV & 4x4') : ($c->category ?: 'SUV & 4x4'),
            'pricePerDay' => (float)($c->pricePerDay ?: ($c->price_per_day ?: ($c->daily_rate ?: 450))),
            'deposit' => (float)($c->deposit_amount ?: ($c->deposit ?: ($c->caution_cmi ?: 5000))),
            'mileageIncluded' => $c->mileage_included ?: '250 km / j',
            'status' => $status,
            'fuelPolicy' => $c->fuel_policy ?: 'Plein / Plein',
            'transmission' => $c->transmission ?: 'Automatique',
            'fuel' => $c->fuel ?: 'Diesel',
            'seats' => (int)($c->seats ?: 5),
            'image' => $img,
            'user_id' => $c->user_id,
        ];
    }
}
