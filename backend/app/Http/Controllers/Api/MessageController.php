<?php

namespace App\Http\Controllers\Api;

use App\Models\Message;
use App\Models\Conversation;
use App\Models\Booking;
use App\Models\Property;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class MessageController extends BaseApiController
{
    /**
     * Résout l'utilisateur authentifié via Sanctum ou en-têtes d'identité
     */
    protected function getAuthenticatedUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?: ($request->user() ?: null);
        if ($user) {
            return $user;
        }

        $userId = $request->header('X-User-Id') ?? $request->input('user_id');
        if ($userId) {
            $found = User::find($userId);
            if ($found) return $found;
        }

        $email = $request->header('X-User-Email') ?? $request->input('user_email');
        if ($email) {
            $found = User::where('email', strtolower(trim($email)))->first();
            if ($found) return $found;
        }

        return auth()->user();
    }

    /**
     * Liste des conversations réelles de l'utilisateur connecté
     * GET /api/messages/conversations
     */
    public function conversations(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $userId = $user->id;

        // Assurer que le fil de bienvenue "Support Tiki Maroc 24/7" propre à cet utilisateur existe
        $admin = User::where('role', 'admin')->first() ?: User::find(14);
        $supportConv = Conversation::where('client_id', $userId)
            ->where('subject', 'Support Tiki Maroc 24/7')
            ->first();

        if (!$supportConv) {
            $supportConv = Conversation::create([
                'client_id'  => $userId,
                'host_id'    => $admin ? $admin->id : null,
                'subject'    => 'Support Tiki Maroc 24/7',
                'booking_id' => null,
            ]);

            Message::create([
                'conversation_id' => $supportConv->id,
                'sender_id'       => $admin ? $admin->id : $userId,
                'receiver_id'     => $userId,
                'body'            => "Bienvenue sur Tiki.ma ! Notre équipe d'assistance et de conciergerie est à votre disposition 24/7 pour toute question sur vos séjours et vos locations.",
                'content'         => "Bienvenue sur Tiki.ma ! Notre équipe d'assistance et de conciergerie est à votre disposition 24/7 pour toute question sur vos séjours et vos locations.",
                'is_read'         => true,
                'read_at'         => now(),
            ]);
        }

        // Récupère STRICTEMENT les conversations où client_id === $userId ou host_id === $userId
        $convs = Conversation::with(['client', 'host', 'booking.property', 'booking.car', 'lastMessage'])
            ->where(function ($q) use ($userId) {
                $q->where('client_id', $userId)
                  ->orWhere('host_id', $userId);
            })
            ->orderBy('updated_at', 'desc')
            ->get();

        $formatted = $convs->map(function ($conv) use ($userId) {
            $isClient = ((int)$conv->client_id === (int)$userId);
            $interlocutor = $isClient ? $conv->host : $conv->client;
            $isSupport = str_contains($conv->subject ?? '', 'Support') || empty($conv->host_id) || ($interlocutor && $interlocutor->role === 'admin');

            $name = $isSupport ? 'Support Tiki Maroc 24/7' : ($interlocutor?->name ?: 'Hôte Tiki');
            $avatar = $isSupport ? 'TK' : ($interlocutor?->avatar ?: strtoupper(substr($name, 0, 2)));
            $role = $isSupport ? 'Conciergerie & Assistance 24/7' : ($interlocutor?->role === 'auto' ? 'Loueur de véhicules' : 'Hôte vérifié');
            $phone = $isSupport ? '+212 5 22 00 00 00' : ($interlocutor?->phone ?: '+212 6 61 88 99 00');

            $propertyName = $isSupport ? 'Support 24/7' : ($conv->booking?->property?->name ?: ($conv->booking?->car_name ?: ($conv->subject ?: 'Séjour Tiki')));

            $lastMsg = $conv->lastMessage;
            $unreadCount = Message::where('conversation_id', $conv->id)
                ->where('sender_id', '!=', $userId)
                ->where('is_read', false)
                ->count();

            return [
                'id'              => $conv->id,
                'conversation_id' => $conv->id,
                'name'            => $name,
                'avatar'          => $avatar,
                'role'            => $role,
                'phone'           => $phone,
                'online'          => true,
                'subject'         => $conv->subject,
                'property'        => $propertyName,
                'booking_id'      => $conv->booking_id,
                'is_support'      => $isSupport,
                'interlocutor'    => [
                    'id'     => $interlocutor?->id,
                    'name'   => $name,
                    'avatar' => $avatar,
                    'role'   => $role,
                    'phone'  => $phone,
                ],
                'last_message'    => $lastMsg ? [
                    'id'          => $lastMsg->id,
                    'body'        => $lastMsg->body ?: ($lastMsg->content ?: ''),
                    'text'        => $lastMsg->body ?: ($lastMsg->content ?: ''),
                    'content'     => $lastMsg->body ?: ($lastMsg->content ?: ''),
                    'sender_id'   => $lastMsg->sender_id,
                    'receiver_id' => $lastMsg->receiver_id,
                    'is_read'     => (bool)$lastMsg->is_read,
                    'time'        => $lastMsg->time ?: ($lastMsg->created_at ? $lastMsg->created_at->format('H:i') : ''),
                    'created_at'  => $lastMsg->created_at?->toIso8601String(),
                ] : null,
                'unread_count'    => $unreadCount,
                'updated_at'      => $conv->updated_at?->toIso8601String(),
            ];
        });

        return response()->json($formatted);
    }

    /**
     * Détails et messages d'une conversation par son ID
     * GET /api/messages/conversations/{id}
     */
    public function showConversation(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $userId = $user->id;
        $conversation = Conversation::with(['client', 'host', 'booking.property', 'booking.car'])->find($id);

        if (!$conversation) {
            return response()->json(['message' => 'Conversation introuvable.'], 404);
        }

        // Vérification de sécurité stricte : l'utilisateur doit être client_id ou host_id
        if ((int)$conversation->client_id !== (int)$userId && (int)$conversation->host_id !== (int)$userId && $user->role !== 'admin') {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        // Marquer les messages reçus comme lus
        Message::where('conversation_id', $conversation->id)
            ->where('sender_id', '!=', $userId)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        $messages = Message::where('conversation_id', $conversation->id)
            ->orderBy('created_at', 'asc')
            ->get()
            ->map(function ($m) use ($userId) {
                $isMe = ((int)$m->sender_id === (int)$userId);
                $text = $m->body ?: ($m->content ?: '');
                return [
                    'id'              => $m->id,
                    'conversation_id' => $m->conversation_id,
                    'sender_id'       => $m->sender_id,
                    'receiver_id'     => $m->receiver_id,
                    'body'            => $text,
                    'text'            => $text,
                    'content'         => $text,
                    'is_me'           => $isMe,
                    'isHost'          => !$isMe,
                    'time'            => $m->time ?: ($m->created_at ? $m->created_at->format('H:i') : ''),
                    'created_at'      => $m->created_at?->toIso8601String(),
                    'is_read'         => (bool)$m->is_read,
                    'read_at'         => $m->read_at?->toIso8601String(),
                ];
            });

        $isClient = ((int)$conversation->client_id === (int)$userId);
        $interlocutor = $isClient ? $conversation->host : $conversation->client;
        $isSupport = str_contains($conversation->subject ?? '', 'Support') || empty($conversation->host_id) || ($interlocutor && $interlocutor->role === 'admin');

        $name = $isSupport ? 'Support Tiki Maroc 24/7' : ($interlocutor?->name ?: 'Hôte Tiki');
        $avatar = $isSupport ? 'TK' : ($interlocutor?->avatar ?: strtoupper(substr($name, 0, 2)));
        $role = $isSupport ? 'Conciergerie & Assistance 24/7' : ($interlocutor?->role === 'auto' ? 'Loueur de véhicules' : 'Hôte vérifié');
        $phone = $isSupport ? '+212 5 22 00 00 00' : ($interlocutor?->phone ?: '+212 6 61 88 99 00');

        return response()->json([
            'success'      => true,
            'conversation' => [
                'id'           => $conversation->id,
                'subject'      => $conversation->subject,
                'is_support'   => $isSupport,
                'interlocutor' => [
                    'id'     => $interlocutor?->id,
                    'name'   => $name,
                    'avatar' => $avatar,
                    'role'   => $role,
                    'phone'  => $phone,
                    'online' => true,
                ],
                'booking'      => $conversation->booking,
            ],
            'messages'     => $messages,
        ]);
    }

    /**
     * Enregistrer un message dans une conversation
     * POST /api/messages/conversations/{id}
     */
    public function storeConversationMessage(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $userId = $user->id;
        $conversation = Conversation::find($id);

        if (!$conversation) {
            return response()->json(['message' => 'Conversation introuvable.'], 404);
        }

        // Vérification de sécurité stricte
        if ((int)$conversation->client_id !== (int)$userId && (int)$conversation->host_id !== (int)$userId && $user->role !== 'admin') {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        $body = $request->input('body') ?? $request->input('content') ?? $request->input('text') ?? $request->input('message');
        if (empty(trim((string)$body))) {
            return response()->json(['message' => 'Le message ne peut pas être vide.'], 422);
        }

        $receiverId = ((int)$conversation->client_id === (int)$userId)
            ? $conversation->host_id
            : $conversation->client_id;

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'sender_id'       => $userId,
            'receiver_id'     => $receiverId,
            'booking_id'      => $conversation->booking_id,
            'body'            => trim($body),
            'content'         => trim($body),
            'is_read'         => false,
        ]);

        $conversation->touch();

        $text = $message->body;
        $formatted = [
            'id'              => $message->id,
            'conversation_id' => $message->conversation_id,
            'sender_id'       => $message->sender_id,
            'receiver_id'     => $message->receiver_id,
            'body'            => $text,
            'text'            => $text,
            'content'         => $text,
            'is_me'           => true,
            'isHost'          => false,
            'time'            => $message->created_at ? $message->created_at->format('H:i') : date('H:i'),
            'created_at'      => $message->created_at?->toIso8601String(),
            'is_read'         => false,
        ];

        return response()->json($formatted, 201);
    }

    /**
     * Historique par contactId (compatibilité)
     * GET /api/messages/{contactId}
     */
    public function show(Request $request, $contactId): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $userId = $user->id;

        $messages = Message::where(function ($q) use ($userId, $contactId) {
            $q->where('sender_id', $userId)->where('receiver_id', $contactId);
        })->orWhere(function ($q) use ($userId, $contactId) {
            $q->where('sender_id', $contactId)->where('receiver_id', $userId);
        })->orderBy('created_at', 'asc')->get();

        Message::where('sender_id', $contactId)
            ->where('receiver_id', $userId)
            ->where('is_read', false)
            ->update(['is_read' => true, 'read_at' => now()]);

        $formatted = $messages->map(function ($m) use ($userId) {
            $isMe = ((int)$m->sender_id === (int)$userId);
            $text = $m->body ?: ($m->content ?: '');
            return [
                'id'          => $m->id,
                'sender_id'   => $m->sender_id,
                'receiver_id' => $m->receiver_id,
                'body'        => $text,
                'content'     => $text,
                'text'        => $text,
                'is_me'       => $isMe,
                'isHost'      => !$isMe,
                'time'        => $m->time ?: ($m->created_at ? $m->created_at->format('H:i') : ''),
                'created_at'  => $m->created_at?->toIso8601String(),
                'is_read'     => (bool)$m->is_read,
            ];
        });

        return response()->json($formatted);
    }

    /**
     * Messages pour hôte (compatibilité)
     */
    public function hostMessages(Request $request): JsonResponse
    {
        return $this->conversations($request);
    }

    /**
     * Envoi direct par contact ou réservation (compatibilité)
     * POST /api/messages ou POST /api/messages/send
     */
    public function store(Request $request): JsonResponse
    {
        $messageText = $request->input('body') ?? $request->input('message') ?? $request->input('content');
        if (empty(trim((string)$messageText))) {
            return response()->json([
                'success' => false,
                'message' => 'Le message ne peut pas être vide.'
            ], 422);
        }

        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $senderId = $user->id;
        $receiverId = $request->input('receiver_id') ?? $request->input('user_id');
        $conversationId = $request->input('conversation_id');

        if ($conversationId) {
            return $this->storeConversationMessage($request, $conversationId);
        }

        if (!$receiverId) {
            $admin = User::where('role', 'admin')->first();
            $receiverId = $admin ? $admin->id : 14;
        }

        // Trouver ou créer la conversation
        $conv = Conversation::where(function ($q) use ($senderId, $receiverId) {
            $q->where('client_id', $senderId)->where('host_id', $receiverId);
        })->orWhere(function ($q) use ($senderId, $receiverId) {
            $q->where('client_id', $receiverId)->where('host_id', $senderId);
        })->first();

        if (!$conv) {
            $conv = Conversation::create([
                'client_id'  => $senderId,
                'host_id'    => $receiverId,
                'subject'    => 'Discussion',
                'booking_id' => $request->input('booking_id'),
            ]);
        }

        $newMessage = Message::create([
            'conversation_id' => $conv->id,
            'sender_id'       => $senderId,
            'receiver_id'     => $receiverId,
            'property_id'     => $request->input('property_id'),
            'booking_id'      => $request->input('booking_id'),
            'body'            => trim($messageText),
            'content'         => trim($messageText),
            'is_read'         => false,
        ]);

        $conv->touch();

        return response()->json([
            'success' => true,
            'message' => 'Message envoyé avec succès.',
            'data'    => [
                'id'              => $newMessage->id,
                'conversation_id' => $conv->id,
                'sender_id'       => $newMessage->sender_id,
                'receiver_id'     => $newMessage->receiver_id,
                'body'            => $newMessage->body,
                'text'            => $newMessage->body,
                'content'         => $newMessage->content,
                'time'            => $newMessage->time,
                'is_read'         => false,
                'is_me'           => true,
                'created_at'      => $newMessage->created_at?->toIso8601String(),
            ],
        ], 201);
    }

    /**
     * Alias send
     */
    public function send(Request $request): JsonResponse
    {
        return $this->store($request);
    }
}
