<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PropertyAvailability extends Model
{
    use HasFactory;

    protected $table = 'property_availabilities';

    protected $fillable = [
        'property_id',
        'host_id',
        'start_date',
        'end_date',
        'status', // 'blocked', 'booked', 'maintenance'
        'custom_price',
        'reason',
    ];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
        'custom_price' => 'float',
    ];

    public function property()
    {
        return $this->belongsTo(Property::class, 'property_id');
    }

    public function host()
    {
        return $this->belongsTo(User::class, 'host_id');
    }
}
