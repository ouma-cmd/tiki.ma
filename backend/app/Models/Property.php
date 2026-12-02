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
        'title',
        'type',              // 'Riad', 'Villa', 'Appartement'
        'city',              // 'Marrakech', 'Casablanca', 'Agadir', etc.
        'price',             // MAD par nuit
        'rating',
        'bedrooms',
        'bathrooms',
        'guests',
        'exact_capacity',    // V1.1: Capacité d'accueil exacte
        'check_in_time',     // V1.1: Horaires d'arrivée (ex: 15:00)
        'check_out_time',    // V1.1: Horaires de départ (ex: 11:00)
        'cleaning_fee',      // V1.1: Frais de ménage
        'stay_taxes',        // V1.1: Taxes de séjour par nuit
        'house_rules',       // V1.1: Règles de séjour (JSON)
        'amenities',         // JSON array
        'tag',               // 'Top Riad', 'Piscine', 'Nouveau'
        'reviewsCount',
        'image',
        'gallery',           // JSON array
        'images',            // JSON array
        'latitude',
        'longitude',
        'host_id',
        'user_id',
        'status',            // 'actif', 'pause', 'attente', 'rejetee'
        'moderation_status', // 'pending', 'approved', 'rejected'
        'is_online',         // boolean
        'rejection_reason',
    ];

    protected $casts = [
        'is_online' => 'boolean',
        'amenities' => 'array',
        'gallery' => 'array',
        'images' => 'array',
        'house_rules' => 'array',
        'price' => 'float',
        'cleaning_fee' => 'float',
        'stay_taxes' => 'float',
        'rating' => 'float',
        'bedrooms' => 'integer',
        'bathrooms' => 'integer',
        'guests' => 'integer',
        'exact_capacity' => 'integer',
        'reviewsCount' => 'integer',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    protected $appends = [
        'title',
        'price_per_night',
        'max_guests',
        'surface_area',
        'description',
        'images',
        'host',
        'photos_count',
        'photosCount',
    ];

    public function getTitleAttribute()
    {
        return $this->attributes['title'] ?? ($this->attributes['name'] ?? $this->name);
    }

    public function getPricePerNightAttribute()
    {
        return (float) ($this->price ?? 0);
    }

    public function getMaxGuestsAttribute()
    {
        return $this->exact_capacity ?: ($this->guests ?: 4);
    }

    public function getSurfaceAreaAttribute()
    {
        return max(75, ($this->bedrooms ?: 2) * 55);
    }

    public function getDescriptionAttribute()
    {
        return "Splendide {$this->type} situé à {$this->city}, offrant un cadre exceptionnel avec tout le confort moderne Tiki.";
    }

    public function getImagesAttribute()
    {
        if (!empty($this->gallery) && is_array($this->gallery)) {
            return $this->gallery;
        }
        if (!empty($this->attributes['images'])) {
            $decoded = json_decode($this->attributes['images'], true);
            if (is_array($decoded) && count($decoded) > 0) return $decoded;
        }
        if ($this->image) {
            return [$this->image];
        }
        return [];
    }

    public function getHostAttribute()
    {
        $h = $this->relationLoaded('host') ? $this->getRelation('host') : ($this->hostUser ?: $this->user);
        if ($h && $h->id) {
            return [
                'id' => $h->id,
                'name' => $h->name,
                'avatar' => $h->avatar,
                'phone' => $h->phone,
                'company_name' => $h->company_name,
                'email' => $h->email,
            ];
        }
        return [
            'id' => 12,
            'name' => 'Youssef Benkirane',
            'avatar' => null,
            'phone' => '+212 6 61 00 00 00',
            'company_name' => 'Dar Moucha Hospitality',
            'email' => 'hote@tiki.ma',
        ];
    }

    // Relations
    public function host()
    {
        return $this->belongsTo(User::class, 'host_id')->withDefault([
            'id' => 12,
            'name' => 'Youssef Benkirane',
            'company_name' => 'Dar Moucha Hospitality',
            'email' => 'hote@tiki.ma',
        ]);
    }

    public function hostUser()
    {
        return $this->host();
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    public function availabilities()
    {
        return $this->hasMany(PropertyAvailability::class, 'property_id');
    }

    public function priceRule()
    {
        return $this->hasOne(PropertyPriceRule::class, 'property_id');
    }

    public function getPhotosCountAttribute()
    {
        if ($this->relationLoaded('photos')) {
            return $this->photos->count();
        }
        $count = $this->photos()->count();
        if ($count > 0) {
            return $count;
        }
        $gallery = $this->gallery;
        if (is_array($gallery) && count($gallery) > 0) {
            return count($gallery);
        }
        return $this->image ? 1 : 0;
    }

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }

    public function photos()
    {
        return $this->hasMany(PropertyPhoto::class, 'property_id')->orderBy('is_cover', 'desc')->orderBy('sort_order', 'asc')->orderBy('id', 'asc');
    }
}
