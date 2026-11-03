<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transfer extends Model
{
    use HasFactory;

    protected $table = 'transfers';

    protected $fillable = [
        'airport',
        'flight_number',
        'date_time',
        'vehicle_type',
        'contact_name',
        'contact_phone',
        'status',
    ];

    protected $casts = [
        'date_time' => 'datetime',
    ];
}
