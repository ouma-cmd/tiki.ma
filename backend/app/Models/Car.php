<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Car extends Model
{
    use HasFactory;

    protected $table = 'cars';

    protected $fillable = [
        'user_id',
        'brand',
        'model',
        'specs',
        'pricePerDay',
        'tag',
        'icon',
        'categories',          // JSON array: ['SUV & 4x4', 'Électrique', ...]
        'agencies',            // JSON array: ['Aéroport Marrakech Menara (RAK)', ...]
        'delivery_zones',      // JSON array V1.1: Multi-zones (Aéroport, Centre-ville, Gare, Domicile)
        'fuel_policy',         // V1.1: 'Plein / Plein', 'Même niveau'
        'mileage_included',    // V1.1: 'Illimité', '250 km / jour'
        'extra_mileage_fee',   // V1.1: 2.50 MAD / km
        'min_driver_age',      // V1.1: 21, 23, 25 ans
        'deposit_amount',      // V1.1: Caution obligatoire (ex: 5000 MAD)
        'checklist_inventory', // V1.1: Checklist d'état des lieux (carrosserie, carburant, km, etc.)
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
        'features',            // JSON array
        'photos',              // JSON array of {url, title, caption}
        'plate',               // Immatriculation
        'driver',              // Chauffeur assigné
        'status',              // 'Disponible', 'En mission', 'En révision'
        'tier_price_1_3',
        'tier_price_4_7',
        'tier_price_8_plus',
        'daily_rate',
        'caution_cmi',
        'mileage_policy',
        'extra_km_price',
        'discount_7_days',
        'discount_14_days',
        'extras',
        'allowed_hubs',
        'delivery_available',
        'delivery_fee',
        'city',
    ];

    protected $casts = [
        'categories' => 'array',
        'agencies' => 'array',
        'delivery_zones' => 'array',
        'checklist_inventory' => 'array',
        'features' => 'array',
        'photos' => 'array',
        'pricePerDay' => 'float',
        'deposit' => 'float',
        'deposit_amount' => 'float',
        'extra_mileage_fee' => 'float',
        'min_driver_age' => 'integer',
        'rating' => 'float',
        'seats' => 'integer',
        'doors' => 'integer',
        'reviewsCount' => 'integer',
        'tier_price_1_3' => 'float',
        'tier_price_4_7' => 'float',
        'tier_price_8_plus' => 'float',
        'daily_rate' => 'float',
        'caution_cmi' => 'float',
        'extra_km_price' => 'float',
        'discount_7_days' => 'integer',
        'discount_14_days' => 'integer',
        'extras' => 'array',
        'allowed_hubs' => 'array',
    ];

    protected $appends = [
        'name',
        'price_per_day',
        'fuel_type',
        'luggage_capacity',
        'images',
        'image',
        'image_url',
        'photo_url',
        'agency',
        'partner',
        'user',
        'caution',
    ];

    public function getNameAttribute()
    {
        return trim(($this->attributes['brand'] ?? '') . ' ' . ($this->attributes['model'] ?? ''));
    }

    public function getPricePerDayAttribute()
    {
        return (float) ($this->attributes['pricePerDay'] ?? 0);
    }

    public function getFuelTypeAttribute()
    {
        return $this->fuel ?: 'Diesel';
    }

    public function getLuggageCapacityAttribute()
    {
        return $this->luggage ?: 3;
    }

    public function getCautionAttribute()
    {
        return $this->deposit_amount ?: ($this->deposit ?: 5000);
    }

    public function getImagesAttribute()
    {
        if (!empty($this->photos) && is_array($this->photos)) {
            return array_values(array_filter(array_map(function ($p) {
                $url = is_array($p) ? ($p['url'] ?? '') : (string) $p;
                if (!empty($url) && preg_match('#/storage/.*#', $url, $m)) {
                    return $m[0];
                }
                return $url;
            }, $this->photos)));
        }
        return [];
    }

    public function getImageAttribute()
    {
        if (!empty($this->photos) && is_array($this->photos) && !empty($this->photos[0])) {
            $first = $this->photos[0];
            $url = is_array($first) ? ($first['url'] ?? '') : (string) $first;
            if (!empty($url)) {
                if (preg_match('#/storage/.*#', $url, $m)) {
                    return $m[0];
                }
                return $url;
            }
        }
        return 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80';
    }

    public function getImageUrlAttribute()
    {
        return $this->image;
    }

    public function getPhotoUrlAttribute()
    {
        return $this->image;
    }

    public function getAgencyAttribute()
    {
        if (!empty($this->agencies) && is_array($this->agencies)) {
            return $this->agencies[0] ?? 'Agence Centrale Tiki';
        }
        return 'Agence Centrale Tiki';
    }

    public function getPartnerAttribute()
    {
        if ($this->user) {
            return [
                'id' => $this->user->id,
                'name' => $this->user->company_name ?: $this->user->name,
                'avatar' => $this->user->avatar,
                'phone' => $this->user->phone,
            ];
        }
        return [
            'id' => 1,
            'name' => 'Flotte Partenaire Officielle',
            'avatar' => null,
            'phone' => '+212 5 22 00 00 00',
        ];
    }

    public function getUserAttribute()
    {
        return $this->user()->first();
    }

    public function getDiscount713DaysAttribute()
    {
        return (int) ($this->discount_7_days ?? 10);
    }

    public function getDiscount14PlusDaysAttribute()
    {
        return (int) ($this->discount_14_days ?? 20);
    }

    // Relations
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }
}
