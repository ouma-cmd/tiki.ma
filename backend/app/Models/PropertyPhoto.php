<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PropertyPhoto extends Model
{
    use HasFactory;

    protected $table = 'property_photos';

    protected $fillable = [
        'property_id',
        'url',
        'label',
        'is_cover',
        'sort_order',
        'file_path',
    ];

    protected $casts = [
        'is_cover' => 'boolean',
        'sort_order' => 'integer',
        'property_id' => 'integer',
    ];

    public function property()
    {
        return $this->belongsTo(Property::class, 'property_id');
    }
}
