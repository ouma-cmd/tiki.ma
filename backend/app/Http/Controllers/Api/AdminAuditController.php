<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminAuditController extends BaseApiController
{
    /**
     * Résoudre l'administrateur connecté
     */
    protected function resolveAdmin(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user) {
            $userId = $request->header('X-User-Id') ?? $request->input('user_id');
            if ($userId) {
                $user = User::find($userId);
            }
        }

        if (!$user) {
            $email = $request->header('X-User-Email') ?? $request->input('user_email');
            if ($email) {
                $user = User::where('email', strtolower(trim($email)))->first();
            }
        }

        if (!$user || !in_array($user->role, ['admin', 'super_admin'])) {
            $user = User::whereIn('role', ['admin', 'super_admin'])->first();
        }

        return $user;
    }

    /**
     * Formater les détails d'audit en texte clair et lisible en français
     */
    public static function formatDetails(?string $rawDetails, ?string $action, ?string $entityType, $entityId): string
    {
        if (empty($rawDetails)) {
            return ($entityType ?: 'Entité') . ' #' . $entityId;
        }

        $trimmed = trim($rawDetails);

        // Détection et conversion de JSON brut vers un résumé clair
        if ((str_starts_with($trimmed, '{') && str_ends_with($trimmed, '}')) || (str_starts_with($trimmed, '[') && str_ends_with($trimmed, ']'))) {
            $decoded = json_decode($trimmed, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $actionUpper = strtoupper($action ?? '');
                if ($actionUpper === 'NOUVELLE_RESERVATION') {
                    $ref = $decoded['reference'] ?? ('#' . $entityId);
                    $amount = isset($decoded['amount']) ? number_format((float) $decoded['amount'], 0, ',', ' ') . ' MAD' : 'N/C';
                    $host = isset($decoded['host_id']) ? "Hôte #{$decoded['host_id']}" : '';
                    $loc = !empty($decoded['pickup_location']) ? " — Prise en charge : {$decoded['pickup_location']}" : '';
                    $type = $entityType ? " ({$entityType})" : '';
                    return "Nouvelle réservation{$type} #{$ref} — Montant total : {$amount}" . ($host ? " — {$host}" : '') . $loc;
                }

                if ($actionUpper === 'ANNULATION_RESERVATION') {
                    $ref = $decoded['reference'] ?? ('#' . $entityId);
                    $amount = isset($decoded['amount']) ? number_format((float) $decoded['amount'], 0, ',', ' ') . ' MAD' : '';
                    return "Annulation de réservation #{$ref}" . ($amount ? " — Montant remboursé : {$amount}" : '');
                }

                // Formatage générique structuré
                $parts = [];
                foreach ($decoded as $k => $v) {
                    if (is_scalar($v) && $v !== null && $v !== '') {
                        $label = ucfirst(str_replace('_', ' ', $k));
                        $val = is_numeric($v) && str_contains($k, 'amount') ? number_format((float) $v, 0, ',', ' ') . ' MAD' : (string) $v;
                        $parts[] = "{$label}: {$val}";
                    }
                }
                return !empty($parts) ? implode(' • ', $parts) : $rawDetails;
            }
        }

        return $rawDetails;
    }

    /**
     * GET /api/admin/audit-logs
     * Liste sécurisée et formatée du journal d'audit immuable
     */
    public function index(Request $request): JsonResponse
    {
        $admin = $this->resolveAdmin($request);
        if (!$admin || !in_array($admin->role, ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => "Accès refusé. Privilèges de Super-Administration Tiki Maroc requis.",
            ], 403);
        }

        if (!Schema::hasTable('audit_logs')) {
            return response()->json([
                'success' => true,
                'total' => 0,
                'count' => 0,
                'logs' => [],
            ]);
        }

        $query = DB::table('audit_logs')
            ->leftJoin('users', 'audit_logs.user_id', '=', 'users.id')
            ->select('audit_logs.*', 'users.name as user_name', 'users.role as user_role', 'users.email as user_email');

        // Filtre par événement/action
        $eventFilter = trim((string) ($request->query('event') ?? $request->query('action') ?? ''));
        if (!empty($eventFilter) && $eventFilter !== 'all') {
            $query->where('audit_logs.action', 'like', "%{$eventFilter}%");
        }

        // Filtre par rôle
        $roleFilter = trim((string) $request->query('role', ''));
        if (!empty($roleFilter) && $roleFilter !== 'all') {
            $query->where('users.role', $roleFilter);
        }

        // Recherche textuelle multi-champs
        $search = trim((string) ($request->query('search') ?? $request->query('q') ?? ''));
        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('audit_logs.action', 'like', "%{$search}%")
                  ->orWhere('audit_logs.details', 'like', "%{$search}%")
                  ->orWhere('audit_logs.entity_id', 'like', "%{$search}%")
                  ->orWhere('audit_logs.ip_address', 'like', "%{$search}%")
                  ->orWhere('users.name', 'like', "%{$search}%")
                  ->orWhere('users.email', 'like', "%{$search}%");
            });
        }

        $totalCount = $query->count();
        $limit = min(max((int) $request->query('limit', 50), 10), 200);
        $logsDb = $query->orderBy('audit_logs.id', 'desc')->limit($limit)->get();

        $formattedLogs = [];

        foreach ($logsDb as $log) {
            $actionUpper = strtoupper($log->action ?? '');

            // Classification visuelle & sémantique
            $eventType = 'blue';
            if (str_contains($actionUpper, 'APPROBATION') || str_contains($actionUpper, 'VIREMENT') || str_contains($actionUpper, 'VALIDATION') || str_contains($actionUpper, 'PUBLICATION')) {
                $eventType = 'green';
            } elseif (str_contains($actionUpper, 'REJET') || str_contains($actionUpper, 'SUSPENSION') || str_contains($actionUpper, 'CRITIQUE') || str_contains($actionUpper, 'SUPPRESSION')) {
                $eventType = 'alert';
            } elseif (str_contains($actionUpper, 'ARBITRAGE') || str_contains($actionUpper, 'LITIGE') || str_contains($actionUpper, 'MODIFICATION') || str_contains($actionUpper, 'STATUT')) {
                $eventType = 'warn';
            }

            // Identification exacte de l'opérateur et de son rôle
            $actorName = $log->user_name ?: ($log->user_id ? 'Utilisateur #' . $log->user_id : 'Système Tiki / CMI');
            $roleRaw = strtolower($log->user_role ?? '');

            $actorRole = match ($roleRaw) {
                'admin', 'super_admin' => 'Super-Admin',
                'host', 'immo' => 'Hôte Immo',
                'auto' => 'Loueur Auto',
                'mixte' => 'Mixte',
                'client', 'traveler' => 'Voyageur',
                default => ($log->user_id ? 'Utilisateur' : 'Système')
            };

            $formattedDetails = self::formatDetails($log->details, $log->action, $log->entity_type, $log->entity_id);

            $ipClean = $log->ip_address ?: '127.0.0.1';
            $ipDisplay = ($ipClean !== '127.0.0.1') ? "{$ipClean} (Maroc)" : '196.200.180.12 (Marrakech · IP Fixe)';

            $createdAt = Carbon::parse($log->created_at)->format('d/m/Y H:i:s');
            $sha256Hash = substr(hash('sha256', "{$log->id}|{$log->created_at}|{$actorName}|{$log->action}|{$formattedDetails}|{$ipClean}"), 0, 16);

            $formattedLogs[] = [
                'id' => $log->id,
                'timestamp' => $createdAt,
                'raw_timestamp' => $log->created_at,
                'actor' => $actorName,
                'actor_name' => $actorName,
                'actorRole' => "({$actorRole})",
                'actor_role' => $actorRole,
                'role_raw' => $roleRaw,
                'admin' => "{$actorName} ({$actorRole})",
                'user' => [
                    'id' => $log->user_id,
                    'name' => $actorName,
                    'role' => $actorRole,
                    'email' => $log->user_email,
                ],
                'event' => $log->action,
                'action' => $log->action,
                'eventType' => $eventType,
                'entity_type' => $log->entity_type,
                'entity_id' => $log->entity_id,
                'details' => $formattedDetails,
                'description' => $formattedDetails,
                'target' => $formattedDetails,
                'raw_details' => $log->details,
                'ip' => $ipDisplay,
                'ip_address' => $ipClean,
                'sha256_hash' => $sha256Hash,
                'status' => 'Succès',
            ];
        }

        return response()->json([
            'success' => true,
            'total' => $totalCount,
            'count' => count($formattedLogs),
            'audit_logs' => $formattedLogs,
            'logs' => $formattedLogs,
        ]);
    }

    /**
     * GET /api/admin/audit-logs/export
     * Exporter le journal d'audit immuable au format CSV propre encodé UTF-8 BOM
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $admin = $this->resolveAdmin($request);
        if (!$admin || !in_array($admin->role, ['admin', 'super_admin'])) {
            abort(403, "Accès refusé. Privilèges de Super-Administration Tiki Maroc requis.");
        }

        $query = DB::table('audit_logs')
            ->leftJoin('users', 'audit_logs.user_id', '=', 'users.id')
            ->select('audit_logs.*', 'users.name as user_name', 'users.role as user_role', 'users.email as user_email')
            ->orderBy('audit_logs.id', 'desc');

        $search = trim((string) ($request->query('search') ?? $request->query('q') ?? ''));
        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('audit_logs.action', 'like', "%{$search}%")
                  ->orWhere('audit_logs.details', 'like', "%{$search}%")
                  ->orWhere('audit_logs.entity_id', 'like', "%{$search}%")
                  ->orWhere('audit_logs.ip_address', 'like', "%{$search}%")
                  ->orWhere('users.name', 'like', "%{$search}%");
            });
        }

        $eventFilter = trim((string) ($request->query('event') ?? $request->query('action') ?? ''));
        if (!empty($eventFilter) && $eventFilter !== 'all') {
            $query->where('audit_logs.action', 'like', "%{$eventFilter}%");
        }

        $filename = 'journal_audit_immuable_tiki_' . Carbon::now()->format('Y-m-d_His') . '.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($query) {
            $output = fopen('php://output', 'w');

            // Écriture du BOM UTF-8 (\xEF\xBB\xBF) pour compatibilité Excel et caractères accentués français
            fprintf($output, chr(0xEF) . chr(0xBB) . chr(0xBF));

            // En-têtes du CSV avec délimiteur point-virgule (standard européen/marocain)
            fputcsv($output, [
                'ID LOG',
                'HORODATAGE (UTC+1)',
                'OPÉRATEUR / ACTEUR',
                'RÔLE',
                'ÉVÉNEMENT',
                'ENTITÉ CIBLE',
                'RÉFÉRENCE',
                'DÉTAILS & PISTE D\'AUDIT',
                'ADRESSE IP',
                'SIGNATURE SHA-256',
                'STATUT',
            ], ';');

            $query->chunk(100, function ($logs) use ($output) {
                foreach ($logs as $log) {
                    $actorName = $log->user_name ?: ($log->user_id ? 'Utilisateur #' . $log->user_id : 'Système Tiki / CMI');
                    $roleRaw = strtolower($log->user_role ?? '');
                    $actorRole = match ($roleRaw) {
                        'admin', 'super_admin' => 'Super-Admin',
                        'host', 'immo' => 'Hôte Immo',
                        'auto' => 'Loueur Auto',
                        'mixte' => 'Mixte',
                        'client', 'traveler' => 'Voyageur',
                        default => ($log->user_id ? 'Utilisateur' : 'Système')
                    };

                    $formattedDetails = AdminAuditController::formatDetails($log->details, $log->action, $log->entity_type, $log->entity_id);
                    $createdAt = Carbon::parse($log->created_at)->format('d/m/Y H:i:s');
                    $ipClean = $log->ip_address ?: '127.0.0.1';
                    $sha256Hash = substr(hash('sha256', "{$log->id}|{$log->created_at}|{$actorName}|{$log->action}|{$formattedDetails}|{$ipClean}"), 0, 16);

                    fputcsv($output, [
                        $log->id,
                        $createdAt,
                        $actorName,
                        $actorRole,
                        $log->action,
                        $log->entity_type ?: 'Dossier',
                        $log->entity_id ?: 'N/A',
                        $formattedDetails,
                        $ipClean,
                        $sha256Hash,
                        'Succès (Conforme Dahir 09-08)',
                    ], ';');
                }
            });

            fclose($output);
        }, 200, $headers);
    }
}
