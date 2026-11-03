<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Les attributs assignables en masse.
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role', // 'traveler', 'host', 'auto', 'admin'
        'phone',
        'avatar',
        'company_name',
        'license_number',
        'rib',
        'bank_name',
    ];

    /**
     * Les attributs cachés lors de la sérialisation JSON.
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Casts d'attributs.
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    /**
     * Réservations effectuées par cet utilisateur
     */
    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    /**
     * Biens immobiliers gérés (si hôte)
     */
    public function properties()
    {
        return $this->hasMany(Property::class, 'host_id');
    }

    public function sentMessages()
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    public function receivedMessages()
    {
        return $this->hasMany(Message::class, 'receiver_id');
    }
}
