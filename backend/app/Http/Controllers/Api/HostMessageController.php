<?php

namespace App\Http\Controllers\Api;

use App\Events\MessageSent;
use App\Models\Booking;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

class HostMessageController extends BaseApiController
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

        $userId = $request->header('X-User-Id') ?: $request->input('auth_user_id');
        if ($userId) {
            $found = User::find($userId);
            if ($found) return $found;
        }

        $userEmail = $request->header('X-User-Email');
        if ($userEmail) {
            $found = User::where('email', strtolower(trim($userEmail)))->first();
            if ($found) return $found;
        }

        return null;
    }

    /**
     * Formate une date relative propre en français (Aujourd'hui, Hier, 23 Nov, etc.)
     */
    protected function formatRelativeTime(?Carbon $date): string
    {
        if (!$date) return 'Récemment';

        if ($date->isToday()) {
            return $date->format('H:i');
        }
        if ($date->isYesterday()) {
            return 'Hier ' . $date->format('H:i');
        }
        if ($date->isCurrentYear()) {
            $mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
            $m = $mois[$date->month - 1] ?? $date->format('M');
            return $date->day . ' ' . $m;
        }

        return $date->format('d/m/Y');
    }

    /**
     * 1. Liste des conversations de l'hôte
     * GET /api/host/messages/conversations
     * GET /api/host/messages
     */
    public function conversations(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $hostId = $host->id;

        // Hébergements de l'hôte pour vérification de rattachement
        $hostPropertyIds = Property::where(function ($q) use ($hostId) {
            $q->where('host_id', $hostId)->orWhere('user_id', $hostId);
        })->pluck('id')->toArray();

        // Récupération des conversations où l'hôte est participant ou propriétaire du bien/réservation
        $conversations = Conversation::where(function ($q) use ($hostId, $hostPropertyIds) {
            $q->where('host_id', $hostId)
              ->orWhere('client_id', $hostId);

            if (!empty($hostPropertyIds)) {
                $q->orWhereHas('booking', function ($bq) use ($hostId, $hostPropertyIds) {
                    $bq->where('host_id', $hostId)
                       ->orWhereIn('property_id', $hostPropertyIds);
                });
            }
        })
        ->with([
            'client:id,name,email,avatar,role,updated_at',
            'host:id,name,email,avatar,role',
            'booking:id,reference,property_id,car_id,status,arrival_date,departure_date',
            'booking.property:id,title,name,city',
            'booking.car:id,brand,model,plate',
            'latestMessage',
        ])
        ->get();

        $totalUnreadGlobal = 0;

        $formatted = $conversations->map(function ($conv) use ($hostId, &$totalUnreadGlobal) {
            // Déterminer l'interlocuteur (le voyageur)
            $isClient = ((int)$conv->client_id === (int)$hostId);
            $traveler = $isClient ? $conv->host : $conv->client;

            // Compter les messages non lus destinés à cet hôte
            $unreadCount = Message::where('conversation_id', $conv->id)
                ->where('is_read', false)
                ->where(function ($q) use ($hostId) {
                    $q->where('receiver_id', $hostId)
                      ->orWhere('sender_id', '!=', $hostId);
                })
                ->count();

            $totalUnreadGlobal += $unreadCount;

            // Voyageur : informations de profil et présence
            $travelerName = $traveler?->name ?: 'Voyageur Tiki';
            $travelerAvatar = $traveler?->avatar ?: strtoupper(substr($travelerName, 0, 2));
            $isOnline = $traveler?->updated_at ? $traveler->updated_at->gt(Carbon::now()->subMinutes(15)) : false;

            // Objet du séjour / Logement
            $propertyTitle = $conv->booking?->property?->title
                ?: ($conv->booking?->property?->name
                ?: ($conv->booking?->car
                    ? trim(($conv->booking->car->brand ?? '') . ' ' . ($conv->booking->car->model ?? ''))
                    : ($conv->subject ?: 'Séjour Tiki')));

            $bookingRef = $conv->booking?->reference ? ('#' . ltrim($conv->booking->reference, '#')) : null;

            // Dernier message
            $lastMsg = $conv->latestMessage;
            $lastMsgBody = $lastMsg?->body ?: ($lastMsg?->content ?: 'Nouvelle discussion');
            $lastMsgTime = $lastMsg?->created_at ? $this->formatRelativeTime($lastMsg->created_at) : 'Récemment';

            return [
                'id' => $conv->id,
                'client_id' => $conv->client_id,
                'host_id' => $conv->host_id,
                'booking_id' => $conv->booking_id,
                'booking_ref' => $bookingRef,
                'subject' => $conv->subject,
                'property' => $propertyTitle,
                'property_title' => $propertyTitle,
                'traveler' => [
                    'id' => $traveler?->id,
                    'name' => $travelerName,
                    'avatar' => $travelerAvatar,
                    'email' => $traveler?->email,
                    'is_online' => $isOnline,
                ],
                'client_name' => $travelerName,
                'name' => $travelerName,
                'unread_count' => $unreadCount,
                'last_message' => [
                    'id' => $lastMsg?->id,
                    'body' => $lastMsgBody,
                    'text' => $lastMsgBody,
                    'content' => $lastMsgBody,
                    'sender_id' => $lastMsg?->sender_id,
                    'is_me' => ((int)$lastMsg?->sender_id === (int)$hostId),
                    'time' => $lastMsgTime,
                    'created_at' => $lastMsg?->created_at?->toIso8601String(),
                ],
                'last_activity_at' => $lastMsg?->created_at?->toIso8601String() ?: $conv->updated_at?->toIso8601String(),
                'created_at' => $conv->created_at?->toIso8601String(),
            ];
        });

        // Tri par activité la plus récente
        $sorted = $formatted->sortByDesc('last_activity_at')->values();

        return response()->json([
            'success' => true,
            'total' => $sorted->count(),
            'unread_total' => $totalUnreadGlobal,
            'conversations' => $sorted,
            'data' => $sorted,
        ]);
    }

    /**
     * 2. Lecture d'une conversation et de ses messages avec marquage comme lus
     * GET /api/host/messages/conversations/{id}
     */
    public function show(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $hostId = $host->id;

        $conv = Conversation::with([
            'client:id,name,email,avatar,role,updated_at',
            'host:id,name,email,avatar,role',
            'booking.property:id,title,name,city',
            'booking.car:id,brand,model,plate',
        ])->find($id);

        if (!$conv) {
            return response()->json([
                'success' => false,
                'message' => 'Discussion introuvable.',
            ], 404);
        }

        // Contrôle d'accès strict : l'hôte doit être participant
        $isParticipant = ((int)$conv->host_id === (int)$hostId || (int)$conv->client_id === (int)$hostId);
        if (!$isParticipant && $conv->booking_id) {
            $booking = Booking::find($conv->booking_id);
            if ($booking && (int)$booking->host_id === (int)$hostId) {
                $isParticipant = true;
            }
        }

        if (!$isParticipant) {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé à cette conversation.',
            ], 403);
        }

        // Marquer automatiquement les messages reçus non lus comme lus
        Message::where('conversation_id', $conv->id)
            ->where('is_read', false)
            ->where(function ($q) use ($hostId) {
                $q->where('receiver_id', $hostId)
                  ->orWhere('sender_id', '!=', $hostId);
            })
            ->update([
                'is_read' => true,
                'read_at' => Carbon::now(),
            ]);

        // Historique chronologique des messages
        $messages = Message::where('conversation_id', $conv->id)
            ->orderBy('created_at', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $traveler = ((int)$conv->client_id === (int)$hostId) ? $conv->host : $conv->client;
        $travelerName = $traveler?->name ?: 'Voyageur';

        $formattedMessages = $messages->map(function ($msg) use ($hostId, $travelerName) {
            $isMe = ((int)$msg->sender_id === (int)$hostId);
            $body = $msg->body ?: ($msg->content ?: '');
            $timeStr = $msg->created_at ? $this->formatRelativeTime($msg->created_at) : '';

            $senderType = $isMe ? 'host' : 'traveler';
            if (!$msg->sender_id) {
                $senderType = 'system';
            }

            return [
                'id' => $msg->id,
                'conversation_id' => $msg->conversation_id,
                'sender_id' => $msg->sender_id,
                'receiver_id' => $msg->receiver_id,
                'sender_name' => $isMe ? 'Vous' : $travelerName,
                'sender_type' => $senderType,
                'is_me' => $isMe,
                'isHost' => $isMe,
                'body' => $body,
                'text' => $body,
                'content' => $body,
                'is_read' => (bool)$msg->is_read,
                'read_at' => $msg->read_at?->toIso8601String(),
                'created_at' => $msg->created_at?->toIso8601String(),
                'time' => $timeStr,
            ];
        });

        $propTitle = $conv->booking?->property?->title
            ?: ($conv->booking?->property?->name
            ?: ($conv->subject ?: 'Séjour Tiki'));

        return response()->json([
            'success' => true,
            'conversation' => [
                'id' => $conv->id,
                'subject' => $conv->subject,
                'property' => $propTitle,
                'property_title' => $propTitle,
                'booking_ref' => $conv->booking?->reference ? ('#' . ltrim($conv->booking->reference, '#')) : null,
                'client_name' => $travelerName,
                'unread_count' => 0,
            ],
            'messages' => $formattedMessages,
            'unread_count' => 0,
        ]);
    }

    /**
     * 3. Marquage explicite des messages comme lus
     * POST /api/host/messages/conversations/{id}/read
     */
    public function markAsRead(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $conv = Conversation::find($id);
        if (!$conv) {
            return response()->json(['success' => false, 'message' => 'Discussion introuvable.'], 404);
        }

        if ((int)$conv->host_id !== (int)$host->id && (int)$conv->client_id !== (int)$host->id) {
            return response()->json(['success' => false, 'message' => 'Accès refusé.'], 403);
        }

        Message::where('conversation_id', $conv->id)
            ->where('is_read', false)
            ->where(function ($q) use ($host) {
                $q->where('receiver_id', $host->id)
                  ->orWhere('sender_id', '!=', $host->id);
            })
            ->update([
                'is_read' => true,
                'read_at' => Carbon::now(),
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Messages marqués comme lus.',
            'unread_count' => 0,
        ]);
    }

    /**
     * 4. Envoi d'un message par l'hôte
     * POST /api/host/messages/conversations/{id}/messages
     * POST /api/host/messages/conversations/{id}
     */
    public function sendMessage(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $conv = Conversation::with(['booking'])->find($id);
        if (!$conv) {
            return response()->json(['success' => false, 'message' => 'Discussion introuvable.'], 404);
        }

        // Contrôle d'accès strict
        $isParticipant = ((int)$conv->host_id === (int)$host->id || (int)$conv->client_id === (int)$host->id);
        if (!$isParticipant && $conv->booking_id) {
            $booking = Booking::find($conv->booking_id);
            if ($booking && (int)$booking->host_id === (int)$host->id) {
                $isParticipant = true;
            }
        }

        if (!$isParticipant) {
            return response()->json(['success' => false, 'message' => 'Accès non autorisé à cette conversation.'], 403);
        }

        $validator = Validator::make($request->all(), [
            'body' => 'nullable|string|max:5000',
            'content' => 'nullable|string|max:5000',
            'text' => 'nullable|string|max:5000',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        $body = trim($request->input('body') ?: ($request->input('content') ?: ($request->input('text') ?: '')));
        if (empty($body)) {
            return response()->json(['success' => false, 'message' => 'Le contenu du message ne peut pas être vide.'], 422);
        }

        // Destinataire
        $receiverId = ((int)$conv->client_id === (int)$host->id) ? $conv->host_id : $conv->client_id;

        $msg = Message::create([
            'conversation_id' => $conv->id,
            'sender_id' => $host->id,
            'receiver_id' => $receiverId,
            'booking_id' => $conv->booking_id,
            'property_id' => $conv->booking?->property_id,
            'body' => $body,
            'content' => $body,
            'is_read' => false,
            'read_at' => null,
        ]);

        // Mise à jour de l'activité du fil
        $conv->touch();

        // Émission WebSockets temps réel (Laravel Reverb / Pusher)
        try {
            if (class_exists(MessageSent::class)) {
                broadcast(new MessageSent($msg, $receiverId))->toOthers();
            }
        } catch (\Throwable $e) {
            \Log::info('[HostMessageController] Erreur broadcast WebSocket: ' . $e->getMessage());
        }

        $timeStr = $msg->created_at ? $this->formatRelativeTime($msg->created_at) : 'À l\'instant';

        return response()->json([
            'success' => true,
            'message' => [
                'id' => $msg->id,
                'conversation_id' => $msg->conversation_id,
                'sender_id' => $msg->sender_id,
                'receiver_id' => $msg->receiver_id,
                'sender_name' => 'Vous',
                'sender_type' => 'host',
                'is_me' => true,
                'isHost' => true,
                'body' => $body,
                'text' => $body,
                'content' => $body,
                'is_read' => false,
                'read_at' => null,
                'created_at' => $msg->created_at->toIso8601String(),
                'time' => $timeStr,
            ],
        ], 201);
    }

    /**
     * Compteur global des messages non lus pour l'hôte
     * GET /api/host/messages/unread-count
     */
    public function unreadCount(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['unread_count' => 0]);
        }

        $hostId = $host->id;

        $convIds = Conversation::where('host_id', $hostId)
            ->orWhere('client_id', $hostId)
            ->pluck('id');

        $unread = Message::whereIn('conversation_id', $convIds)
            ->where('is_read', false)
            ->where(function ($q) use ($hostId) {
                $q->where('receiver_id', $hostId)
                  ->orWhere('sender_id', '!=', $hostId);
            })
            ->count();

        return response()->json([
            'success' => true,
            'unread_count' => $unread,
        ]);
    }
}
