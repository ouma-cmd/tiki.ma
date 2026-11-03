<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class AuthController extends BaseApiController
{
    /**
     * Connexion utilisateur ou compte démo
     * POST /api/auth/login
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $email = trim(strtolower($request->email));

        // Recherche de l'utilisateur en base
        $user = User::where('email', $email)->first();

        $demoEmails = [
            'user@tiki.ma', 'immo@tiki.ma', 'auto@tiki.ma', 'admin@tiki.ma',
            'hamid@tiki.ma', 'rachid@tiki.ma', 'amine@tiki.ma', 'karim@tiki.ma'
        ];
        $isDemo = in_array($email, $demoEmails);

        if (!$user) {
            // Tolérance pour les comptes de démonstration prédéfinis
            if ($isDemo) {
                $roleMap = [
                    'user@tiki.ma' => 'traveler',
                    'immo@tiki.ma' => 'host',
                    'auto@tiki.ma' => 'auto',
                    'admin@tiki.ma' => 'admin',
                    'hamid@tiki.ma' => 'driver',
                    'rachid@tiki.ma' => 'driver',
                    'amine@tiki.ma' => 'driver',
                    'karim@tiki.ma' => 'driver',
                ];

                $nameMap = [
                    'hamid@tiki.ma' => 'Hamid B.',
                    'rachid@tiki.ma' => 'Rachid T.',
                    'amine@tiki.ma' => 'Amine K.',
                    'karim@tiki.ma' => 'Karim E.',
                ];

                $user = User::create([
                    'name' => $nameMap[$email] ?? explode('@', $email)[0],
                    'email' => $email,
                    'password' => Hash::make($request->password),
                    'role' => $roleMap[$email] ?? 'traveler',
                ]);
            } else {
                return $this->error('Identifiants incorrects (email ou mot de passe invalide)', 401);
            }
        } elseif (!Hash::check($request->password, $user->password)) {
            // Si c'est un compte démo, on aligne le mot de passe pour garantir la connexion
            if ($isDemo) {
                $user->password = Hash::make($request->password);
                $user->save();
            } else {
                return $this->error('Identifiants incorrects (email ou mot de passe invalide)', 401);
            }
        }

        // Génération du token Sanctum ou token standard
        $token = method_exists($user, 'createToken')
            ? $user->createToken('tiki-token')->plainTextToken
            : base64_encode(Str::random(40));

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }

    /**
     * Inscription d'un nouveau voyageur ou hôte
     * POST /api/auth/register
     */
    public function register(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'name' => 'nullable|string|max:120',
            'fullName' => 'nullable|string|max:120',
            'role' => 'nullable|string|in:traveler,host,auto,admin,user,immo',
            'phone' => 'nullable|string|max:30',
        ]);

        $name = $request->fullName ?? $request->name ?? explode('@', $request->email)[0];
        $role = $request->role ?? 'traveler';
        if ($role === 'user') $role = 'traveler';
        if ($role === 'immo') $role = 'host';

        $user = User::create([
            'name' => $name,
            'email' => strtolower($request->email),
            'password' => Hash::make($request->password),
            'role' => $role,
            'phone' => $request->phone,
        ]);

        $token = method_exists($user, 'createToken')
            ? $user->createToken('tiki-token')->plainTextToken
            : base64_encode(Str::random(40));

        return response()->json([
            'success' => true,
            'message' => 'Compte créé avec succès',
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ], 201);
    }

    /**
     * Profil de l'utilisateur authentifié
     * GET /api/auth/me
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return $this->error('Non authentifié', 401);
        }

        return response()->json([
            'success' => true,
            'user' => $user,
        ]);
    }

    /**
     * Déconnexion
     * POST /api/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        if ($request->user() && method_exists($request->user(), 'currentAccessToken')) {
            $request->user()->currentAccessToken()->delete();
        }

        return $this->success(null, 'Déconnexion réussie');
    }
}
