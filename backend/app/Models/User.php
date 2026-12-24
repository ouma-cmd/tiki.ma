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
     * Les rôles disponibles dans Tiki V1.1 :
     * - traveler : Voyageur / Client
     * - host : Hôte Immobilier
     * - auto : Loueur / Gestionnaire Flotte Auto
     * - admin : Administrateur Marketplace
     */
    const ROLE_TRAVELER = 'traveler';
    const ROLE_HOST = 'host';
    const ROLE_AUTO = 'auto';
    const ROLE_ADMIN = 'admin';

    protected $fillable = [
        'name',
        'first_name',
        'last_name',
        'birth_date',
        'email',
        'email_verified_at',
        'google_id',
        'password',
        'role',          // Rôle historique / par défaut
        'roles',         // V1.1 : JSON array des rôles cumulés ['traveler', 'host', 'auto']
        'active_role',   // V1.1 : Rôle actuellement actif en session
        'phone',
        'city',
        'email_notifications',
        'sms_notifications',
        'avatar',
        'company_name',
        'license_number',
        'rib',
        'bank_name',
        'provider',
        'provider_id',
        'provider_token',
        'provider_refresh_token',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'birth_date' => 'date:Y-m-d',
        'password' => 'hashed',
        'roles' => 'array',
        'email_notifications' => 'boolean',
        'sms_notifications' => 'boolean',
    ];

    protected $appends = [
        'all_roles',
        'effective_role',
        'full_name',
    ];

    public function getFullNameAttribute(): string
    {
        return $this->name ?? '';
    }

    public function getAllRolesAttribute(): array
    {
        $rolesList = is_array($this->roles) && count($this->roles) > 0
            ? $this->roles
            : [$this->role ?: self::ROLE_TRAVELER];

        // S'assurer que le rôle principal est toujours inclus
        if ($this->role && !in_array($this->role, $rolesList)) {
            $rolesList[] = $this->role;
        }

        return array_values(array_unique($rolesList));
    }

    public function getEffectiveRoleAttribute(): string
    {
        return $this->active_role ?: ($this->role ?: self::ROLE_TRAVELER);
    }

    /**
     * Vérifie si l'utilisateur possède un rôle spécifique
     */
    public function hasRole(string $role): bool
    {
        if ($this->role === self::ROLE_ADMIN || $this->active_role === self::ROLE_ADMIN) {
            return true; // L'administrateur a accès à tout
        }
        return in_array($role, $this->all_roles);
    }

    /**
     * Ajoute un rôle au profil sans duplication de compte
     */
    public function addRole(string $role): self
    {
        $current = $this->all_roles;
        if (!in_array($role, $current)) {
            $current[] = $role;
            $this->roles = array_values($current);
            $this->save();
        }
        return $this;
    }

    // Relations
    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    public function properties()
    {
        return $this->hasMany(Property::class, 'host_id');
    }

    public function cars()
    {
        return $this->hasMany(Car::class, 'user_id');
    }

    public function sentMessages()
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    public function receivedMessages()
    {
        return $this->hasMany(Message::class, 'receiver_id');
    }

    public function favorites()
    {
        return $this->hasMany(Favorite::class);
    }
}
