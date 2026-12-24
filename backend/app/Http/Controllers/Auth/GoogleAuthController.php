<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    /**
     * Rôles autorisés depuis le sélecteur Frontend ("Je voyage" / "Je loue ...")
     */
    protected array $allowedRoles = ['voyageur', 'immo', 'auto', 'mixte'];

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

        // 1. Lire et valider le rôle depuis la query ('voyageur', 'immo', 'auto', 'mixte')
        $rawRole = strtolower(trim((string) $request->query('role', 'voyageur')));
        if (in_array($rawRole, ['mixte', 'mixed'], true)) {
            $selectedRole = 'mixte';
        } elseif (in_array($rawRole, ['auto', 'loueur'], true)) {
            $selectedRole = 'auto';
        } elseif (in_array($rawRole, ['immo', 'host', 'hote', '1'], true)) {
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
            config(['services.google.redirect' => $this->resolveRedirectUri()]);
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

        // Mapping vers le rôle normalisé en base `users`
        $dbRole = match ($selectedRole) {
            'mixte' => 'mixte',
            'auto' => User::ROLE_AUTO,
            'immo' => User::ROLE_HOST,
            default => User::ROLE_TRAVELER,
        };

        try {
            config(['services.google.redirect' => $this->resolveRedirectUri()]);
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
        $email = mb_strtolower(trim((string) $googleUser->getEmail()), 'UTF-8');
        $name = $googleUser->getName() ?: ($email ? explode('@', $email)[0] : 'Utilisateur Google');
        $avatar = $googleUser->getAvatar();

        if (empty($email)) {
            return $this->errorRedirect("Google n'a fourni aucune adresse email.");
        }

        // Vérifier avant connexion/transaction si un compte voyageur existant tente de se connecter en tant que loueur/hôte
        $preCheck = User::where('google_id', $googleId)->first()
            ?? User::whereRaw('LOWER(TRIM(email)) = ?', [$email])->first();

        if ($preCheck && in_array($selectedRole, ['immo', 'auto', 'mixte'], true)) {
            $missingHost = $selectedRole === 'immo' && !$preCheck->hasRole(User::ROLE_HOST);
            $missingAuto = $selectedRole === 'auto' && !$preCheck->hasRole(User::ROLE_AUTO);
            $missingMixte = $selectedRole === 'mixte' && (!$preCheck->hasRole(User::ROLE_HOST) || !$preCheck->hasRole(User::ROLE_AUTO));
            if ($missingHost || $missingAuto || $missingMixte) {
                return $this->errorRedirect(
                    'Ce compte existe déjà en tant que voyageur. Veuillez utiliser une autre adresse e-mail ou vous connecter en tant que voyageur.',
                    'role_conflict',
                    '/auth/callback'
                );
            }
        }

        // Recherche & association/création atomique dans une transaction (anti-doublon strict)
        $user = DB::transaction(function () use ($googleId, $email, $name, $avatar, $selectedRole, $dbRole) {
            $existing = User::where('google_id', $googleId)->first()
                ?? User::whereRaw('LOWER(TRIM(email)) = ?', [$email])->first();

            $applyRoles = function (User $target) use ($selectedRole) {
                $rolesList = array_values(array_filter(array_map(function ($r) {
                    $r = strtolower(trim((string) $r));
                    if ($r === 'voyageur' || $r === 'user') return User::ROLE_TRAVELER;
                    if ($r === 'immo' || $r === 'hote') return User::ROLE_HOST;
                    return $r;
                }, $target->all_roles)));

                if ($selectedRole === 'mixte') {
                    foreach ([User::ROLE_TRAVELER, User::ROLE_HOST, User::ROLE_AUTO, 'mixte'] as $r) {
                        if (!in_array($r, $rolesList, true)) $rolesList[] = $r;
                    }
                    $target->active_role = 'mixte';
                } elseif ($selectedRole === 'auto') {
                    foreach ([User::ROLE_TRAVELER, User::ROLE_AUTO] as $r) {
                        if (!in_array($r, $rolesList, true)) $rolesList[] = $r;
                    }
                    $target->active_role = User::ROLE_AUTO;
                } elseif ($selectedRole === 'immo') {
                    foreach ([User::ROLE_TRAVELER, User::ROLE_HOST] as $r) {
                        if (!in_array($r, $rolesList, true)) $rolesList[] = $r;
                    }
                    if (in_array(strtolower((string) $target->role), [User::ROLE_TRAVELER, 'voyageur', 'user', ''], true)) {
                        $target->role = User::ROLE_HOST;
                    }
                    $target->active_role = User::ROLE_HOST;
                } else {
                    if (!in_array(User::ROLE_TRAVELER, $rolesList, true)) {
                        $rolesList[] = User::ROLE_TRAVELER;
                    }
                    // Conserver le rôle actif existant pour les comptes host/auto/mixte/admin
                    $currentBaseRole = strtolower((string) $target->role);
                    if (in_array($currentBaseRole, [User::ROLE_TRAVELER, 'voyageur', 'user', ''], true)) {
                        $target->active_role = User::ROLE_TRAVELER;
                    }
                }
                $target->roles = array_values(array_unique($rolesList));
            };

            if ($existing) {
                $existing->google_id = $googleId;
                $existing->provider = $existing->provider ?: 'google';
                $existing->provider_id = $existing->provider_id ?: $googleId;
                if (!$existing->avatar && $avatar) {
                    $existing->avatar = $avatar;
                }
                if (!$existing->email_verified_at) {
                    $existing->email_verified_at = now();
                }

                $applyRoles($existing);
                $existing->save();
                return $existing;
            }

            $rolesList = match ($dbRole) {
                'mixte' => [User::ROLE_TRAVELER, User::ROLE_HOST, User::ROLE_AUTO, 'mixte'],
                User::ROLE_AUTO => [User::ROLE_TRAVELER, User::ROLE_AUTO],
                User::ROLE_HOST => [User::ROLE_TRAVELER, User::ROLE_HOST],
                default => [User::ROLE_TRAVELER],
            };

            try {
                return User::create([
                    'name' => $name,
                    'email' => $email,
                    'google_id' => $googleId,
                    'provider' => 'google',
                    'provider_id' => $googleId,
                    'avatar' => $avatar,
                    'email_verified_at' => now(),
                    'password' => null,
                    'role' => $dbRole,
                    'roles' => array_values(array_unique($rolesList)),
                    'active_role' => $dbRole,
                ]);
            } catch (\Illuminate\Database\QueryException $e) {
                $raced = User::where('google_id', $googleId)->first()
                    ?? User::whereRaw('LOWER(TRIM(email)) = ?', [$email])->first();
                if (!$raced) {
                    throw $e;
                }
                $raced->google_id = $googleId;
                $applyRoles($raced);
                $raced->save();
                return $raced;
            }
        });

        // Connexion via session Sanctum SPA
        Auth::login($user, true);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return redirect()->away($frontendUrl . '/auth/callback?provider=google');
    }

    protected function resolveRedirectUri(): string
    {
        $configured = trim((string) config('services.google.redirect'));
        if ($configured === '') {
            $appUrl = rtrim(trim((string) config('app.url', 'http://localhost:8000')), '/');
            $configured = $appUrl . '/auth/google/callback';
        }

        if (!preg_match('#^https?://#i', $configured)) {
            $isLocal = str_starts_with($configured, 'localhost') || str_starts_with($configured, '127.0.0.1');
            $configured = ($isLocal ? 'http://' : 'https://') . ltrim($configured, '/');
        }

        return $configured;
    }

    protected function errorRedirect(string $message, string $errorCode = 'google_oauth', string $path = '/login')
    {
        $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
        return redirect()->away($frontendUrl . $path . '?error=' . urlencode($errorCode) . '&message=' . urlencode($message));
    }
}
