<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PropertyPriceRule extends Model
{
    use HasFactory;

    protected $table = 'property_price_rules';

    protected $fillable = [
        'property_id',
        'host_id',
        'property_name',
        'base_price',
        'weekend_increase_pct',
        'cleaning_fee',
        'weekly_discount_pct',
        'monthly_discount_pct',
        'min_stay_days',
        'seasonal_adjustments',
    ];

    protected $casts = [
        'base_price' => 'float',
        'weekend_increase_pct' => 'integer',
        'cleaning_fee' => 'float',
        'weekly_discount_pct' => 'integer',
        'monthly_discount_pct' => 'integer',
        'min_stay_days' => 'integer',
        'seasonal_adjustments' => 'array',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class, 'property_id');
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    /**
     * Retourne les règles saisonnières par défaut si aucune n'est encore configurée
     */
    public static function defaultSeasonalRules(float $basePrice = 1200): array
    {
        return [
            [
                'id' => 1,
                'name' => "Vacances de Fin d'Année",
                'start_date' => '12-20',
                'end_date' => '01-05',
                'date_label' => '20 déc. — 05 janv.',
                'markup_pct' => 30,
                'fixed_price' => round($basePrice * 1.30),
                'status' => 'active',
            ],
            [
                'id' => 2,
                'name' => 'Printemps & Pâques',
                'start_date' => '04-01',
                'end_date' => '04-30',
                'date_label' => '01 avr. — 30 avr.',
                'markup_pct' => 15,
                'fixed_price' => round($basePrice * 1.15),
                'status' => 'active',
            ],
            [
                'id' => 3,
                'name' => 'Saison Estivale',
                'start_date' => '07-01',
                'end_date' => '08-31',
                'date_label' => '01 juil. — 31 août',
                'markup_pct' => 25,
                'fixed_price' => round($basePrice * 1.25),
                'status' => 'active',
            ],
        ];
    }
}
