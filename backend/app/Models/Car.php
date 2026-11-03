<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Car extends Model
{
    use HasFactory;

    protected $table = 'cars';

    protected $fillable = [
        'brand',
        'model',
        'specs',
        'pricePerDay',
        'tag',
        'icon',
        'categories',    // JSON array: ['SUV & 4x4', 'Électrique', ...]
        'agencies',      // JSON array: ['Aéroport Marrakech Menara (RAK)', ...]
        'transmission',
        'fuel',
        'seats',
        'doors',
        'luggage',
        'consumption',
        'deposit',
        'rating',
        'reviewsCount',
        'description',
        'features',      // JSON array
        'photos',        // JSON array of {url, title, caption}
        'plate',         // Immatriculation
        'driver',        // Chauffeur assigné
        'status',        // 'Disponible', 'En mission', 'En révision'
        'tier_price_1_3',
        'tier_price_4_7',
        'tier_price_8_plus',
    ];

    protected $casts = [
        'categories' => 'array',
        'agencies' => 'array',
        'features' => 'array',
        'photos' => 'array',
        'pricePerDay' => 'float',
        'deposit' => 'float',
        'rating' => 'float',
        'seats' => 'integer',
        'doors' => 'integer',
        'reviewsCount' => 'integer',
        'tier_price_1_3' => 'float',
        'tier_price_4_7' => 'float',
        'tier_price_8_plus' => 'float',
    ];

    /**
     * Avis pour ce véhicule
     */
    public function reviews()
    {
        return $this->hasMany(Review::class, 'reviewable_id')->where('reviewable_type', 'car');
    }

    /**
     * Réservations de cette voiture
     */
    public function bookings()
    {
        return $this->hasMany(Booking::class, 'car_id');
    }
}
