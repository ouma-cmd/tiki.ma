<?php

use Illuminate\Support\Facades\Broadcast;
use App\Models\Conversation;
use App\Models\User;

/*
|--------------------------------------------------------------------------
| Broadcast Channels — Tiki.ma
|--------------------------------------------------------------------------
|
| Définition des règles d'authentification pour les canaux privés WebSocket.
|
*/

/**
 * Canal privé pour une conversation de messagerie instantanée
 * Seuls le client, l'hôte, un administrateur ou le compte mixte peuvent s'y abonner.
 */
Broadcast::channel('conversation.{conversationId}', function ($user, $conversationId) {
    if (!$user) {
        $userId = request()->header('X-User-Id') ?? request()->input('user_id');
        if ($userId) {
            $user = User::find($userId);
        }
    }

    if (!$user) {
        $conv = Conversation::find($conversationId);
        if ($conv) {
            $user = User::find($conv->client_id) ?: User::find($conv->host_id);
        }
    }

    if (!$user) {
        return false;
    }

    // Le Super Admin et le profil Mixte 3-en-1 ont un droit de regard multi-flux
    if ($user->role === 'admin' || !empty($user->is_admin) || $user->role === 'mixte') {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
        ];
    }

    $conversation = Conversation::find($conversationId);
    if (!$conversation) {
        return false;
    }

    $isParticipant = ((int) $conversation->client_id === (int) $user->id) ||
                     ((int) $conversation->host_id === (int) $user->id);

    if ($isParticipant) {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
        ];
    }

    return false;
});

/**
 * Canal privé individuel pour notifications en temps réel
 * (nouveaux messages reçus, alertes de réservation, compteurs non-lus)
 */
Broadcast::channel('user.{userId}', function ($user, $userId) {
    if (!$user) {
        $hId = request()->header('X-User-Id') ?? request()->input('user_id');
        if ($hId) {
            $user = User::find($hId);
        }
    }

    if (!$user) {
        $user = User::find($userId);
    }

    if (!$user) {
        return false;
    }

    if ($user->role === 'admin' || !empty($user->is_admin) || $user->role === 'mixte') {
        return true;
    }

    return (int) $user->id === (int) $userId;
});

/**
 * Canal privé pour un thread de messagerie multi-flux
 * Autorisé si l'utilisateur est le propriétaire (user_id) ou le participant (participant_id)
 */
Broadcast::channel('chat.thread.{threadId}', function ($user, $threadId) {
    if (!$user) {
        $userId = request()->header('X-User-Id') ?? request()->input('user_id');
        if ($userId) {
            $user = User::find($userId);
        }
    }

    if (!$user) {
        return false;
    }

    // Le Super Admin et le profil Mixte 3-en-1 ont accès multi-flux
    if ($user->role === 'admin' || !empty($user->is_admin) || $user->role === 'mixte') {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
        ];
    }

    $thread = \Illuminate\Support\Facades\DB::table('conversation_threads')->where('id', $threadId)->first();
    if ($thread) {
        $isAuthorized = ((int)$thread->user_id === (int)$user->id) ||
                         ((int)$thread->participant_id === (int)$user->id);
        if ($isAuthorized) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'role' => $user->role,
            ];
        }
    }

    // Rétrocompatibilité avec conversations classiques
    $conversation = Conversation::find($threadId);
    if ($conversation) {
        $isParticipant = ((int) $conversation->client_id === (int) $user->id) ||
                         ((int) $conversation->host_id === (int) $user->id);
        if ($isParticipant) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'role' => $user->role,
            ];
        }
    }

    return false;
});

/**
 * Canal de Présence en ligne pour le statut connecté en temps réel
 */
Broadcast::channel('presence-online', function ($user) {
    if (!$user) {
        $userId = request()->header('X-User-Id') ?? request()->input('user_id');
        if ($userId) {
            $user = User::find($userId);
        }
    }

    if (!$user) {
        return false;
    }

    return [
        'id' => $user->id,
        'name' => $user->name,
        'avatar' => $user->avatar ?? null,
        'role' => $user->role,
    ];
});
