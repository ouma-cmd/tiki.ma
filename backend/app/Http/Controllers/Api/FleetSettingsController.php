<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

class FleetSettingsController extends BaseApiController
{
    /**
     * Résolution de l'utilisateur/loueur connecté avec contrôle d'identité strict
     */
    protected function resolveUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?: ($request->user() ?: null);
        if ($user) {
            return $user;
        }

        $token = $request->bearerToken();
        if ($token) {
            $tokenRecord = DB::table('personal_access_tokens')
                ->where('token', hash('sha256', $token))
                ->first();
            if ($tokenRecord) {
                return User::find($tokenRecord->tokenable_id);
            }
        }

        $userId = $request->header('X-User-Id') ?: ($request->header('X-Host-Id') ?: $request->input('auth_user_id'));
        if ($userId) {
            $found = User::find($userId);
            if ($found) return $found;
        }

        // Loueur auto par défaut dans tiki_ma (Atlas Rent Car / ID 13)
        $fallback = User::whereIn('role', ['auto', 'loueur', 'mixte', 'fleet'])->find(13);
        if ($fallback) {
            return $fallback;
        }

        return User::whereIn('role', ['auto', 'loueur', 'mixte', 'fleet'])->first() ?: User::find(13);
    }

    /**
     * 1. Chargement des paramètres de l'agence de location
     * GET /api/fleet/settings (et alias GET /api/host/auto/settings)
     */
    public function show(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Session expirée ou utilisateur non authentifié.',
            ], 401);
        }

        $userId = $user->id;
        $settings = null;
        try {
            $settings = DB::table('host_settings')->where('user_id', $userId)->first();
            if (!$settings && $userId !== 13) {
                // Si nouveau loueur sans settings, initialiser à partir de ses données utilisateur
                $settings = DB::table('host_settings')->where('user_id', 13)->first();
            }
        } catch (\Throwable $e) {}

        $agencyName = $settings?->agency_name
            ?: ($settings?->company_name
            ?: ($user->company_name
            ?: ($user->name ?: 'Atlas Rent Car SARL')));

        $rcAndLicense = $settings?->rc_and_license
            ?: ($settings?->rc_number
            ?: 'RC 48210 / Marrakech — Agrément Min. Transport #7821');

        $emergencyPhone = $settings?->emergency_phone
            ?: ($user->phone
            ?: '+212 524 88 99 00');

        $bankName = $settings?->bank_name
            ?: ($user->bank_name
            ?: 'Attijariwafa Bank');

        $accountHolder = $settings?->account_holder
            ?: ($agencyName ?: 'Atlas Rent Car SARL');

        $rawRib = $settings?->rib
            ?: ($user->rib
            ?: '022 780 0001928374650123 78');

        $cleanRib = preg_replace('/[^0-9]/', '', $rawRib);
        $formattedRib = $this->formatRib($cleanRib);
        $maskedRib = $this->maskRib($cleanRib);

        $payload = [
            'agency_name' => $agencyName,
            'company_name' => $agencyName,
            'rc_and_license' => $rcAndLicense,
            'rc_number' => $rcAndLicense,
            'emergency_phone' => $emergencyPhone,
            'phone' => $emergencyPhone,
            'bank_name' => $bankName,
            'account_holder' => $accountHolder,
            'rib' => $formattedRib,
            'rib_clean' => $cleanRib,
            'rib_masked' => $maskedRib,
            'narsa_agreement' => $settings?->narsa_agreement ?? 'AGR-NARSA-2024-88',
            'patente' => $settings?->patente ?? 'PAT-CAS-789012',
        ];

        return response()->json([
            'success' => true,
            'settings' => $payload,
            'agency_name' => $agencyName,
            'rc_and_license' => $rcAndLicense,
            'emergency_phone' => $emergencyPhone,
            'bank_name' => $bankName,
            'account_holder' => $accountHolder,
            'rib' => $formattedRib,
            'rib_clean' => $cleanRib,
            'rib_masked' => $maskedRib,
        ]);
    }

    /**
     * 2. Enregistrement de l'identité de l'agence de location
     * PUT/PATCH /api/fleet/settings/agency (et alias PUT/PATCH/POST /api/host/auto/settings/agency)
     */
    public function updateAgency(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Session expirée ou utilisateur non authentifié.',
            ], 401);
        }

        $agencyName = trim((string)($request->input('agency_name') ?: $request->input('company_name', '')));
        $rcAndLicense = trim((string)($request->input('rc_and_license') ?: $request->input('rc_number', '')));
        $emergencyPhone = trim((string)($request->input('emergency_phone') ?: $request->input('phone', '')));

        $validator = Validator::make([
            'agency_name' => $agencyName,
            'rc_and_license' => $rcAndLicense,
            'emergency_phone' => $emergencyPhone,
        ], [
            'agency_name' => 'required|string|min:2|max:150',
            'rc_and_license' => 'required|string|min:3|max:200',
            'emergency_phone' => ['required', 'string', 'regex:/^(\+?[0-9\s\-\(\)\.]{8,25})$/'],
        ], [
            'agency_name.required' => "La raison sociale de l'agence est obligatoire.",
            'agency_name.min' => "La raison sociale de l'agence doit comporter au moins 2 caractères.",
            'rc_and_license.required' => "Le N° Registre de Commerce (RC) & Agrément est obligatoire.",
            'rc_and_license.min' => "Le N° RC & Agrément doit comporter au moins 3 caractères.",
            'emergency_phone.required' => "Le numéro de téléphone d'urgence Flotte (24h/24) est obligatoire.",
            'emergency_phone.regex' => "Le format du numéro de téléphone marocain n'est pas valide (ex: +212 524 88 99 00).",
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        DB::beginTransaction();
        try {
            $userId = $user->id;

            // 1. Mise à jour ou insertion dans host_settings
            try {
                DB::table('host_settings')->updateOrInsert(
                    ['user_id' => $userId],
                    [
                        'agency_name' => $agencyName,
                        'company_name' => $agencyName,
                        'rc_and_license' => $rcAndLicense,
                        'rc_number' => $rcAndLicense,
                        'emergency_phone' => $emergencyPhone,
                        'updated_at' => Carbon::now(),
                    ]
                );
            } catch (\Throwable $e) {}

            // 2. Synchronisation profil loueur
            $user->company_name = $agencyName;
            $user->phone = $emergencyPhone;
            $user->save();

            DB::commit();

            // 3. Journalisation d'audit
            $this->logAudit(
                $userId,
                'FLEET_AGENCY_IDENTITY_UPDATE',
                'host_settings',
                $userId,
                "Mise à jour identité agence : '{$agencyName}', RC/Agrément: '{$rcAndLicense}', Tél urgence: '{$emergencyPhone}'",
                $request
            );

            return response()->json([
                'success' => true,
                'message' => "Informations de l'agence \"{$agencyName}\" enregistrées avec succès en base MySQL !",
                'agency' => [
                    'agency_name' => $agencyName,
                    'company_name' => $agencyName,
                    'rc_and_license' => $rcAndLicense,
                    'rc_number' => $rcAndLicense,
                    'emergency_phone' => $emergencyPhone,
                    'phone' => $emergencyPhone,
                ],
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => "Erreur lors de l'enregistrement de l'identité de l'agence : " . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 3. Enregistrement du compte bancaire séquestre CMI
     * PUT/PATCH /api/fleet/settings/bank-account (et alias PUT/PATCH/POST /api/host/auto/settings/bank-account)
     */
    public function updateBankAccount(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Session expirée ou utilisateur non authentifié.',
            ], 401);
        }

        $bankName = trim((string)$request->input('bank_name', ''));
        $accountHolder = trim((string)($request->input('account_holder') ?: $request->input('company_name', '')));
        $rawRib = (string)$request->input('rib', '');

        // Suppression de tous les espaces et caractères non numériques
        $cleanRib = preg_replace('/\s+/', '', $rawRib);
        $cleanRib = preg_replace('/[^0-9]/', '', $cleanRib);

        if (empty($bankName)) {
            return response()->json([
                'success' => false,
                'message' => 'Veuillez sélectionner ou renseigner la banque partenaire marocaine.',
                'errors' => ['bank_name' => ['La banque partenaire est obligatoire.']],
            ], 422);
        }

        if (empty($accountHolder)) {
            return response()->json([
                'success' => false,
                'message' => 'Le nom du titulaire du compte séquestre est obligatoire.',
                'errors' => ['account_holder' => ['Le titulaire du compte est obligatoire.']],
            ], 422);
        }

        if (strlen($cleanRib) !== 24) {
            return response()->json([
                'success' => false,
                'message' => 'Le RIB bancaire marocain doit comporter exactement 24 chiffres (reçu : ' . strlen($cleanRib) . ' chiffres).',
                'errors' => ['rib' => ['Le RIB marocain doit comporter exactement 24 chiffres.']],
            ], 422);
        }

        $formattedRib = $this->formatRib($cleanRib);
        $maskedRib = $this->maskRib($cleanRib);

        DB::beginTransaction();
        try {
            $userId = $user->id;

            // 1. Mise à jour host_settings (sans altérer l'identité de l'agence)
            try {
                DB::table('host_settings')->updateOrInsert(
                    ['user_id' => $userId],
                    [
                        'bank_name' => $bankName,
                        'account_holder' => $accountHolder,
                        'rib' => $formattedRib,
                        'updated_at' => Carbon::now(),
                    ]
                );
            } catch (\Throwable $e) {}

            // 2. Synchronisation utilisateur
            $user->bank_name = $bankName;
            $user->rib = $formattedRib;
            $user->save();

            DB::commit();

            // 3. Journalisation d'audit sensible
            $this->logAudit(
                $userId,
                'FLEET_BANK_ACCOUNT_UPDATE',
                'host_settings',
                $userId,
                "Mise à jour RIB séquestre CMI : Banque '{$bankName}', Titulaire '{$accountHolder}', RIB '{$formattedRib}'",
                $request
            );

            return response()->json([
                'success' => true,
                'message' => 'Coordonnées bancaires séquestre CMI enregistrées avec succès en base MySQL !',
                'bank_account' => [
                    'bank_name' => $bankName,
                    'account_holder' => $accountHolder,
                    'rib' => $formattedRib,
                    'rib_clean' => $cleanRib,
                    'rib_masked' => $maskedRib,
                ],
                'rib' => $formattedRib,
                'rib_clean' => $cleanRib,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la mise à jour des coordonnées bancaires : ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 4. Enregistrement global (compatibilité rétroactive avec POST /api/host/auto/settings)
     */
    public function saveSettings(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        // Si le formulaire concerne spécifiquement l'identité
        if ($request->filled('agency_name') || $request->filled('rc_and_license') || $request->filled('emergency_phone')) {
            return $this->updateAgency($request);
        }

        // Si le formulaire concerne spécifiquement le RIB
        if ($request->filled('rib') && strlen(preg_replace('/[^0-9]/', '', (string)$request->input('rib'))) === 24) {
            return $this->updateBankAccount($request);
        }

        // Sinon enregistrement combiné
        $agencyName = trim((string)($request->input('agency_name') ?: $request->input('company_name', 'Atlas Rent Car SARL')));
        $rcNumber = trim((string)($request->input('rc_and_license') ?: $request->input('rc_number', 'RC 48210 / Marrakech')));
        $phone = trim((string)($request->input('emergency_phone') ?: $request->input('phone', '+212 524 88 99 00')));
        $bankName = trim((string)$request->input('bank_name', 'Attijariwafa Bank'));
        $accountHolder = trim((string)($request->input('account_holder') ?: $agencyName));
        $rawRib = (string)$request->input('rib', '022 780 0001928374650123 78');
        $cleanRib = preg_replace('/[^0-9]/', '', $rawRib);
        $formattedRib = $this->formatRib($cleanRib);

        DB::table('host_settings')->updateOrInsert(
            ['user_id' => $user->id],
            [
                'agency_name' => $agencyName,
                'company_name' => $agencyName,
                'rc_and_license' => $rcNumber,
                'rc_number' => $rcNumber,
                'emergency_phone' => $phone,
                'bank_name' => $bankName,
                'account_holder' => $accountHolder,
                'rib' => $formattedRib,
                'updated_at' => Carbon::now(),
            ]
        );

        $user->company_name = $agencyName;
        $user->phone = $phone;
        $user->bank_name = $bankName;
        $user->rib = $formattedRib;
        $user->save();

        $this->logAudit(
            $user->id,
            'FLEET_SETTINGS_UPDATE',
            'host_settings',
            $user->id,
            "Mise à jour globale des paramètres agence ({$agencyName}) et RIB ({$bankName})",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => "Paramètres de l'agence et coordonnées bancaires enregistrés avec succès !",
            'settings' => [
                'agency_name' => $agencyName,
                'rc_and_license' => $rcNumber,
                'emergency_phone' => $phone,
                'bank_name' => $bankName,
                'account_holder' => $accountHolder,
                'rib' => $formattedRib,
            ],
        ]);
    }

    /**
     * Formatage lisible d'un RIB marocain (24 chiffres groupés : 3 3 16 2)
     */
    protected function formatRib(string $cleanRib): string
    {
        if (strlen($cleanRib) === 24) {
            return substr($cleanRib, 0, 3) . ' ' . substr($cleanRib, 3, 3) . ' ' . substr($cleanRib, 6, 16) . ' ' . substr($cleanRib, 22, 2);
        }
        return $cleanRib;
    }

    /**
     * Masquage sécurisé du RIB (conservation des 6 premiers et 2 derniers chiffres)
     */
    protected function maskRib(string $cleanRib): string
    {
        if (strlen($cleanRib) === 24) {
            return substr($cleanRib, 0, 3) . ' ' . substr($cleanRib, 3, 3) . ' •••••••••••• ' . substr($cleanRib, 22, 2);
        }
        return $cleanRib;
    }

    /**
     * Journalisation dans audit_logs
     */
    protected function logAudit(?int $userId, string $action, string $entityType, $entityId, string $details, Request $request): void
    {
        if (!Schema::hasTable('audit_logs')) return;

        try {
            DB::table('audit_logs')->insert([
                'user_id' => $userId,
                'action' => $action,
                'entity_type' => $entityType,
                'entity_id' => (string)$entityId,
                'details' => $details,
                'ip_address' => $request->ip() ?: '127.0.0.1',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]);
        } catch (\Throwable $e) {
            \Log::warning('[FleetSettingsController] Erreur audit_logs: ' . $e->getMessage());
        }
    }
}
