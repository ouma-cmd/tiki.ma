<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Property extends Model
{
    use HasFactory;

    protected $table = 'properties';

    protected $fillable = [
        'name',
        'type',          // 'Riad', 'Villa', 'Appartement'
        'city',          // 'Marrakech', 'Casablanca', 'Agadir', etc.
        'price',         // MAD par nuit
        'rating',
        'bedrooms',
        'bathrooms',
        'guests',
        'amenities',     // JSON array
        'tag',           // 'Top Riad', 'Piscine', 'Nouveau'
        'reviewsCount',
        'image',
        'gallery',       // JSON array
        'latitude',
        'longitude',
        'host_id',
    ];

    protected $casts = [
        'amenities' => 'array',
        'gallery' => 'array',
        'price' => 'float',
        'rating' => 'float',
        'bedrooms' => 'integer',
        'bathrooms' => 'integer',
        'guests' => 'integer',
        'reviewsCount' => 'integer',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    /**
     * Hôte propriétaire
     */
    public function host()
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    /**
     * Avis clients pour ce logement
     */
    public function reviews()
    {
        return $this->hasMany(Review::class, 'reviewable_id')->where('reviewable_type', 'property');
    }

    /**
     * Réservations liées à ce logement
     */
    public function bookings()
    {
        return $this->hasMany(Booking::class, 'property_id');
    }
}
