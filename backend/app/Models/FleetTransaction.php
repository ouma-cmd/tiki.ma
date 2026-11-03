<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FleetTransaction extends Model
{
    use HasFactory;

    protected $table = 'fleet_transactions';

    protected $fillable = [
        'reference',
        'transaction_date',
        'designation',
        'type',
        'amount',
        'status',
        'status_tag',
        'booking_id',
        'car_id',
    ];

    protected $casts = [
        'transaction_date' => 'date',
        'amount' => 'float',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function car()
    {
        return $this->belongsTo(Car::class);
    }
}
