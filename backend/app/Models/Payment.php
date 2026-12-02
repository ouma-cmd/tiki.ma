<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    use HasFactory;

    protected $table = 'payments';

    protected $fillable = [
        'booking_id',
        'user_id',
        'reference',
        'label',
        'amount',
        'currency',
        'payment_method',
        'type',
        'status',
        'transaction_id',
        'cmi_auth_code',
        'receipt_url',
        'paid_at',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    protected $appends = [
        'amount_mad',
        'cmi_status',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Obtenir le libellé de la prestation (dynamique si non défini dans la colonne)
     */
    public function getResolvedLabelAttribute(): string
    {
        if (!empty($this->attributes['label'])) {
            return $this->attributes['label'];
        }

        if ($this->booking) {
            $b = $this->booking;
            if ($b->property) {
                return $b->property->name ?: ($b->property->title ?: 'Séjour Logement');
            }
            if ($b->car) {
                return trim(($b->car->brand ?? '') . ' ' . ($b->car->model ?? ''));
            }
            if (!empty($b->car_name)) {
                return $b->car_name;
            }
            if (!empty($b->property_name)) {
                return $b->property_name;
            }
        }

        return 'Prestation Mobilité & Séjour Tiki.ma';
    }

    /**
     * Montant formaté en MAD
     */
    public function getAmountMadAttribute(): string
    {
        return number_format((float) ($this->amount ?? 0), 0, ',', ' ') . ' MAD';
    }

    /**
     * Statut CMI formalisé
     */
    public function getCmiStatusAttribute(): string
    {
        $s = strtolower($this->status ?? 'succeeded');
        return match ($s) {
            'succeeded', 'valide', 'paid', 'success' => 'Succeeded',
            'pending', 'en_attente' => 'Pending',
            'failed', 'echec', 'refuse' => 'Failed',
            'refunded', 'rembourse' => 'Refunded',
            default => ucfirst($this->status ?? 'Succeeded'),
        };
    }
}
