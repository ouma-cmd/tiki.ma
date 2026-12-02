<?php

namespace App\Http\Controllers\Api;

use App\Models\Message;
use App\Models\Conversation;
use App\Models\Booking;
use App\Models\Property;
use App\Models\Car;
use App\Models\User;
use App\Events\MessageSent;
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
     * Alias standard pour index des conversations
     * GET /api/conversations
     */
    public function index(Request $request): JsonResponse
    {
        return $this->conversations($request);
    }

    /**
     * Liste des conversations réelles de l'utilisateur connecté
     * GET /api/messages/conversations ou GET /api/conversations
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

        if (!$supportConv && $user->role !== 'admin') {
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

        // Récupère bilatéralement les conversations où l'utilisateur connecté est soit le client soit l'hôte
        $query = Conversation::with(['client', 'host', 'booking.property', 'booking.car', 'latestMessage', 'lastMessage']);

        if ($user->role === 'admin') {
            $convs = $query->orderByDesc('updated_at')->get();
        } else {
            $convs = $query->where(function ($q) use ($userId) {
                $q->where('client_id', $userId)
                  ->orWhere('host_id', $userId);
            })
            ->orderByDesc('updated_at')
            ->get();
        }

        $formatted = $convs->map(function ($conv) use ($userId, $user) {
            $isClient = ((int)$conv->client_id === (int)$userId);
            $interlocutor = $isClient ? $conv->host : $conv->client;
            $isSupport = str_contains($conv->subject ?? '', 'Support') || empty($conv->host_id) || ($interlocutor && $interlocutor->role === 'admin');

            // Nom affiché : Si l'utilisateur est l'hôte, afficher impérativement le nom du VOYAGEUR ($conv->client)
            $clientName = $conv->client?->name ?: 'Voyageur Tiki';
            $hostName = $conv->host?->name ?: 'Hôte Tiki';
            $name = $isSupport ? 'Support Tiki Maroc 24/7' : ($isClient ? $hostName : $clientName);
            $avatar = $isSupport ? 'TK' : ($interlocutor?->avatar ?: strtoupper(substr($name, 0, 2)));
            $role = $isSupport ? 'Conciergerie & Assistance 24/7' : ($interlocutor?->role === 'auto' ? 'Loueur de véhicules' : ($interlocutor?->role === 'host' ? 'Hôte vérifié' : 'Voyageur'));
            $phone = $isSupport ? '+212 5 22 00 00 00' : ($interlocutor?->phone ?: '+212 6 61 88 99 00');

            $propertyName = $isSupport ? 'Support 24/7' : ($conv->booking?->property?->name ?: ($conv->booking?->car_name ?: ($conv->subject ?: 'Séjour Tiki')));

            // Catégorisation pour multi-flux
            $subjectLower = strtolower($conv->subject ?? '');
            $category = 'Immo';
            if ($conv->booking?->car_id || str_contains($subjectLower, 'auto') || str_contains($subjectLower, 'duster') || str_contains($subjectLower, 'véhicule') || str_contains($subjectLower, 'car')) {
                $category = 'Auto';
            } elseif ($isSupport) {
                $category = 'VIP Pro';
            }

            $lastMsg = $conv->latestMessage ?: $conv->lastMessage;
            $unreadCount = Message::where('conversation_id', $conv->id)
                ->where('sender_id', '!=', $userId)
                ->where('is_read', false)
                ->count();

            return [
                'id'              => $conv->id,
                'conversation_id' => $conv->id,
                'name'            => $name,
                'client_name'     => $clientName,
                'host_name'       => $hostName,
                'category'        => $category,
                'client_id'       => $conv->client_id,
                'host_id'         => $conv->host_id,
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

        try {
            broadcast(new MessageSent($message, $receiverId))->toOthers();
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Reverb Broadcast warning: ' . $e->getMessage());
        }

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

        try {
            broadcast(new MessageSent($newMessage, $receiverId))->toOthers();
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Reverb Broadcast warning: ' . $e->getMessage());
        }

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
     * Démarrer une nouvelle conversation avec un hôte/loueur ou le support
     * POST /api/conversations
     */
    public function createConversation(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $recipientId = $request->input('recipient_id') ?? $request->input('host_id') ?? $request->input('user_id');
        $subject = $request->input('subject') ?? 'Discussion';
        $bookingId = $request->input('booking_id');
        $propertyId = $request->input('property_id');
        $carId = $request->input('car_id');

        // Résolution stricte du propriétaire réel (user_id) du logement ou du véhicule
        if ($propertyId) {
            $prop = Property::find($propertyId);
            if ($prop) {
                $recipientId = $prop->user_id ?? $prop->host_id;
                $subject = $prop->title ?? ($prop->name ?? $subject);
            }
        } elseif ($carId) {
            $car = Car::find($carId);
            if ($car) {
                $recipientId = $car->user_id;
                $subject = trim(($car->brand ?? '') . ' ' . ($car->model ?? '')) ?: $subject;
            }
        } elseif ($bookingId) {
            $booking = Booking::find($bookingId);
            if ($booking) {
                $recipientId = $booking->host_id;
                $subject = $booking->property_name ?: ($booking->car_name ?: "Réservation #{$booking->reference}");
            }
        }

        // Si recipientId a été passé avec l'ID d'une annonce au lieu du user_id de l'hôte
        if ($recipientId) {
            $existingUser = User::find($recipientId);
            if (!$existingUser) {
                $propCandidate = Property::find($recipientId);
                if ($propCandidate) {
                    $recipientId = $propCandidate->user_id ?? $propCandidate->host_id;
                } else {
                    $carCandidate = Car::find($recipientId);
                    if ($carCandidate) {
                        $recipientId = $carCandidate->user_id;
                    }
                }
            }
        }

        if (!$recipientId) {
            $admin = User::where('role', 'admin')->first();
            $recipientId = $admin ? $admin->id : 14;
        }

        $conv = Conversation::where(function ($q) use ($user, $recipientId) {
            $q->where('client_id', $user->id)->where('host_id', $recipientId);
        })->orWhere(function ($q) use ($user, $recipientId) {
            $q->where('client_id', $recipientId)->where('host_id', $user->id);
        })->first();

        if (!$conv) {
            $conv = Conversation::create([
                'client_id'  => $user->id,
                'host_id'    => $recipientId,
                'subject'    => $subject,
                'booking_id' => $bookingId,
            ]);
        }

        $conv->updated_at = now();
        $conv->save();

        $firstMessage = $request->input('initial_message') ?? $request->input('message') ?? $request->input('body') ?? $request->input('content');
        if (!empty($firstMessage)) {
            $msg = Message::create([
                'conversation_id' => $conv->id,
                'sender_id'       => $user->id,
                'receiver_id'     => $recipientId,
                'booking_id'      => $bookingId,
                'property_id'     => $propertyId,
                'body'            => trim($firstMessage),
                'content'         => trim($firstMessage),
                'is_read'         => false,
            ]);

            $conv->updated_at = now();
            $conv->save();

            try {
                broadcast(new MessageSent($msg, $recipientId))->toOthers();
            } catch (\Throwable $e) {}
        }

        $conv->load(['client', 'host', 'booking.property', 'booking.car', 'latestMessage']);
        $isClient = ((int)$conv->client_id === (int)$user->id);
        $interlocutor = $isClient ? $conv->host : $conv->client;
        $isSupport = str_contains($conv->subject ?? '', 'Support') || empty($conv->host_id) || ($interlocutor && $interlocutor->role === 'admin');

        $clientName = $conv->client?->name ?: 'Voyageur Tiki';
        $hostName = $conv->host?->name ?: 'Hôte Tiki';
        $name = $isSupport ? 'Support Tiki Maroc 24/7' : ($isClient ? $hostName : $clientName);
        $avatar = $isSupport ? 'TK' : ($interlocutor?->avatar ?: strtoupper(substr($name, 0, 2)));
        $role = $isSupport ? 'Conciergerie & Assistance 24/7' : ($interlocutor?->role === 'auto' ? 'Loueur de véhicules' : ($interlocutor?->role === 'host' ? 'Hôte vérifié' : 'Voyageur'));

        $lastMsg = $conv->latestMessage ?: $conv->lastMessage;

        $formatted = [
            'id'              => $conv->id,
            'conversation_id' => $conv->id,
            'name'            => $name,
            'client_name'     => $clientName,
            'host_name'       => $hostName,
            'client_id'       => $conv->client_id,
            'host_id'         => $conv->host_id,
            'avatar'          => $avatar,
            'role'            => $role,
            'phone'           => $interlocutor?->phone ?: '+212 6 61 88 99 00',
            'online'          => true,
            'subject'         => $conv->subject,
            'property'        => $conv->booking?->property?->name ?: ($conv->booking?->car_name ?: ($conv->subject ?: 'Séjour Tiki')),
            'booking_id'      => $conv->booking_id,
            'is_support'      => $isSupport,
            'interlocutor'    => [
                'id'     => $interlocutor?->id,
                'name'   => $name,
                'avatar' => $avatar,
                'role'   => $role,
                'phone'  => $interlocutor?->phone,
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
            'unread_count'    => 0,
            'updated_at'      => $conv->updated_at?->toIso8601String(),
        ];

        return response()->json([
            'success'      => true,
            'conversation' => $formatted,
            'data'         => $formatted,
        ], 201);
    }

    /**
     * Liste des hôtes, loueurs auto et support disponibles pour démarrer une conversation
     * GET /api/users/hosts
     */
    public function getHosts(Request $request): JsonResponse
    {
        $hosts = User::whereIn('role', ['host', 'auto', 'mixte', 'admin'])
            ->orWhereJsonContains('roles', 'host')
            ->orWhereJsonContains('roles', 'auto')
            ->orWhereJsonContains('roles', 'mixte')
            ->select('id', 'name', 'company_name', 'role', 'avatar', 'phone', 'email')
            ->get()
            ->map(function ($u) {
                $isSupport = $u->role === 'admin';
                $roleLabel = match ($u->role) {
                    'auto' => 'Loueur Automobile',
                    'host' => 'Hôte Immobilier',
                    'mixte' => 'Hôte & Loueur (Mixte)',
                    'admin' => 'Support Tiki Maroc 24/7',
                    default => 'Partenaire Vérifié'
                };
                return [
                    'id'           => $u->id,
                    'name'         => $isSupport ? 'Support Tiki Maroc 24/7' : ($u->name ?: 'Partenaire Tiki'),
                    'company_name' => $u->company_name ?: ($isSupport ? 'Tiki Guard Assistance' : null),
                    'role'         => $u->role,
                    'role_label'   => $roleLabel,
                    'avatar'       => $isSupport ? 'TK' : ($u->avatar ?: strtoupper(substr($u->name ?: 'TK', 0, 2))),
                    'phone'        => $u->phone,
                    'email'        => $u->email,
                    'is_support'   => $isSupport,
                ];
            });

        return response()->json([
            'success' => true,
            'hosts'   => $hosts,
            'data'    => $hosts,
        ]);
    }

    /**
     * Alias send
     */
    public function send(Request $request): JsonResponse
    {
        return $this->store($request);
    }
}
