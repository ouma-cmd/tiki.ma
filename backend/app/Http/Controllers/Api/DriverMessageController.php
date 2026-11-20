<?php

namespace App\Http\Controllers\Api;

use App\Models\DriverMessage;
use App\Models\Message;
use App\Models\Booking;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class DriverMessageController extends BaseApiController
{
    /**
     * Résout l'utilisateur authentifié
     */
    protected function getAuthenticatedUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if ($user) {
            return $user;
        }

        $userId = $request->header('X-User-Id') ?? $request->input('user_id');
        if ($userId) {
            return User::find($userId);
        }

        return null;
    }

    /**
     * Total des messages non lus pour le badge de la sidebar ("Messages chauffeurs (X)")
     * GET /api/driver-messages/unread-count
     */
    public function unreadCount(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['unread_count' => 0]);
        }

        if ($user->role === 'driver') {
            $cleanName = trim(explode('(', $user->name)[0]);
            $count = DriverMessage::where('driver_name', 'LIKE', "%{$cleanName}%")
                ->where('is_read', false)
                ->where('sender_type', 'admin')
                ->count();
        } elseif ($user->role === 'auto') {
            $myCarIds = Car::where('user_id', $user->id)->pluck('id');
            $driverCount = 0;
            if ($myCarIds->isNotEmpty()) {
                $myBookingIds = Booking::whereIn('car_id', $myCarIds)->pluck('id');
                $driverCount = DriverMessage::whereIn('booking_id', $myBookingIds)
                    ->where('is_read', false)
                    ->where('sender_type', 'driver')
                    ->count();
            }
            $travelerCount = Message::where('receiver_id', $user->id)
                ->where('is_read', false)
                ->count();
            $count = $driverCount + $travelerCount;
        } else {
            $count = DriverMessage::where('is_read', false)
                ->where('sender_type', 'driver')
                ->count();
        }

        return response()->json([
            'unread_count' => $count,
        ]);
    }

    /**
     * Liste des conversations réelles strictement isolées par agence / utilisateur
     * GET /api/driver-messages/conversations
     */
    public function conversations(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        // 1. Si l'utilisateur connecté est un chauffeur : canal avec la coordination
        if ($user->role === 'driver') {
            $driver = trim(explode('(', $user->name)[0]);
            $lastMsg = DriverMessage::where('driver_name', 'LIKE', "%{$driver}%")
                ->latest('created_at')
                ->first();

            $unreadCount = DriverMessage::where('driver_name', 'LIKE', "%{$driver}%")
                ->where('sender_type', 'admin')
                ->where('is_read', false)
                ->count();

            return response()->json([
                [
                    'id' => 0,
                    'driver_name' => $user->name,
                    'booking_id' => $lastMsg ? $lastMsg->booking_id : null,
                    'booking_reference' => 'Tiki Dispatch',
                    'contact' => 'Coordination Flotte Tiki',
                    'role' => 'Superviseur & Dispatch Central',
                    'avatar' => 'AD',
                    'last_message' => $lastMsg ? $lastMsg->message : '',
                    'last_message_time' => $lastMsg ? $lastMsg->time : '',
                    'unread_count' => $unreadCount,
                ]
            ]);
        }

        // 2. Si l'utilisateur est une agence auto : isole STRICTEMENT selon ses véhicules (cars.user_id = $user->id)
        if ($user->role === 'auto') {
            $myCars = Car::where('user_id', $user->id)->get();
            $myCarIds = $myCars->pluck('id');
            $myBookings = Booking::whereIn('car_id', $myCarIds)->get();
            $myBookingIds = $myBookings->pluck('id');

            $driverNames = $myCars
                ->pluck('driver')
                ->filter(fn($d) => !empty($d) && $d !== 'Sans chauffeur (Location libre)')
                ->map(fn($d) => trim(explode('(', $d)[0]))
                ->unique()
                ->values();

            $driverUsers = User::where('role', 'driver')->get();
            $conversations = [];
            $index = 0;

            foreach ($driverNames as $driver) {
                $matchedUser = $driverUsers->first(fn($u) => str_contains(strtolower($u->name), strtolower($driver)) || str_contains(strtolower($driver), strtolower($u->name)));
                $driverUserId = $matchedUser ? $matchedUser->id : null;

                $lastMsg = DriverMessage::whereIn('booking_id', $myBookingIds)
                    ->where('driver_name', 'LIKE', "%{$driver}%")
                    ->latest('created_at')
                    ->first();

                $unreadCount = DriverMessage::whereIn('booking_id', $myBookingIds)
                    ->where('driver_name', 'LIKE', "%{$driver}%")
                    ->where('sender_type', 'driver')
                    ->where('is_read', false)
                    ->count();

                $car = $myCars->first(fn($c) => str_contains($c->driver, $driver));
                $booking = $myBookings->first(fn($b) => $b->car_id === $car?->id);

                $carName = $car ? ($car->brand . ' ' . $car->model) : 'Véhicule Flotte';
                $initials = collect(explode(' ', $driver))->map(fn($part) => strtoupper(substr($part, 0, 1)))->implode('');
                if (empty($initials)) $initials = 'CH';

                $conversations[] = [
                    'id' => $driverUserId ? (int)$driverUserId : ($index + 1000),
                    'receiver_id' => $driverUserId,
                    'driver_id' => $driverUserId,
                    'driver_name' => $driver,
                    'booking_id' => $booking ? $booking->id : ($lastMsg ? $lastMsg->booking_id : null),
                    'booking_reference' => $booking ? ($booking->reference ?: 'TK-AUTO-' . $booking->id) : null,
                    'contact' => "{$driver} ({$carName})",
                    'role' => "Chauffeur " . ($booking ? ($booking->reference ?: 'Mission') : 'Tiki VIP'),
                    'avatar' => $initials,
                    'last_message' => $lastMsg ? $lastMsg->message : '',
                    'last_message_time' => $lastMsg ? $lastMsg->time : '',
                    'last_message_timestamp' => $lastMsg && $lastMsg->created_at ? $lastMsg->created_at->timestamp : 0,
                    'unread_count' => $unreadCount,
                    'type' => 'driver',
                ];

                $index++;
            }

            // Intégration des conversations avec les clients / voyageurs (table messages)
            $clientMessages = Message::where(function ($q) use ($user) {
                $q->where('receiver_id', $user->id)
                  ->orWhere('sender_id', $user->id);
            })
            ->with(['sender', 'receiver', 'booking.car'])
            ->latest('created_at')
            ->get();

            $interlocutors = [];
            foreach ($clientMessages as $m) {
                $otherId = ($m->sender_id === $user->id) ? $m->receiver_id : $m->sender_id;
                if (!$otherId || $otherId === $user->id) continue;
                if (!isset($interlocutors[$otherId])) {
                    $interlocutors[$otherId] = [];
                }
                $interlocutors[$otherId][] = $m;
            }

            foreach ($interlocutors as $otherId => $msgs) {
                $latest = $msgs[0];
                $otherUser = ($latest->sender_id === $user->id) ? $latest->receiver : $latest->sender;
                if (!$otherUser) {
                    $otherUser = User::find($otherId);
                }
                if (!$otherUser) continue;

                if ($otherUser->role === 'driver' && collect($conversations)->contains('receiver_id', $otherUser->id)) {
                    continue;
                }

                $unreadCount = Message::where('sender_id', $otherId)
                    ->where('receiver_id', $user->id)
                    ->where('is_read', false)
                    ->count();

                $booking = null;
                if ($latest->booking_id) {
                    $booking = Booking::with('car')->find($latest->booking_id);
                }
                if (!$booking) {
                    $booking = Booking::with('car')
                        ->where('user_id', $otherId)
                        ->whereIn('car_id', $myCarIds)
                        ->latest('id')
                        ->first();
                }

                $carName = 'Location Auto';
                if ($booking) {
                    if ($booking->car) {
                        $carName = $booking->car->brand . ' ' . $booking->car->model;
                    } elseif (!empty($booking->car_name)) {
                        $carName = $booking->car_name;
                    }
                }

                $contactName = $otherUser->name;
                $initials = collect(explode(' ', $contactName))->map(fn($part) => strtoupper(substr($part, 0, 1)))->implode('');
                if (empty($initials)) $initials = 'CL';

                $conversations[] = [
                    'id' => (int)$otherId,
                    'receiver_id' => (int)$otherId,
                    'driver_id' => null,
                    'driver_name' => $contactName,
                    'booking_id' => $booking ? $booking->id : ($latest->booking_id ?: null),
                    'booking_reference' => $booking ? ($booking->reference ?: 'TK-AUTO-' . $booking->id) : null,
                    'contact' => "{$contactName} ({$carName})",
                    'role' => "Client " . ($booking ? ($booking->reference ?: 'Réservation') : 'Tiki'),
                    'avatar' => $initials,
                    'last_message' => $latest->content ?: $latest->message ?: '',
                    'last_message_time' => $latest->time ?: ($latest->created_at ? $latest->created_at->format('H:i') : ''),
                    'last_message_timestamp' => $latest->created_at ? $latest->created_at->timestamp : 0,
                    'unread_count' => $unreadCount,
                    'type' => 'client',
                ];
            }

            // Trier les conversations par date du dernier message (les plus récentes en premier)
            usort($conversations, function ($a, $b) {
                return ($b['last_message_timestamp'] ?? 0) <=> ($a['last_message_timestamp'] ?? 0);
            });

            return response()->json($conversations);
        }

        // 3. Utilisateur Administrateur Global
        $driverNames = User::where('role', 'driver')->pluck('name')
            ->map(fn($n) => trim(explode('(', $n)[0]))
            ->filter()
            ->unique()
            ->values();

        $conversations = [];
        $index = 0;

        foreach ($driverNames as $driver) {
            $lastMsg = DriverMessage::where('driver_name', 'LIKE', "%{$driver}%")
                ->latest('created_at')
                ->first();

            $unreadCount = DriverMessage::where('driver_name', 'LIKE', "%{$driver}%")
                ->where('sender_type', 'driver')
                ->where('is_read', false)
                ->count();

            $booking = Booking::with('car')->whereHas('car', function ($q) use ($driver) {
                $q->where('driver', 'like', "%{$driver}%");
            })->first();

            $carName = $booking ? ($booking->car ? ($booking->car->brand . ' ' . $booking->car->model) : $booking->car_name) : 'Véhicule Flotte';
            $initials = collect(explode(' ', $driver))->map(fn($part) => strtoupper(substr($part, 0, 1)))->implode('');
            if (empty($initials)) $initials = 'CH';

            $conversations[] = [
                'id' => $index + 1,
                'driver_name' => $driver,
                'booking_id' => $booking ? $booking->id : ($lastMsg ? $lastMsg->booking_id : null),
                'booking_reference' => $booking ? ($booking->reference ?: 'TK-AUTO-' . $booking->id) : null,
                'contact' => "{$driver} ({$carName})",
                'role' => "Chauffeur " . ($booking ? ($booking->reference ?: 'Mission') : 'Tiki VIP'),
                'avatar' => $initials,
                'last_message' => $lastMsg ? $lastMsg->message : '',
                'last_message_time' => $lastMsg ? $lastMsg->time : '',
                'unread_count' => $unreadCount,
            ];

            $index++;
        }

        return response()->json($conversations);
    }

    /**
     * Historique ordonné (ASC) par driver_name ou booking_id, et marque les messages reçus comme lus
     * GET /api/driver-messages/thread
     */
    public function thread(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $isDriver = $user->role === 'driver';

        if ($isDriver) {
            $driverName = $user->name;
            $cleanDriver = trim(explode('(', $driverName)[0]);
            $bookingId = null;

            $messages = DriverMessage::where(function ($q) use ($driverName, $cleanDriver) {
                    $q->where('driver_name', $driverName)
                      ->orWhere('driver_name', 'LIKE', "%{$cleanDriver}%");
                })
                ->orderBy('created_at', 'asc')
                ->get();

            // Marque les messages de l'admin reçus par le chauffeur comme lus
            DriverMessage::where(function ($q) use ($driverName, $cleanDriver) {
                    $q->where('driver_name', $driverName)
                      ->orWhere('driver_name', 'LIKE', "%{$cleanDriver}%");
                })
                ->where('sender_type', 'admin')
                ->where('is_read', false)
                ->update(['is_read' => true]);

            $unreadCount = DriverMessage::where(function ($q) use ($driverName, $cleanDriver) {
                    $q->where('driver_name', $driverName)
                      ->orWhere('driver_name', 'LIKE', "%{$cleanDriver}%");
                })
                ->where('sender_type', 'admin')
                ->where('is_read', false)
                ->count();
        } else {
            $rawDriverName = $request->query('driver_name');
            $cleanDriver = !empty($rawDriverName) ? trim(explode('(', $rawDriverName)[0]) : '';
            $receiverId = $request->query('receiver_id') ?? $request->query('contact_id');

            $bookingId = $request->query('booking_id');
            if ($bookingId && !is_numeric($bookingId)) {
                $b = Booking::where('reference', $bookingId)->first();
                $bookingId = $b ? $b->id : null;
            }

            // Détection si la requête concerne un client / voyageur (table messages)
            $isClientConversation = false;
            $interlocutorUser = null;

            if ($receiverId) {
                $candidate = User::find($receiverId);
                if ($candidate && $candidate->role !== 'driver') {
                    $isClientConversation = true;
                    $interlocutorUser = $candidate;
                }
            }

            if (!$isClientConversation && $cleanDriver) {
                $candidate = User::where('name', 'LIKE', "%{$cleanDriver}%")
                    ->where('role', '!=', 'driver')
                    ->first();
                if ($candidate) {
                    $isClientConversation = true;
                    $interlocutorUser = $candidate;
                    $receiverId = $candidate->id;
                }
            }

            if (!$isClientConversation && $bookingId) {
                $b = Booking::find($bookingId);
                if ($b && $b->user_id && $b->user_id !== $user->id) {
                    $candidate = User::find($b->user_id);
                    if ($candidate && ($candidate->role !== 'driver')) {
                        $isClientConversation = true;
                        $interlocutorUser = $candidate;
                        $receiverId = $candidate->id;
                    }
                }
            }

            // Si c'est un client, récupérer le fil de discussion depuis la table messages
            if ($isClientConversation && $receiverId) {
                $clientMsgs = Message::where(function ($q) use ($user, $receiverId) {
                    $q->where(function ($sub) use ($user, $receiverId) {
                        $sub->where('sender_id', $user->id)->where('receiver_id', $receiverId);
                    })->orWhere(function ($sub) use ($user, $receiverId) {
                        $sub->where('sender_id', $receiverId)->where('receiver_id', $user->id);
                    });
                })
                ->orderBy('created_at', 'asc')
                ->get();

                // Marquer les messages reçus du client comme lus
                Message::where('sender_id', $receiverId)
                    ->where('receiver_id', $user->id)
                    ->where('is_read', false)
                    ->update(['is_read' => true]);

                $unreadCount = Message::where('receiver_id', $user->id)
                    ->where('is_read', false)
                    ->count();

                $formatted = $clientMsgs->map(function ($m) use ($user, $interlocutorUser) {
                    $isMe = ((int)$m->sender_id === (int)$user->id);
                    return [
                        'id' => $m->id,
                        'booking_id' => $m->booking_id,
                        'driver_name' => $isMe ? 'Vous' : ($interlocutorUser ? $interlocutorUser->name : 'Client'),
                        'receiver_id' => $interlocutorUser ? $interlocutorUser->id : null,
                        'sender' => $isMe ? 'manager' : 'driver',
                        'sender_type' => $isMe ? 'admin' : 'client',
                        'message' => $m->content ?: $m->message ?: '',
                        'text' => $m->content ?: $m->message ?: '',
                        'time' => $m->time ?: ($m->created_at ? $m->created_at->format('H:i') : ''),
                        'is_read' => true,
                        'created_at' => $m->created_at ? $m->created_at->toISOString() : now()->toISOString(),
                    ];
                });

                return response()->json([
                    'success' => true,
                    'driver_name' => $interlocutorUser ? $interlocutorUser->name : ($cleanDriver ?: 'Client'),
                    'receiver_id' => (int)$receiverId,
                    'booking_id' => $bookingId ?? null,
                    'unread_count' => $unreadCount,
                    'messages' => $formatted,
                    'data' => $formatted,
                ]);
            }

            // Sinon, fil chauffeur classique (table driver_messages)
            // Si c'est une agence auto, vérifier qu'elle a le droit d'accéder à ce chauffeur / réservation
            if ($user->role === 'auto') {
                $myCarIds = Car::where('user_id', $user->id)->pluck('id');
                $myBookingIds = Booking::whereIn('car_id', $myCarIds)->pluck('id');

                $allowedDrivers = Car::where('user_id', $user->id)
                    ->whereNotNull('driver')
                    ->pluck('driver')
                    ->map(fn($d) => trim(explode('(', $d)[0]))
                    ->unique();

                if ($cleanDriver && !$allowedDrivers->contains($cleanDriver)) {
                    return response()->json([
                        'success' => true,
                        'driver_name' => $cleanDriver,
                        'booking_id' => $bookingId,
                        'unread_count' => 0,
                        'messages' => [],
                        'data' => [],
                    ]);
                }

                $query = DriverMessage::whereIn('booking_id', $myBookingIds);
                if ($cleanDriver) {
                    $query->where('driver_name', 'LIKE', "%{$cleanDriver}%");
                }
                if ($bookingId) {
                    $query->where('booking_id', $bookingId);
                }

                $messages = $query->orderBy('created_at', 'asc')->get();
            } else {
                $query = DriverMessage::query();
                if ($bookingId && $cleanDriver) {
                    $query->where(function ($q) use ($bookingId, $cleanDriver) {
                        $q->where('booking_id', $bookingId)
                          ->orWhere('driver_name', 'LIKE', "%{$cleanDriver}%");
                    });
                } elseif ($bookingId) {
                    $query->where('booking_id', $bookingId);
                } elseif ($cleanDriver) {
                    $query->where('driver_name', 'LIKE', "%{$cleanDriver}%");
                } else {
                    $query->whereRaw('1 = 0');
                }
                $messages = $query->orderBy('created_at', 'asc')->get();
            }

            // Marque les messages reçus du chauffeur comme lus
            if ($messages->isNotEmpty()) {
                DriverMessage::whereIn('id', $messages->pluck('id'))
                    ->where('sender_type', 'driver')
                    ->where('is_read', false)
                    ->update(['is_read' => true]);
            }

            $unreadCount = DriverMessage::where('is_read', false)
                ->where('sender_type', 'driver')
                ->count();

            $driverName = $cleanDriver;
        }

        $formatted = $messages->map(function ($m) {
            return [
                'id' => $m->id,
                'booking_id' => $m->booking_id,
                'driver_name' => $m->driver_name,
                'sender' => $m->sender_type === 'admin' ? 'manager' : 'driver',
                'sender_type' => $m->sender_type,
                'message' => $m->message,
                'text' => $m->message,
                'time' => $m->time,
                'is_read' => true,
                'created_at' => $m->created_at->toISOString(),
            ];
        });

        return response()->json([
            'success' => true,
            'driver_name' => $driverName ?? '',
            'booking_id' => $bookingId ?? null,
            'unread_count' => $unreadCount ?? 0,
            'messages' => $formatted,
            'data' => $formatted,
        ]);
    }

    /**
     * Envoi d'un nouveau message chauffeur / flotte
     * POST /api/driver-messages
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'message' => 'required|string|min:1',
            'driver_name' => 'nullable|string',
            'receiver_id' => 'nullable|integer',
            'booking_id' => 'nullable',
            'sender_type' => 'nullable|string|in:admin,driver',
        ]);

        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $isDriver = $user->role === 'driver';

        if ($isDriver) {
            $senderType = 'driver';
            $driverName = trim(explode('(', $user->name)[0]);
            $bookingId = $request->input('booking_id');
        } else {
            $senderType = $request->input('sender_type', 'admin');
            $rawDriverName = $request->input('driver_name');
            $receiverId = $request->input('receiver_id');
            $cleanDriver = !empty($rawDriverName) ? trim(explode('(', $rawDriverName)[0]) : '';

            $bookingId = $request->input('booking_id');
            if ($bookingId && !is_numeric($bookingId)) {
                $b = Booking::where('reference', $bookingId)->first();
                $bookingId = $b ? $b->id : null;
            }

            // Vérifier si le message est destiné à un client / voyageur (table messages)
            $isClientDest = false;
            $destUser = null;

            if ($receiverId) {
                $destUser = User::find($receiverId);
                if ($destUser && $destUser->role !== 'driver') {
                    $isClientDest = true;
                }
            }

            if (!$isClientDest && $cleanDriver) {
                $destUser = User::where('name', 'LIKE', "%{$cleanDriver}%")
                    ->where('role', '!=', 'driver')
                    ->first();
                if ($destUser) {
                    $isClientDest = true;
                    $receiverId = $destUser->id;
                }
            }

            if (!$isClientDest && $bookingId) {
                $b = Booking::find($bookingId);
                if ($b && $b->user_id && $b->user_id !== $user->id) {
                    $destUser = User::find($b->user_id);
                    if ($destUser && $destUser->role !== 'driver') {
                        $isClientDest = true;
                        $receiverId = $destUser->id;
                    }
                }
            }

            if ($isClientDest && $receiverId) {
                $content = trim($request->message);
                $msg = Message::create([
                    'sender_id' => $user->id,
                    'receiver_id' => $receiverId,
                    'booking_id' => $bookingId,
                    'content' => $content,
                    'is_read' => false,
                ]);

                $formatted = [
                    'id' => $msg->id,
                    'booking_id' => $msg->booking_id,
                    'driver_name' => $cleanDriver ?: ($destUser ? $destUser->name : 'Client'),
                    'receiver_id' => $receiverId,
                    'sender' => 'manager',
                    'sender_type' => 'admin',
                    'message' => $msg->content,
                    'text' => $msg->content,
                    'time' => $msg->created_at ? $msg->created_at->format('H:i') : now()->format('H:i'),
                    'is_read' => true,
                    'created_at' => $msg->created_at ? $msg->created_at->toISOString() : now()->toISOString(),
                ];

                return response()->json([
                    'success' => true,
                    'message' => 'Message envoyé avec succès au client',
                    'data' => $formatted,
                    'unread_count' => 0,
                ], 201);
            }

            if ($receiverId && empty($cleanDriver)) {
                $driverUser = User::find($receiverId);
                if ($driverUser) {
                    $cleanDriver = trim(explode('(', $driverUser->name)[0]);
                }
            }

            $bookingId = $request->input('booking_id');
            if ($bookingId && !is_numeric($bookingId)) {
                $b = Booking::where('reference', $bookingId)->first();
                $bookingId = $b ? $b->id : null;
            }

            if (empty($cleanDriver) && $bookingId) {
                $b = Booking::with('car')->find($bookingId);
                $cleanDriver = $b && $b->car ? trim(explode('(', $b->car->driver)[0]) : 'Chauffeur';
            }
            if (empty($cleanDriver)) {
                $cleanDriver = 'Chauffeur';
            }

            $driverUser = User::where('role', 'driver')
                ->where('name', 'LIKE', "%{$cleanDriver}%")
                ->first();
            $driverName = $driverUser ? $driverUser->name : $cleanDriver;
        }

        $msg = DriverMessage::create([
            'booking_id' => $bookingId,
            'driver_name' => $driverName,
            'message' => trim($request->message),
            'sender_type' => $senderType,
            'is_read' => false,
        ]);

        $formatted = [
            'id' => $msg->id,
            'booking_id' => $msg->booking_id,
            'driver_name' => $msg->driver_name,
            'sender' => $msg->sender_type === 'admin' ? 'manager' : 'driver',
            'sender_type' => $msg->sender_type,
            'message' => $msg->message,
            'text' => $msg->message,
            'time' => $msg->time,
            'is_read' => (bool)$msg->is_read,
            'created_at' => $msg->created_at->toISOString(),
        ];

        return response()->json([
            'success' => true,
            'message' => 'Message envoyé avec succès',
            'data' => $formatted,
            'unread_count' => 0,
        ], 201);
    }

    /**
     * Liste globale (compatibilité)
     * GET /api/driver-messages
     */
    public function index(Request $request): JsonResponse
    {
        return $this->thread($request);
    }
}
