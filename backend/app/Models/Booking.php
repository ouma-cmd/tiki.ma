<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class Booking extends Model
{
    use HasFactory;

    protected $table = 'bookings';

    /**
     * Workflow des statuts stricts V1.1 :
     * - pending_host : Demande créée, notification envoyée à l'hôte, verrou temporaire sur le calendrier
     * - accepted_payment_pending : Validée par l'hôte, attente paiement total ou acompte client (délai limite)
     * - confirmed : Paiement validé via CMI/Webhook, blocage définitif du calendrier
     * - rejected : Refus explicite de l'hôte
     * - expired : Dépassement du délai de réponse hôte ou paiement client
     * - cancelled : Annulation client ou hôte selon politique figée
     * - disputed : Litige ouvert
     */
    const STATUS_PENDING_HOST = 'pending_host';
    const STATUS_ACCEPTED_PAYMENT_PENDING = 'accepted_payment_pending';
    const STATUS_CONFIRMED = 'confirmed';
    const STATUS_REJECTED = 'rejected';
    const STATUS_EXPIRED = 'expired';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_DISPUTED = 'disputed';

    // Reversements fournisseurs
    const PAYOUT_EN_ATTENTE = 'en_attente';
    const PAYOUT_PRET = 'pret';
    const PAYOUT_PAYE = 'paye';

    protected $fillable = [
        'reference',
        'user_id',
        'client_id',
        'host_id',
        'property_id',
        'car_id',
        'property_name',
        'car_name',
        'pickup_location',
        'first_name',
        'last_name',
        'email',
        'phone',
        'arrival_date',
        'departure_date',
        'guests_count',
        'nights',
        'total_price',
        'total_amount',        // Montant brut total (MAD)
        'gross_amount',        // Alias V1.1 montant brut
        'deposit_amount',      // Avance / acompte perçu en ligne
        'balance_amount',      // Solde restant à régler sur place
        'balance_due',         // Alias V1.1 solde
        'commission_amount',   // Commission Tiki prélevée
        'tiki_commission',     // Alias V1.1 commission
        'payout_amount',       // Montant net reversé au fournisseur/hôte
        'net_provider_amount', // Alias V1.1 net dû
        'payout_status',       // 'en_attente', 'pret', 'paye'
        'cancellation_policy', // 'flexible', 'moderee', 'stricte'
        'expires_at',          // Échéance de réponse ou de paiement
        'rejection_reason',    // Motif en cas de refus
        'pricing_details',
        'status',              // Statut strict du workflow V1.1
        'dispute_status',
        'dispute_reason',
        'dispute_resolution',
        'dispute_refund_amount',
        'dispute_payout_amount',
        'disputed_at',
        'resolved_at',
        'resolved_by',
        'cmi_transaction_id',
        'escrow_status',
    ];

    protected $casts = [
        'pricing_details' => 'array',
        'arrival_date' => 'date',
        'departure_date' => 'date',
        'guests_count' => 'integer',
        'nights' => 'integer',
        'total_price' => 'float',
        'total_amount' => 'float',
        'gross_amount' => 'float',
        'deposit_amount' => 'float',
        'balance_amount' => 'float',
        'balance_due' => 'float',
        'commission_amount' => 'float',
        'tiki_commission' => 'float',
        'payout_amount' => 'float',
        'net_provider_amount' => 'float',
        'expires_at' => 'datetime',
    ];

    protected $appends = [
        'check_in',
        'check_out',
        'start_date',
        'end_date',
        'status_label',
        'payout_status_label',
        'is_blocking_calendar',
        'gross_amount',
        'balance_due',
        'tiki_commission',
        'net_provider_amount',
    ];

    public function getGrossAmountAttribute($value)
    {
        return (float) ($value ?: $this->total_amount ?: $this->total_price ?: 0);
    }

    public function getBalanceDueAttribute($value)
    {
        return (float) ($value ?: $this->balance_amount ?: 0);
    }

    public function getTikiCommissionAttribute($value)
    {
        return (float) ($value ?: $this->commission_amount ?: round($this->gross_amount * 0.08, 2));
    }

    public function getNetProviderAmountAttribute($value)
    {
        return (float) ($value ?: $this->payout_amount ?: round($this->gross_amount * 0.92, 2));
    }

    public function getCheckInAttribute()
    {
        return $this->arrival_date ? $this->arrival_date->format('Y-m-d') : null;
    }

    public function getCheckOutAttribute()
    {
        return $this->departure_date ? $this->departure_date->format('Y-m-d') : null;
    }

    public function getStartDateAttribute()
    {
        return $this->arrival_date ? $this->arrival_date->format('Y-m-d') : null;
    }

    public function getEndDateAttribute()
    {
        return $this->departure_date ? $this->departure_date->format('Y-m-d') : null;
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            self::STATUS_PENDING_HOST => 'En attente de l\'hôte',
            self::STATUS_ACCEPTED_PAYMENT_PENDING => 'Acceptée — Paiement requis',
            self::STATUS_CONFIRMED => 'Confirmée',
            self::STATUS_REJECTED => 'Refusée',
            self::STATUS_EXPIRED => 'Expirée',
            self::STATUS_CANCELLED => 'Annulée',
            self::STATUS_DISPUTED => 'Litige en cours',
            default => ucfirst(str_replace('_', ' ', $this->status ?? 'inconnue')),
        };
    }

    public function getPayoutStatusLabelAttribute()
    {
        return match ($this->payout_status) {
            self::PAYOUT_EN_ATTENTE => 'Reversement en attente',
            self::PAYOUT_PRET => 'Prêt pour virement',
            self::PAYOUT_PAYE => 'Virement effectué',
            default => 'En attente',
        };
    }

    /**
     * Vérifie si cette réservation verrouille actuellement le calendrier
     */
    public function getIsBlockingCalendarAttribute(): bool
    {
        return in_array($this->status, [
            self::STATUS_PENDING_HOST,
            self::STATUS_ACCEPTED_PAYMENT_PENDING,
            self::STATUS_CONFIRMED,
        ]);
    }

    // Relations
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function client()
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function host()
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function property()
    {
        return $this->belongsTo(Property::class);
    }

    public function car()
    {
        return $this->belongsTo(Car::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class, 'booking_id');
    }

    public function resolvedBy()
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    // Scopes utiles
    public function scopeActiveCalendarBlock($query)
    {
        return $query->whereIn('status', [
            self::STATUS_PENDING_HOST,
            self::STATUS_ACCEPTED_PAYMENT_PENDING,
            self::STATUS_CONFIRMED,
        ]);
    }

    public function scopeForHost($query, $hostId)
    {
        return $query->whereHas('property', function ($q) use ($hostId) {
            $q->where('host_id', $hostId)->orWhere('user_id', $hostId);
        });
    }

    public function scopeForFleet($query, $fleetUserId)
    {
        return $query->whereHas('car', function ($q) use ($fleetUserId) {
            $q->where('user_id', $fleetUserId);
        });
    }
}
