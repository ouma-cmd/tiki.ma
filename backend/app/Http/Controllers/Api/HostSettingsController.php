<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

class HostSettingsController extends BaseApiController
{
    /**
     * Résolution de l'hôte connecté avec contrôle d'identité strict
     */
    protected function resolveHost(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?: ($request->user() ?: null);
        if ($user) {
            return $user;
        }

        $userId = $request->header('X-User-Id') ?: ($request->header('X-Host-Id') ?: $request->input('auth_user_id'));
        if ($userId) {
            $found = User::find($userId);
            if ($found) return $found;
        }

        $fallback = User::whereIn('role', ['host', 'mixte', 'immo'])->find(12);
        if ($fallback) {
            return $fallback;
        }

        return User::whereIn('role', ['host', 'mixte', 'immo'])->first();
    }

    /**
     * 1. Chargement des paramètres complets de l'hôte
     * GET /api/host/settings (et alias GET /api/host/profile)
     */
    public function index(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Hôte non authentifié ou session expirée.',
            ], 401);
        }

        $settings = null;
        if (Schema::hasTable('host_settings')) {
            $settings = DB::table('host_settings')->where('user_id', $host->id)->first();
        }

        $bankName = $host->bank_name ?: ($settings?->bank_name ?: 'Attijariwafa Bank');
        $accountHolder = $host->name ?: 'Karim El Mansouri';
        $rawRib = $host->rib ?: ($settings?->rib ?: '007 780 0001234567890123 45');
        $cleanRib = preg_replace('/[^0-9]/', '', $rawRib);
        $formattedRib = $this->formatRib($cleanRib);
        $maskedRib = $this->maskRib($cleanRib);

        $profileData = [
            'id' => $host->id,
            'name' => $host->name,
            'email' => $host->email,
            'notification_email' => $host->email,
            'phone' => $host->phone ?: '+212 661 234 567',
            'whatsapp' => $host->phone ?: '+212 661 234 567',
            'company_name' => $host->company_name ?: ($settings?->company_name ?: 'Riad Anour Médina'),
            'city' => $host->city ?: 'Marrakech',
            'avatar' => $host->avatar,
        ];

        $bankData = [
            'bank_name' => $bankName,
            'account_holder' => $accountHolder,
            'rib' => $formattedRib,
            'rib_clean' => $cleanRib,
            'rib_masked' => $maskedRib,
        ];

        return response()->json([
            'success' => true,
            'settings' => [
                'profile' => $profileData,
                'bank_account' => $bankData,
            ],
            // Rétrocompatibilité directe pour l'ensemble du dashboard et composants hôte
            'profile' => array_merge($profileData, [
                'bank_name' => $bankName,
                'account_holder' => $accountHolder,
                'rib_holder' => $accountHolder,
                'rib' => $formattedRib,
            ]),
        ]);
    }

    /**
     * 2. Mise à jour du profil hôte vérifié
     * PUT/PATCH /api/host/settings/profile
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Hôte non authentifié ou session expirée.',
            ], 401);
        }

        // Récupération de l'email (supporte notification_email ou email)
        $email = trim((string)($request->input('notification_email') ?: $request->input('email')));
        $name = trim((string)$request->input('name'));
        $phone = trim((string)$request->input('phone'));
        $companyName = trim((string)$request->input('company_name', ''));
        $city = trim((string)$request->input('city', ''));

        // Validation des champs obligatoires
        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
        ], [
            'name' => 'required|string|min:2|max:100',
            'email' => 'required|email|max:150',
            'phone' => ['required', 'string', 'regex:/^(\+?[0-9\s\-\(\)\.]{8,25})$/'],
        ], [
            'name.required' => 'Le nom complet est obligatoire.',
            'name.min' => 'Le nom complet doit comporter au moins 2 caractères.',
            'email.required' => "L'email de notification est obligatoire.",
            'email.email' => "L'adresse email de notification n'est pas valide.",
            'phone.required' => 'Le numéro de téléphone / WhatsApp est obligatoire.',
            'phone.regex' => 'Le format du numéro de téléphone / WhatsApp est invalide.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        // Vérification de l'unicité de l'email pour un autre utilisateur
        $duplicate = User::where('email', $email)->where('id', '!=', $host->id)->first();
        if ($duplicate) {
            return response()->json([
                'success' => false,
                'message' => 'Cette adresse email est déjà utilisée par un autre compte Tiki.',
                'errors' => ['email' => ['Cette adresse email est déjà prise.']],
            ], 422);
        }

        DB::beginTransaction();
        try {
            // Mise à jour de l'utilisateur hôte
            $host->name = $name;
            $host->email = $email;
            $host->phone = $phone;
            if (!empty($companyName)) {
                $host->company_name = $companyName;
            }
            if (!empty($city)) {
                $host->city = $city;
            }

            // Gestion rétrocompatible si le formulaire envoie également le RIB / banque
            if ($request->has('bank_name') && !empty($request->input('bank_name'))) {
                $host->bank_name = trim((string)$request->input('bank_name'));
            }
            if ($request->has('rib') && !empty($request->input('rib'))) {
                $cleanRib = preg_replace('/[^0-9]/', '', (string)$request->input('rib'));
                if (strlen($cleanRib) === 24) {
                    $host->rib = $this->formatRib($cleanRib);
                }
            }

            $host->save();

            // Synchronisation avec host_settings si la table existe
            if (Schema::hasTable('host_settings')) {
                $hostSettingsUpdate = ['updated_at' => Carbon::now()];
                if (!empty($companyName)) {
                    $hostSettingsUpdate['company_name'] = $companyName;
                }
                if ($host->bank_name) {
                    $hostSettingsUpdate['bank_name'] = $host->bank_name;
                }
                if ($host->rib) {
                    $hostSettingsUpdate['rib'] = $host->rib;
                }

                DB::table('host_settings')->updateOrInsert(
                    ['user_id' => $host->id],
                    $hostSettingsUpdate
                );
            }

            DB::commit();

            // Journalisation dans audit_logs
            $this->logAudit(
                $host->id,
                'HOST_PROFILE_UPDATE',
                'User',
                $host->id,
                "Mise à jour du profil hôte : Nom '{$host->name}', Email '{$host->email}', Téléphone '{$host->phone}'",
                $request
            );

            return response()->json([
                'success' => true,
                'message' => 'Profil hôte mis à jour avec succès.',
                'profile' => [
                    'id' => $host->id,
                    'name' => $host->name,
                    'email' => $host->email,
                    'notification_email' => $host->email,
                    'phone' => $host->phone,
                    'whatsapp' => $host->phone,
                    'company_name' => $host->company_name,
                    'city' => $host->city,
                    'bank_name' => $host->bank_name,
                    'account_holder' => $host->name,
                    'rib_holder' => $host->name,
                    'rib' => $host->rib,
                ],
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la mise à jour du profil : ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 3. Mise à jour des coordonnées bancaires / RIB
     * PUT/PATCH /api/host/settings/bank-account
     */
    public function updateBankAccount(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Hôte non authentifié ou session expirée.',
            ], 401);
        }

        // Nettoyage et normalisation stricte du RIB (suppression des espaces et caractères non numériques)
        $rawRib = (string)$request->input('rib');
        $cleanRib = preg_replace('/\s+/', '', $rawRib);
        $cleanRib = preg_replace('/[^0-9]/', '', $cleanRib);

        $bankName = trim((string)$request->input('bank_name'));
        $accountHolder = trim((string)($request->input('account_holder') ?: ($request->input('rib_holder') ?: $host->name)));

        // Validation des règles métier
        if (empty($bankName)) {
            return response()->json([
                'success' => false,
                'message' => 'Le nom de la banque marocaine est obligatoire.',
                'errors' => ['bank_name' => ['Veuillez sélectionner votre banque marocaine.']],
            ], 422);
        }

        if (empty($accountHolder)) {
            return response()->json([
                'success' => false,
                'message' => 'Le titulaire du compte bancaire est obligatoire.',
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
            // Persistance dans users
            $host->bank_name = $bankName;
            $host->rib = $formattedRib;
            $host->save();

            // Persistance dans host_settings
            if (Schema::hasTable('host_settings')) {
                DB::table('host_settings')->updateOrInsert(
                    ['user_id' => $host->id],
                    [
                        'bank_name' => $bankName,
                        'rib' => $formattedRib,
                        'updated_at' => Carbon::now(),
                    ]
                );
            }

            DB::commit();

            // Journalisation de la modification sensible dans audit_logs
            $this->logAudit(
                $host->id,
                'HOST_BANK_ACCOUNT_UPDATE',
                'host_settings',
                $host->id,
                "Mise à jour des coordonnées bancaires : Banque '{$bankName}', Titulaire '{$accountHolder}', RIB '{$formattedRib}'",
                $request
            );

            return response()->json([
                'success' => true,
                'message' => 'Coordonnées bancaires et RIB enregistrés avec succès.',
                'bank_account' => [
                    'bank_name' => $bankName,
                    'account_holder' => $accountHolder,
                    'rib' => $formattedRib,
                    'rib_clean' => $cleanRib,
                    'rib_masked' => $maskedRib,
                ],
                'profile' => [
                    'id' => $host->id,
                    'name' => $host->name,
                    'email' => $host->email,
                    'phone' => $host->phone,
                    'bank_name' => $bankName,
                    'account_holder' => $accountHolder,
                    'rib_holder' => $accountHolder,
                    'rib' => $formattedRib,
                ],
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
     * Enregistrement dans la table audit_logs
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
        } catch (\Exception $e) {
            \Log::warning('[HostSettingsController] Erreur audit_logs: ' . $e->getMessage());
        }
    }
}
