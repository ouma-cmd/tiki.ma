<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CarHub extends Model
{
    use HasFactory;

    protected $table = 'car_hubs';

    protected $fillable = [
        'car_id',
        'host_id',
        'hub_key',
        'hub_name',
        'is_active',
        'extra_fee',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'extra_fee' => 'decimal:2',
    ];

    public function car()
    {
        return $this->belongsTo(Car::class);
    }
}
