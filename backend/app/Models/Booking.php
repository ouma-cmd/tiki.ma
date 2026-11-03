<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    use HasFactory;

    protected $table = 'bookings';

    protected $fillable = [
        'reference',
        'user_id',
        'property_id',
        'car_id',
        'property_name',
        'car_name',
        'first_name',
        'last_name',
        'email',
        'phone',
        'arrival_date',
        'departure_date',
        'guests_count',
        'nights',
        'total_price',
        'pricing_details',
        'status',          // 'pending', 'confirmed', 'cancelled', 'completed'
    ];

    protected $casts = [
        'pricing_details' => 'array',
        'arrival_date' => 'date',
        'departure_date' => 'date',
        'guests_count' => 'integer',
        'nights' => 'integer',
        'total_price' => 'float',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function property()
    {
        return $this->belongsTo(Property::class);
    }

    public function car()
    {
        return $this->belongsTo(Car::class);
    }
}
