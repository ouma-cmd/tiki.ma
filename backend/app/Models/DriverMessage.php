<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DriverMessage extends Model
{
    use HasFactory;

    protected $table = 'driver_messages';

    protected $fillable = [
        'booking_id',
        'driver_name',
        'message',
        'sender_type',
        'is_read',
    ];

    protected $casts = [
        'is_read' => 'boolean',
    ];

    protected $appends = [
        'time',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function getTimeAttribute()
    {
        return $this->created_at ? $this->created_at->format('H:i') : '';
    }
}
