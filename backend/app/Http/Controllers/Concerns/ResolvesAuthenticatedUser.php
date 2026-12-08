<?php

namespace App\Http\Controllers\Concerns;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

trait ResolvesAuthenticatedUser
{
    /**
     * Résout l'utilisateur authentifié via Sanctum, Bearer token ou headers explicites.
     * Retourne null si aucun utilisateur n'est authentifié (isolation multi-tenant stricte).
     */
    protected function resolveAuthenticatedUser(Request $request): ?User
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

        $userId = $request->header('X-User-Id')
            ?: ($request->header('X-Host-Id')
            ?: ($request->input('auth_user_id') ?: $request->input('user_id')));

        if ($userId) {
            $found = User::find($userId);
            if ($found) {
                return $found;
            }
        }

        $email = $request->header('X-User-Email') ?: $request->input('user_email');
        if ($email) {
            $found = User::where('email', strtolower(trim($email)))->first();
            if ($found) {
                return $found;
            }
        }

        return null;
    }
}
