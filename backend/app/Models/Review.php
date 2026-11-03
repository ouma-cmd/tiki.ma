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
    ];
}
