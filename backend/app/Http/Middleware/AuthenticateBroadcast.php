<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateBroadcast
{
    /**
     * Handle an incoming request for broadcasting authentication.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = auth('sanctum')->user() ?: ($request->user() ?: null);

        // 1. Résolution par Bearer token dans personal_access_tokens
        if (!$user) {
            $token = $request->bearerToken();
            if ($token) {
                $tokenRecord = DB::table('personal_access_tokens')
                    ->where('token', hash('sha256', $token))
                    ->first();
                if ($tokenRecord) {
                    $user = User::find($tokenRecord->tokenable_id);
                }
            }
        }

        // 2. Résolution par en-têtes ou body (X-User-Id, user_id, X-Host-Id)
        if (!$user) {
            $userId = $request->header('X-User-Id')
                ?: ($request->input('user_id')
                ?: ($request->header('X-Host-Id')
                ?: ($request->query('user_id')
                ?: null)));
            if ($userId) {
                $user = User::find($userId);
            }
        }

        // 3. Détection contextuelle via le nom du canal demandé
        if (!$user) {
            $channelName = (string) ($request->input('channel_name') ?: $request->query('channel_name', ''));
            if (preg_match('/user\.(\d+)/', $channelName, $matches)) {
                $user = User::find($matches[1]);
            } elseif (preg_match('/conversation\.(\d+)/', $channelName, $matches)) {
                $conv = DB::table('conversations')->where('id', $matches[1])->first();
                if ($conv) {
                    $user = User::find($conv->client_id) ?: User::find($conv->host_id);
                }
            }
        }

        // 4. Fallback compte démo / mixte #35 Karim El Mansouri
        if (!$user) {
            $user = User::where('role', 'mixte')
                ->orWhere('email', 'mixte@tiki.ma')
                ->orderBy('id', 'asc')
                ->first() ?: User::first();
        }

        if ($user) {
            $request->setUserResolver(function ($guard = null) use ($user) {
                return $user;
            });
            auth()->setUser($user);
            try {
                auth()->guard('sanctum')->setUser($user);
            } catch (\Throwable $t) {}
        }

        return $next($request);
    }
}
