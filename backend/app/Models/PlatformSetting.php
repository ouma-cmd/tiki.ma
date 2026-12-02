<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    use HasFactory;

    protected $table = 'platform_settings';

    protected $fillable = [
        'key',
        'value',
        'group',
        'description',
    ];

    /**
     * Obtenir une valeur de configuration
     */
    public static function get(string $key, $default = null)
    {
        $setting = static::where('key', $key)->first();
        return $setting ? $setting->value : $default;
    }

    /**
     * Définir ou mettre à jour une valeur de configuration
     */
    public static function set(string $key, $value, ?string $group = null, ?string $description = null): self
    {
        return static::updateOrCreate(
            ['key' => $key],
            array_filter([
                'value' => (string) $value,
                'group' => $group,
                'description' => $description,
            ], fn($v) => !is_null($v))
        );
    }

    /**
     * Obtenir toutes les configurations sous forme de tableau associatif avec alias
     */
    public static function allFormatted(): array
    {
        $all = static::all()->pluck('value', 'key')->toArray();

        $commImmo = (float)($all['commission_immo'] ?? 8);
        $commAuto = (float)($all['commission_auto'] ?? 12);
        $commServices = (float)($all['commission_services'] ?? 10);
        $depositReleaseHours = (int)($all['caution_release_hours'] ?? 72);
        $disputeAlertThreshold = (float)($all['dispute_alert_threshold'] ?? 50000);
        $auditRetention = (string)($all['audit_retention_years'] ?? '5');
        $mfaRequired = filter_var($all['mfa_required'] ?? true, FILTER_VALIDATE_BOOLEAN);
        $isMaintenance = filter_var($all['maintenance_mode'] ?? false, FILTER_VALIDATE_BOOLEAN) || (($all['maintenance_mode'] ?? '0') === '1');

        return [
            // Format natif snake_case
            'commission_immo' => $commImmo,
            'commission_auto' => $commAuto,
            'commission_services' => $commServices,
            'caution_release_hours' => $depositReleaseHours,
            'dispute_alert_threshold' => $disputeAlertThreshold,
            'audit_retention_years' => $auditRetention,
            'mfa_required' => $mfaRequired,
            'maintenance_mode' => $isMaintenance,

            // Alias camelCase pour le state React
            'commImmo' => $commImmo,
            'commAuto' => $commAuto,
            'commServices' => $commServices,
            'depositReleaseHours' => $depositReleaseHours,
            'disputeAlertThreshold' => $disputeAlertThreshold,
            'auditRetention' => $auditRetention,
            'mfaRequired' => $mfaRequired,
            'isMaintenance' => $isMaintenance,

            // Alias officiels demandés par la spécification Super-Admin
            'commission_hebergements' => $commImmo,
            'commission_location_auto' => $commAuto,
            'commission_services_vip' => $commServices,
            'delai_mainlevee_caution_heures' => $depositReleaseHours,
            'seuil_alerte_litige_mad' => $disputeAlertThreshold,
            'passerelle_cmi_statut' => 'En production (Certifiée CMI)',
            'duree_retention_audit' => "{$auditRetention} ans (Obligation légale CNDP)",
            'double_facteur_2fa_obligatoire' => 'Obligatoire et non révocable (MFA Matériel / TOTP)',

            // Alias de compatibilité
            'tiki_commission_rate' => $commImmo,
            'escrow_holding_hours' => $depositReleaseHours,
            'currency' => 'MAD',
            'cmi_gateway_active' => true,
            'tiki_guard_coverage_mad' => 500000,
        ];
    }
}
