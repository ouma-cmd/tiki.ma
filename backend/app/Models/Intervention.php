<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Intervention extends Model
{
    use HasFactory;

    protected $table = 'interventions';

    protected $fillable = [
        'property_id',
        'host_id',
        'type',
        'title',
        'description',
        'assigned_to',
        'scheduled_date',
        'scheduled_time',
        'status',
        'completed_at',
        'cost',
    ];

    protected $casts = [
        'property_id' => 'integer',
        'host_id' => 'integer',
        'cost' => 'float',
        'completed_at' => 'datetime',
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
