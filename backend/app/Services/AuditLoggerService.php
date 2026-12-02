<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AuditLoggerService
{
    /**
     * Enregistre une action d'audit dans la table audit_logs
     *
     * @param int|string|null $userId
     * @param string $action Ex: 'NOUVELLE_RESERVATION', 'VALIDATION_RESERVATION', 'REFUS_RESERVATION'
     * @param string $entityType Ex: 'Booking', 'Logement', 'Véhicule', 'Car', 'Property'
     * @param int|string|null $entityId
     * @param array|string|null $details
     * @param string|null $ipAddress
     * @return void
     */
    public function log(
        $userId,
        string $action,
        string $entityType,
        $entityId = null,
        $details = null,
        ?string $ipAddress = null
    ): void {
        try {
            DB::table('audit_logs')->insert([
                'user_id' => $userId,
                'action' => strtoupper($action),
                'entity_type' => $entityType,
                'entity_id' => $entityId,
                'details' => is_array($details) ? json_encode($details, JSON_UNESCAPED_UNICODE) : (string)$details,
                'ip_address' => $ipAddress ?: request()->ip() ?: '127.0.0.1',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('[AuditLoggerService] Impossible d\'enregistrer le log d\'audit: ' . $e->getMessage());
        }
    }
}
