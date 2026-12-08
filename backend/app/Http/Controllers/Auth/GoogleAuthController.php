<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    /**
     * Rôles autorisés depuis le sélecteur Frontend ("Je voyage" / "Je loue mon bien")
     */
    protected array $allowedRoles = ['voyageur', 'immo'];

    /**
     * Redirige l'utilisateur vers Google OAuth avec sélecteur de compte.
     * GET /auth/google/redirect?role=voyageur|immo
     */
    public function redirect(Request $request)
    {
        return $this->redirectToGoogle($request);
    }

    public function redirectToGoogle(Request $request)
    {
        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');

        if (
            empty($clientId) ||
            empty($clientSecret) ||
            str_contains($clientId, 'L_CLIENT_ID') ||
            str_contains($clientId, 'your-')
        ) {
            $msg = 'Configuration Google OAuth manquante : veuillez renseigner GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans backend/.env.';
            Log::warning($msg);
            return $this->errorRedirect($msg);
        }

        // 1. Lire et valider le rôle depuis la query (uniquement 'voyageur' ou 'immo')
        $rawRole = strtolower(trim($request->query('role', 'voyageur')));
        if (in_array($rawRole, ['immo', 'host', 'hote', '1'], true)) {
            $selectedRole = 'immo';
        } else {
            $selectedRole = 'voyageur';
        }

        if (!in_array($selectedRole, $this->allowedRoles, true)) {
            $selectedRole = 'voyageur';
        }

        // 2. Stocker en session Laravel avant la redirection vers Google
        if ($request->hasSession()) {
            $request->session()->put('google_auth_role', $selectedRole);
        }

        // Sauvegarde complémentaire dans le paramètre OAuth `state`
        $state = base64_encode(json_encode([
            'role' => $selectedRole,
            'csrf' => Str::random(16),
            'time' => time(),
        ]));

        try {
            return Socialite::driver('google')
                ->stateless()
                ->with([
                    'prompt' => 'select_account',
                    'state' => $state,
                ])
                ->redirect();
        } catch (\Exception $e) {
            Log::error('Google OAuth redirect error: ' . $e->getMessage());
            return $this->errorRedirect("Impossible d'initialiser la connexion Google.");
        }
    }

    /**
     * Callback Google OAuth : récupère le rôle depuis la session (pull),
     * crée ou met à jour l'utilisateur et ouvre la session Sanctum SPA.
     * GET /auth/google/callback
     */
    public function callback(Request $request)
    {
        return $this->handleGoogleCallback($request);
    }

    public function handleGoogleCallback(Request $request)
    {
        if ($request->has('error')) {
            return $this->errorRedirect('Connexion Google annulée.');
        }

        // 1. Récupérer le rôle depuis la session (pull), sinon depuis state
        $selectedRole = null;
        if ($request->hasSession()) {
            $selectedRole = $request->session()->pull('google_auth_role');
        }

        if (!$selectedRole && $request->filled('state')) {
            try {
                $decoded = json_decode(base64_decode($request->input('state')), true);
                if (isset($decoded['role']) && in_array($decoded['role'], $this->allowedRoles, true)) {
                    $selectedRole = $decoded['role'];
                }
            } catch (\Exception $e) {
                Log::warning('Google OAuth invalid state: ' . $e->getMessage());
            }
        }

        if (!in_array($selectedRole, $this->allowedRoles, true)) {
            $selectedRole = 'voyageur';
        }

        // Mapping vers le rôle normalisé en base `users` ('immo' -> 'host', 'voyageur' -> 'traveler')
        $dbRole = $selectedRole === 'immo' ? User::ROLE_HOST : User::ROLE_TRAVELER;

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Exception $e) {
            Log::error('Google OAuth callback error: ' . $e->getMessage());
            return $this->errorRedirect("Échec de l'authentification avec Google.");
        }

        // Vérifier que l'email Google est vérifié
        $rawAttributes = $googleUser->user ?? [];
        $emailVerified = $rawAttributes['email_verified'] ?? $rawAttributes['verified_email'] ?? true;
        if ($emailVerified === false || $emailVerified === 'false' || $emailVerified === 0) {
            return $this->errorRedirect("Votre adresse email Google n'est pas vérifiée.");
        }

        $googleId = (string) $googleUser->getId();
        $email = strtolower(trim((string) $googleUser->getEmail()));
        $name = $googleUser->getName() ?: ($email ? explode('@', $email)[0] : 'Utilisateur Google');
        $avatar = $googleUser->getAvatar();

        if (empty($email)) {
            return $this->errorRedirect("Google n'a fourni aucune adresse email.");
        }

        // Recherche par google_id puis par email
        $user = User::where('google_id', $googleId)->first()
            ?? User::where('email', $email)->first();

        if ($user) {
            // Compte existant : associer google_id/avatar
            $user->google_id = $googleId;
            $user->provider = $user->provider ?: 'google';
            $user->provider_id = $user->provider_id ?: $googleId;
            if (!$user->avatar && $avatar) {
                $user->avatar = $avatar;
            }
            if (!$user->email_verified_at) {
                $user->email_verified_at = now();
            }

            // Si l'utilisateur vient de "Je loue mon bien" (immo) et était simple voyageur, mettre à jour vers host/immo
            if ($selectedRole === 'immo' && in_array($user->role, [User::ROLE_TRAVELER, 'voyageur', 'user', null, ''], true)) {
                $rolesList = $user->all_roles;
                if (!in_array(User::ROLE_HOST, $rolesList, true)) {
                    $rolesList[] = User::ROLE_HOST;
                }
                $user->role = User::ROLE_HOST;
                $user->roles = array_values(array_unique($rolesList));
                $user->active_role = User::ROLE_HOST;
            }

            $user->save();
        } else {
            // Nouvel utilisateur : création avec le rôle choisi ('host' si 'immo', sinon 'traveler')
            $rolesList = $dbRole === User::ROLE_HOST
                ? [User::ROLE_HOST, User::ROLE_TRAVELER]
                : [User::ROLE_TRAVELER];

            $user = User::create([
                'name' => $name,
                'email' => $email,
                'google_id' => $googleId,
                'provider' => 'google',
                'provider_id' => $googleId,
                'avatar' => $avatar,
                'email_verified_at' => now(),
                'password' => null,
                'role' => $dbRole,
                'roles' => $rolesList,
                'active_role' => $dbRole,
                'is_active' => true,
            ]);
        }

        // Connexion via session Sanctum SPA
        Auth::login($user, true);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return redirect()->away($frontendUrl . '/auth/callback?provider=google');
    }

    protected function errorRedirect(string $message)
    {
        $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return redirect()->away($frontendUrl . '/login?error=google_oauth&message=' . urlencode($message));
    }
}
