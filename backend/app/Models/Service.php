<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    use HasFactory;

    protected $table = 'services';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',           // 'airport', 'chauffeur', 'tour', 'self-drive', 'desert', 'events'
        'icon',
        'title',
        'description',
        'price',
    ];
}
