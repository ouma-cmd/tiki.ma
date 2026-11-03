<?php

namespace App\Http\Controllers\Api;

use App\Models\Message;
use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class MessageController extends BaseApiController
{
    /**
     * Résout l'utilisateur connecté ou l'hôte par défaut
     */
    protected function getActiveUser(Request $request): User
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if ($user) {
            return $user;
        }

        // Si l'utilisateur est identifié par en-tête ou paramètre
        $email = $request->header('X-User-Email') ?? $request->input('user_email');
        if ($email) {
            $found = User::where('email', strtolower(trim($email)))->first();
            if ($found) {
                return $found;
            }
        }

        $userId = $request->header('X-User-Id') ?? $request->input('user_id');
        if ($userId) {
            $found = User::find($userId);
            if ($found) {
                return $found;
            }
        }

        // Si le rôle demandé est voyageur/user
        $role = $request->header('X-User-Role');
        if (in_array($role, ['user', 'traveler'])) {
            return User::where('email', 'user@tiki.ma')->first() 
                ?? User::where('role', 'traveler')->first() 
                ?? User::first();
        }

        return User::where('role', 'host')->first() 
            ?? User::where('email', 'immo@tiki.ma')->first() 
            ?? User::first();
    }

    /**
     * Liste des conversations de l'utilisateur connecté groupées par interlocuteur
     * GET /api/messages/conversations
     */
    public function conversations(Request $request): JsonResponse
    {
        $currentUser = $this->getActiveUser($request);

        // Trouver tous les IDs des interlocuteurs
        $interlocutorIds = Message::where('sender_id', $currentUser->id)
            ->pluck('receiver_id')
            ->merge(
                Message::where('receiver_id', $currentUser->id)->pluck('sender_id')
            )
            ->unique()
            ->filter(fn($id) => (int)$id !== (int)$currentUser->id)
            ->values();

        // Si c'est un voyageur et qu'il n'a pas encore d'interlocuteur dans messages
        if ($interlocutorIds->isEmpty()) {
            $hostUser = User::where('role', 'host')->first() ?? User::where('email', 'immo@tiki.ma')->first();
            if ($hostUser && $hostUser->id !== $currentUser->id) {
                $interlocutorIds = collect([$hostUser->id]);
            }
        }

        $conversations = [];

        foreach ($interlocutorIds as $otherId) {
            $otherUser = User::find($otherId);
            if (!$otherUser) {
                continue;
            }

            $messages = Message::where(function ($q) use ($currentUser, $otherId) {
                $q->where('sender_id', $currentUser->id)->where('receiver_id', $otherId);
            })->orWhere(function ($q) use ($currentUser, $otherId) {
                $q->where('sender_id', $otherId)->where('receiver_id', $currentUser->id);
            })->orderBy('created_at', 'asc')->get();

            $lastMsg = $messages->last();
            $unreadCount = $messages->where('receiver_id', $currentUser->id)->where('is_read', false)->count();

            // Trouver le bien ou la réservation associée
            if (in_array($currentUser->role, ['traveler', 'user'])) {
                $booking = Booking::where(function ($q) use ($currentUser) {
                    $q->where('user_id', $currentUser->id)->orWhere('email', $currentUser->email);
                })->whereNotNull('property_id')->latest()->first();
            } else {
                $booking = Booking::where(function ($q) use ($otherUser) {
                    $q->where('user_id', $otherUser->id)->orWhere('email', $otherUser->email);
                })->whereNotNull('property_id')->latest()->first();
            }

            $propertyName = $booking?->property_name 
                ?? $booking?->property?->name 
                ?? $lastMsg?->property?->name 
                ?? 'Riad Traditionnel & Patio';

            $chat = $messages->map(function ($m) use ($currentUser) {
                $isMe = ((int)$m->sender_id === (int)$currentUser->id);
                return [
                    'id' => $m->id,
                    'sender_id' => $m->sender_id,
                    'is_me' => $isMe,
                    'sender' => $isMe ? 'host' : 'guest',
                    'text' => $m->content,
                    'time' => $m->time,
                    'created_at' => $m->created_at?->toIso8601String(),
                    'is_read' => (bool)$m->is_read,
                ];
            })->values();

            $displayName = $otherUser->name;
            if (in_array($otherUser->role, ['host', 'immo'])) {
                $displayName .= ' (Hôte Tiki)';
            }

            $conversations[] = [
                'id' => $otherUser->id,
                'userId' => $otherUser->id,
                'guest' => $displayName,
                'email' => $otherUser->email,
                'phone' => $otherUser->phone,
                'avatar' => strtoupper(substr($otherUser->name, 0, 2)),
                'property' => $propertyName,
                'booking_id' => $booking?->id ?? $lastMsg?->booking_id,
                'property_id' => $booking?->property_id ?? $lastMsg?->property_id,
                'unread_count' => $unreadCount,
                'last_message' => [
                    'text' => $lastMsg?->content ?? '',
                    'time' => $lastMsg?->time ?? '',
                ],
                'chat' => $chat,
            ];
        }

        // Trier par date du dernier message descendante
        usort($conversations, function ($a, $b) {
            $lastA = !empty($a['chat']) ? $a['chat'][count($a['chat']) - 1] : null;
            $lastB = !empty($b['chat']) ? $b['chat'][count($b['chat']) - 1] : null;
            $tA = $lastA['created_at'] ?? '';
            $tB = $lastB['created_at'] ?? '';
            return strcmp($tB, $tA);
        });

        return response()->json([
            'success' => true,
            'conversations' => $conversations,
        ]);
    }

    /**
     * Historique des messages échangés avec un interlocuteur
     * GET /api/messages/{userId}
     */
    public function show(Request $request, $userId): JsonResponse
    {
        $currentUser = $this->getActiveUser($request);
        $otherUser = User::find($userId);

        if (!$otherUser) {
            return response()->json([
                'success' => false,
                'message' => 'Voyageur introuvable.',
            ], 404);
        }

        // Marquer comme lus les messages reçus de cet utilisateur
        Message::where('sender_id', $userId)
            ->where('receiver_id', $currentUser->id)
            ->where('is_read', false)
            ->update(['is_read' => true]);

        $messages = Message::where(function ($q) use ($currentUser, $userId) {
            $q->where('sender_id', $currentUser->id)->where('receiver_id', $userId);
        })->orWhere(function ($q) use ($currentUser, $userId) {
            $q->where('sender_id', $userId)->where('receiver_id', $currentUser->id);
        })->orderBy('created_at', 'asc')->get();

        if (in_array($currentUser->role, ['traveler', 'user'])) {
            $booking = Booking::where(function ($q) use ($currentUser) {
                $q->where('user_id', $currentUser->id)->orWhere('email', $currentUser->email);
            })->whereNotNull('property_id')->latest()->first();
        } else {
            $booking = Booking::where(function ($q) use ($otherUser) {
                $q->where('user_id', $otherUser->id)->orWhere('email', $otherUser->email);
            })->whereNotNull('property_id')->latest()->first();
        }

        $propertyName = $booking?->property_name 
            ?? $booking?->property?->name 
            ?? 'Logement Tiki';

        $chat = $messages->map(function ($m) use ($currentUser) {
            $isMe = ((int)$m->sender_id === (int)$currentUser->id);
            return [
                'id' => $m->id,
                'sender_id' => $m->sender_id,
                'is_me' => $isMe,
                'sender' => $isMe ? 'host' : 'guest',
                'text' => $m->content,
                'time' => $m->time,
                'created_at' => $m->created_at?->toIso8601String(),
                'is_read' => (bool)$m->is_read,
            ];
        })->values();

        return response()->json([
            'success' => true,
            'user' => [
                'id' => $otherUser->id,
                'name' => $otherUser->name,
                'email' => $otherUser->email,
                'phone' => $otherUser->phone,
                'avatar' => strtoupper(substr($otherUser->name, 0, 2)),
                'property' => $propertyName,
            ],
            'messages' => $chat,
        ]);
    }

    /**
     * Envoyer un nouveau message
     * POST /api/messages/send
     */
    public function send(Request $request): JsonResponse
    {
        $request->validate([
            'receiver_id' => 'required|exists:users,id',
            'content' => 'required|string|min:1',
            'booking_id' => 'nullable|exists:bookings,id',
            'property_id' => 'nullable|exists:properties,id',
        ]);

        $currentUser = $this->getActiveUser($request);

        $bookingId = $request->booking_id;
        $propertyId = $request->property_id;

        if (!$propertyId && $bookingId) {
            $propertyId = Booking::find($bookingId)?->property_id;
        }

        if (!$propertyId) {
            $propertyId = Property::first()?->id;
        }

        $message = Message::create([
            'sender_id' => $currentUser->id,
            'receiver_id' => $request->receiver_id,
            'booking_id' => $bookingId,
            'property_id' => $propertyId,
            'content' => $request->content,
            'is_read' => false,
        ]);

        return response()->json([
            'success' => true,
            'message' => [
                'id' => $message->id,
                'sender' => 'host',
                'text' => $message->content,
                'time' => $message->time,
                'created_at' => $message->created_at->toIso8601String(),
                'is_read' => false,
            ],
        ], 201);
    }
}
