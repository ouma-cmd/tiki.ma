<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    use HasFactory;

    protected $table = 'reviews';

    protected $fillable = [
        'reviewable_type',  // 'property', 'car', 'user'
        'reviewable_id',
        'user_id',
        'property_id',
        'car_id',
        'author',
        'avatar',
        'date',
        'rating',
        'comment',
        'label',            // pour les critères (ex: 'Propreté')
        'score',            // score en % (ex: 98)
    ];

    protected $casts = [
        'rating' => 'float',
        'score' => 'integer',
        'reviewable_id' => 'integer',
        'property_id' => 'integer',
        'car_id' => 'integer',
        'user_id' => 'integer',
    ];

    protected $appends = [
        'user',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function property()
    {
        return $this->belongsTo(Property::class, 'property_id');
    }

    public function car()
    {
        return $this->belongsTo(Car::class, 'car_id');
    }

    public function getUserAttribute()
    {
        if ($this->user_id && $this->relationLoaded('user') && $this->getRelation('user')) {
            return $this->getRelation('user');
        }

        return [
            'name' => $this->author ?: 'Voyageur Tiki',
            'avatar' => $this->avatar ?: 'VT',
        ];
    }
}
