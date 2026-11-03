<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    use HasFactory;

    protected $table = 'messages';

    protected $fillable = [
        'sender_id',
        'receiver_id',
        'booking_id',
        'property_id',
        'content',
        'is_read',
    ];

    protected $casts = [
        'is_read' => 'boolean',
    ];

    protected $appends = [
        'time',
    ];

    public function sender()
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function receiver()
    {
        return $this->belongsTo(User::class, 'receiver_id');
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function property()
    {
        return $this->belongsTo(Property::class, 'property_id');
    }

    public function getTimeAttribute()
    {
        if (!$this->created_at) {
            return '';
        }

        if ($this->created_at->isToday()) {
            return "Aujourd’hui " . $this->created_at->format('H:i');
        } elseif ($this->created_at->isYesterday()) {
            return "Hier " . $this->created_at->format('H:i');
        }

        return $this->created_at->format('d/m/Y H:i');
    }
}
