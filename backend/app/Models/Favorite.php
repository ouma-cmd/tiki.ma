<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Favorite extends Model
{
    use HasFactory;

    protected $table = 'favorites';

    protected $fillable = [
        'user_id',
        'favoritable_type',
        'favoritable_id',
        'property_id',
        'car_id',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'favoritable_id' => 'integer',
        'property_id' => 'integer',
        'car_id' => 'integer',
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
