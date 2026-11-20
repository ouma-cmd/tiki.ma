<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    use HasFactory;

    protected $table = 'messages';

    protected $fillable = [
        'conversation_id',
        'sender_id',
        'receiver_id',
        'booking_id',
        'property_id',
        'content',
        'body',
        'message',
        'is_read',
        'read_at',
    ];

    protected $casts = [
        'is_read' => 'boolean',
        'read_at' => 'datetime',
    ];

    protected $appends = [
        'time',
        'message',
        'body',
    ];

    public function getMessageAttribute()
    {
        return $this->attributes['content'] ?? $this->attributes['body'] ?? null;
    }

    public function setMessageAttribute($value)
    {
        $this->attributes['content'] = $value;
        if (!isset($this->attributes['body'])) {
            $this->attributes['body'] = $value;
        }
    }

    public function getBodyAttribute()
    {
        return $this->attributes['body'] ?? $this->attributes['content'] ?? null;
    }

    public function setBodyAttribute($value)
    {
        $this->attributes['body'] = $value;
        if (!isset($this->attributes['content'])) {
            $this->attributes['content'] = $value;
        }
    }

    public function conversation()
    {
        return $this->belongsTo(Conversation::class, 'conversation_id');
    }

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
        if (!$this->created_at) return '';
        if ($this->created_at->isToday()) {
            return $this->created_at->format('H:i');
        }
        if ($this->created_at->isYesterday()) {
            return 'Hier';
        }
        return $this->created_at->format('d M');
    }
}
