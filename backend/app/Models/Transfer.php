<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transfer extends Model
{
    use HasFactory;

    protected $table = 'transfers';

    protected $fillable = [
        'user_id',
        'airport',
        'flight_number',
        'arrival_time',
        'date_time',
        'vehicle_type',
        'contact_name',
        'contact_phone',
        'status',
        'price',
        'notes',
    ];

    protected $casts = [
        'arrival_time' => 'datetime',
        'date_time' => 'datetime',
        'price' => 'float',
        'user_id' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
