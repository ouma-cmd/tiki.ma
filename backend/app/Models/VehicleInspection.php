<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VehicleInspection extends Model
{
    use HasFactory;

    protected $table = 'vehicle_inspections';

    protected $fillable = [
        'car_id',
        'booking_id',
        'host_id',
        'booking_reference',
        'vehicle_title',
        'registration_plate',
        'client_name',
        'client_phone',
        'inspection_type',
        'mileage',
        'fuel_level',
        'body_condition',
        'tires_condition',
        'accessories',
        'observations',
        'signature_certified',
        'status',
        'location',
        'scheduled_time',
        'scheduled_date',
    ];

    protected $casts = [
        'accessories' => 'array',
        'signature_certified' => 'boolean',
        'mileage' => 'integer',
        'scheduled_date' => 'date',
    ];

    public function car()
    {
        return $this->belongsTo(Car::class);
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function host()
    {
        return $this->belongsTo(User::class, 'host_id');
    }
}
