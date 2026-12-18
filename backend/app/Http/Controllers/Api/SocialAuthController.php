<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class SocialAuthController extends Controller
{
    /**
     * Fournisseurs OAuth pris en charge
     */
    protected array $supportedProviders = ['google', 'facebook'];

    /**
     * 1. Redirection vers le fournisseur OAuth officiel (Google ou Facebook)
     * GET /api/auth/{provider}/redirect?role=traveler|host
     */
    public function redirect(Request $request, string $provider)
    {
        $provider = strtolower(trim($provider));

        if (!in_array($provider, $this->supportedProviders, true)) {
            return response()->json([
                'success' => false,
                'message' => "Le fournisseur d'authentification '{$provider}' n'est pas supporté. Utilisez 'google' ou 'facebook'."
            ], 400);
        }

        // Vérification de la présence des identifiants dans .env
        $clientId = config("services.{$provider}.client_id");
        $clientSecret = config("services.{$provider}.client_secret");
        $upper = strtoupper($provider);

        if (empty($clientId) || str_contains($clientId, 'your-') || empty($clientSecret) || str_contains($clientSecret, 'your-')) {
            $missingMsg = "Configuration {$provider} manquante dans backend/.env : veuillez renseigner {$upper}_CLIENT_ID et {$upper}_CLIENT_SECRET réels.";
            Log::warning($missingMsg);

            if ($request->wantsJson() || $request->query('format') === 'json') {
                return response()->json([
                    'success' => false,
                    'message' => $missingMsg,
                    'missing_config' => true,
                ], 422);
            }

            return $this->errorRedirect($missingMsg);
        }

        // Récupération dynamique du rôle sélectionné ("Je voyage" -> traveler, "Je loue mon bien" -> host/immo)
        $rawRole = strtolower(trim($request->query('role', 'voyageur')));
        $selectedRole = in_array($rawRole, ['host', '1', 'immo', 'hote'], true) ? 'immo' : 'voyageur';
        $role = $selectedRole === 'immo' ? 'host' : 'traveler';

        // Stockage en session Laravel avant la redirection vers le provider OAuth
        if ($request->hasSession()) {
            $request->session()->put('oauth_selected_role', $role);
        }

        // Transmission dynamique du choix via le paramètre standard OAuth `state`
        $stateData = [
            'role' => $role,
            'time' => time(),
            'csrf' => Str::random(16),
        ];
        $state = base64_encode(json_encode($stateData));

        try {
            $driver = Socialite::driver($provider)->stateless();

            $withParams = ['state' => $state];

            // Pour Google : forcer l'affichage du sélecteur de compte Google pour choisir n'importe quel compte connecté
            if ($provider === 'google') {
                $withParams['prompt'] = 'select_account';
            }

            // Si le frontend demande l'URL sous forme JSON
            if ($request->wantsJson() || $request->query('format') === 'json') {
                $targetUrl = $driver->with($withParams)->redirect()->getTargetUrl();
                return response()->json([
                    'success' => true,
                    'url' => $targetUrl,
                ]);
            }

            // Redirection directe du navigateur vers Google / Facebook
            return $driver->with($withParams)->redirect();
        } catch (\Exception $e) {
            Log::error("Erreur d'initialisation OAuth [{$provider}]: " . $e->getMessage());
            return $this->errorRedirect("Impossible d'initialiser la connexion avec " . ucfirst($provider) . " : " . $e->getMessage());
        }
    }

    /**
     * 2. Callback officiel retourné par Google ou Facebook
     * GET /api/auth/{provider}/callback
     */
    public function callback(Request $request, string $provider)
    {
        $provider = strtolower(trim($provider));

        if (!in_array($provider, $this->supportedProviders, true)) {
            return $this->errorRedirect("Fournisseur OAuth '{$provider}' non supporté.");
        }

        // Annulation par l'utilisateur sur la page de consentement Google/Facebook
        if ($request->has('error') || $request->has('error_code')) {
            $errorDescription = $request->input('error_description') ?: $request->input('error') ?: "Authentification annulée.";
            Log::info("Connexion OAuth annulée [{$provider}]: " . $errorDescription);
            return $this->errorRedirect("Connexion annulée depuis " . ucfirst($provider) . ".");
        }

        // Récupération dynamique du rôle sélectionné (session en priorité, puis state)
        $role = null;
        if ($request->hasSession()) {
            $role = $request->session()->pull('oauth_selected_role');
        }
        if (!$role && $request->has('state')) {
            try {
                $decoded = json_decode(base64_decode($request->input('state')), true);
                if (isset($decoded['role']) && in_array($decoded['role'], ['traveler', 'voyageur', 'host', 'immo', 'auto', 'mixte'], true)) {
                    $role = in_array($decoded['role'], ['host', 'immo'], true) ? 'host' : ($decoded['role'] === 'voyageur' ? 'traveler' : $decoded['role']);
                }
            } catch (\Exception $e) {
                Log::warning("Erreur décodage state OAuth [{$provider}]: " . $e->getMessage());
            }
        }
        if (!$role) {
            $role = 'traveler';
        }

        try {
            // Récupération dynamique des véritables informations de l'utilisateur connecté via Socialite
            $socialUser = Socialite::driver($provider)->stateless()->user();
        } catch (\Exception $e) {
            Log::error("Échec de communication Socialite avec [{$provider}]: " . $e->getMessage());
            return $this->errorRedirect("Échec de confirmation avec " . ucfirst($provider) . " : " . $e->getMessage());
        }

        // Extraction 100% dynamique des données fournies par Google / Facebook
        $providerId = (string) $socialUser->getId();
        $email = $socialUser->getEmail();
        $name = $socialUser->getName() ?: $socialUser->getNickname() ?: ($email ? explode('@', $email)[0] : 'Utilisateur');
        $avatar = $socialUser->getAvatar();
        $tokenRaw = $socialUser->token ?? null;
        $refreshTokenRaw = $socialUser->refreshToken ?? null;

        if (!$email) {
            return $this->errorRedirect("Votre compte " . ucfirst($provider) . " ne transmet pas d'adresse email valide.");
        }

        $email = strtolower(trim($email));

        // Recherche anti-doublon par (provider, provider_id), google_id OU email insensible à la casse
        $user = User::where(function ($query) use ($provider, $providerId) {
            $query->where('provider', $provider)
                  ->where('provider_id', $providerId);
        })
            ->when($provider === 'google', fn($q) => $q->orWhere('google_id', $providerId))
            ->orWhereRaw('LOWER(TRIM(email)) = ?', [$email])
            ->first();

        if ($user) {
            // ============================================================
            // CAS 1 : UTILISATEUR EXISTANT DANS MySQL (tiki_ma)
            // STRICT : Conserver impérativement son rôle réel existant !
            // NE PAS écraser son rôle en "voyageur".
            // ============================================================
            $user->provider = $provider;
            $user->provider_id = $providerId;
            if ($tokenRaw) {
                $user->provider_token = $tokenRaw;
            }
            if ($refreshTokenRaw) {
                $user->provider_refresh_token = $refreshTokenRaw;
            }
            if (!$user->avatar && $avatar) {
                $user->avatar = $avatar;
            }

            // Si l'utilisateur est purement voyageur et s'est connecté via "Je loue mon bien" (host),
            // on ajoute le rôle hôte à ses droits sans le rétrograder
            $existingRoles = $user->all_roles;
            if ($role === 'host' && $user->role === 'traveler') {
                if (!in_array('host', $existingRoles, true)) {
                    $existingRoles[] = 'host';
                    $user->roles = array_values(array_unique($existingRoles));
                    $user->active_role = 'host';
                }
            }

            $user->save();
        } else {
            // ============================================================
            // CAS 2 : NOUVEL UTILISATEUR OAUTH DANS MySQL (tiki_ma)
            // Création dynamique avec le rôle choisi à l'écran
            // ("Je loue mon bien" -> host / "Je voyage" -> traveler)
            // ============================================================
            $newRole = ($role === 'host') ? 'host' : 'traveler';
            $rolesList = [$newRole];
            if ($newRole === 'host') {
                $rolesList[] = 'traveler'; // Un hôte dispose également des prérogatives voyageur
            }

            $user = User::create([
                'name' => $name,
                'email' => $email,
                'email_verified_at' => now(),
                'password' => Hash::make(Str::random(32)),
                'role' => $newRole,
                'roles' => array_values(array_unique($rolesList)),
                'active_role' => $newRole,
                'provider' => $provider,
                'provider_id' => $providerId,
                'provider_token' => $tokenRaw,
                'provider_refresh_token' => $refreshTokenRaw,
                'avatar' => $avatar,
                'is_active' => true,
            ]);
        }

        // Génération du token Sanctum pour la session de l'utilisateur
        $sanctumToken = $user->createToken('oauth_' . $provider . '_' . time())->plainTextToken;

        // Détermination dynamique de l'espace de redirection selon le rôle réel du compte
        $allRoles = $user->all_roles;
        $effectiveRole = $user->active_role ?: ($user->role ?: 'traveler');
        if ($effectiveRole === 'hote' || $effectiveRole === 'immo') $effectiveRole = 'host';
        if ($effectiveRole === 'loueur') $effectiveRole = 'auto';

        $targetRoute = '/dashboard/client';
        if ($effectiveRole === 'mixte' || in_array('mixte', $allRoles, true)) {
            $targetRoute = '/dashboard/mixte';
        } elseif ($effectiveRole === 'host' || in_array('host', $allRoles, true)) {
            $targetRoute = '/dashboard/immo';
        } elseif ($effectiveRole === 'auto' || in_array('auto', $allRoles, true)) {
            $targetRoute = '/dashboard/auto';
        } elseif ($effectiveRole === 'admin' || in_array('admin', $allRoles, true)) {
            $targetRoute = '/dashboard/admin';
        }

        // Redirection vers le Frontend React (/auth/callback) avec les vraies données
        $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
        $redirectUrl = sprintf(
            '%s/auth/callback?token=%s&user_id=%s&name=%s&email=%s&role=%s&active_role=%s&roles=%s&avatar=%s&target=%s',
            rtrim($frontendUrl, '/'),
            urlencode($sanctumToken),
            urlencode($user->id),
            urlencode($user->name),
            urlencode($user->email),
            urlencode($user->role),
            urlencode($effectiveRole),
            urlencode(json_encode($allRoles)),
            urlencode($user->avatar ?: ''),
            urlencode($targetRoute)
        );

        return redirect()->away($redirectUrl);
    }

    /**
     * Redirection en cas d'erreur vers la page de login avec toast informatif
     */
    protected function errorRedirect(string $message)
    {
        $frontendUrl = env('FRONTEND_URL', 'http://localhost:5173');
        $redirectUrl = sprintf(
            '%s/login?error=oauth_error&message=%s',
            rtrim($frontendUrl, '/'),
            urlencode($message)
        );

        return redirect()->away($redirectUrl);
    }
}
