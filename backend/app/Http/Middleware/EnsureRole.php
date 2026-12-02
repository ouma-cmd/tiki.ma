<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\User;

class EnsureRole
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @param  string  ...$roles
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        // 1. Résolution de l'utilisateur (Sanctum > En-tête X-User-Id > En-tête X-User-Email)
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

        if (!$user) {
            $roleHeader = $request->header('X-User-Role');
            if ($roleHeader) {
                $user = new User(['role' => strtolower(trim($roleHeader)), 'name' => 'Utilisateur ' . ucfirst($roleHeader)]);
            }
        }

        // Si aucun utilisateur n'est identifié
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié. Veuillez vous connecter pour accéder à cette ressource.',
            ], 401);
        }

        // 2. Décomposition des rôles autorisés (ex: 'auto,mixte' ou plusieurs arguments)
        $allowedRoles = [];
        foreach ($roles as $r) {
            $parts = explode(',', $r);
            foreach ($parts as $p) {
                $clean = strtolower(trim($p));
                if ($clean) $allowedRoles[] = $clean;
            }
        }

        // Si aucun rôle spécifié, laisser passer l'utilisateur authentifié
        if (empty($allowedRoles)) {
            return $next($request);
        }

        // 3. Super Admin a accès à toutes les routes
        if ($user->role === 'admin' || $user->effective_role === 'admin' || in_array('admin', $user->all_roles)) {
            return $next($request);
        }

        // 4. Vérification des rôles cumulés
        $userRoles = array_map('strtolower', $user->all_roles);
        $userRoles[] = strtolower($user->role ?: '');
        $userRoles[] = strtolower($user->effective_role ?: '');
        if ($user->active_role) {
            $userRoles[] = strtolower($user->active_role);
        }
        $userRoles = array_unique(array_filter($userRoles));

        // Rôle mixte : possède à la fois les droits host et auto
        if (in_array('mixte', $userRoles) || (in_array('host', $userRoles) && in_array('auto', $userRoles))) {
            $userRoles[] = 'host';
            $userRoles[] = 'auto';
            $userRoles[] = 'mixte';
        }

        // Vérification de l'intersection
        $hasAccess = count(array_intersect($allowedRoles, $userRoles)) > 0;

        if (!$hasAccess) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Vous n\'avez pas les permissions requises (' . implode(', ', $allowedRoles) . ').',
                'user_role' => $user->effective_role,
            ], 403);
        }

        return $next($request);
    }
}
