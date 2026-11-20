<?php

namespace App\Http\Controllers\Api;

use App\Models\Message;
use App\Models\DriverMessage;
use App\Models\Booking;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class FleetMessageController extends BaseApiController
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
     * Endpoint GET /api/fleet/messages ou GET /api/auto/messages
     * Si contact_id/receiver_id est fourni, retourne le fil de discussion.
     * Sinon, retourne toutes les conversations actives groupées par interlocuteur.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $userId = $user->id;
        $contactId = $request->query('contact_id') ?? $request->query('receiver_id');

        // Si un contact spécifique est demandé, renvoyer l'historique du fil
        if ($contactId) {
            $messages = Message::where(function ($query) use ($userId, $contactId) {
                $query->where(function ($q) use ($userId, $contactId) {
                    $q->where('sender_id', $userId)->where('receiver_id', $contactId);
                })->orWhere(function ($q) use ($userId, $contactId) {
                    $q->where('sender_id', $contactId)->where('receiver_id', $userId);
                });
            })
            ->orderBy('created_at', 'asc')
            ->get();

            // Marquer comme lus
            Message::where('sender_id', $contactId)
                ->where('receiver_id', $userId)
                ->where('is_read', false)
                ->update(['is_read' => true]);

            $formatted = $messages->map(function ($m) use ($userId) {
                $isMe = ((int)$m->sender_id === (int)$userId);
                return [
                    'id' => $m->id,
                    'booking_id' => $m->booking_id,
                    'sender' => $isMe ? 'manager' : 'guest',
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
                'contact_id' => (int)$contactId,
                'messages' => $formatted,
                'data' => $formatted,
            ]);
        }

        // Sinon, renvoyer TOUTES les conversations actives groupées par interlocuteur
        return $this->conversations($request);
    }

    /**
     * Endpoint GET /api/fleet/conversations
     * Récupère uniquement les chauffeurs et conversations liés aux véhicules de cette agence (cars.user_id = $userId)
     */
    public function conversations(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $userId = $user->id;

        // 1. Récupérer uniquement les véhicules de cette agence
        $myCars = Car::where('user_id', $userId)->get();
        $myCarIds = $myCars->pluck('id');
        $myBookings = Booking::whereIn('car_id', $myCarIds)->get();
        $myBookingIds = $myBookings->pluck('id');

        // 2. Chauffeurs assignés aux véhicules de cette agence
        $assignedDrivers = $myCars
            ->pluck('driver')
            ->filter(fn($d) => !empty($d) && $d !== 'Sans chauffeur (Location libre)')
            ->map(fn($d) => trim(explode('(', $d)[0]))
            ->unique()
            ->values();

        $driverUsers = User::where('role', 'driver')->get();
        $conversations = [];
        $index = 0;

        foreach ($assignedDrivers as $driver) {
            $matchedUser = $driverUsers->first(fn($u) => str_contains(strtolower($u->name), strtolower($driver)) || str_contains(strtolower($driver), strtolower($u->name)));
            $driverUserId = $matchedUser ? $matchedUser->id : null;

            $lastDriverMsg = DriverMessage::whereIn('booking_id', $myBookingIds)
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
                'driver_name' => $driver,
                'driver_id' => $driverUserId,
                'booking_id' => $booking?->id ?: null,
                'booking_reference' => $booking ? ($booking->reference ?: 'TK-AUTO-' . $booking->id) : null,
                'contact' => "{$driver} ({$carName})",
                'role' => "Chauffeur " . ($booking ? ($booking->reference ?: 'Mission') : 'Tiki VIP'),
                'avatar' => $initials,
                'last_message' => $lastDriverMsg ? $lastDriverMsg->message : '',
                'last_message_time' => $lastDriverMsg ? $lastDriverMsg->time : '',
                'last_message_timestamp' => $lastDriverMsg && $lastDriverMsg->created_at ? $lastDriverMsg->created_at->timestamp : 0,
                'unread_count' => $unreadCount,
                'type' => 'driver',
            ];

            $index++;
        }

        // 3. Intégration des conversations avec les clients / voyageurs (table messages)
        $clientMessages = Message::where(function ($q) use ($userId) {
            $q->where('receiver_id', $userId)
              ->orWhere('sender_id', $userId);
        })
        ->with(['sender', 'receiver', 'booking.car'])
        ->latest('created_at')
        ->get();

        $interlocutors = [];
        foreach ($clientMessages as $m) {
            $otherId = ($m->sender_id === $userId) ? $m->receiver_id : $m->sender_id;
            if (!$otherId || $otherId === $userId) continue;
            if (!isset($interlocutors[$otherId])) {
                $interlocutors[$otherId] = [];
            }
            $interlocutors[$otherId][] = $m;
        }

        foreach ($interlocutors as $otherId => $msgs) {
            $latest = $msgs[0];
            $otherUser = ($latest->sender_id === $userId) ? $latest->receiver : $latest->sender;
            if (!$otherUser) {
                $otherUser = User::find($otherId);
            }
            if (!$otherUser) continue;

            if ($otherUser->role === 'driver' && collect($conversations)->contains('receiver_id', $otherUser->id)) {
                continue;
            }

            $unreadCount = Message::where('sender_id', $otherId)
                ->where('receiver_id', $userId)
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
                'driver_name' => $contactName,
                'driver_id' => null,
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

    /**
     * POST /api/fleet/messages
     * Envoie un message au chauffeur assigné
     */
    public function store(Request $request): JsonResponse
    {
        $user = $this->getAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $request->validate([
            'message' => 'nullable|string',
            'content' => 'nullable|string',
            'receiver_id' => 'nullable|integer',
            'driver_name' => 'nullable|string',
            'booking_id' => 'nullable',
        ]);

        $content = trim($request->input('message') ?? $request->input('content') ?? '');
        if (empty($content)) {
            return response()->json(['message' => 'Le message ne peut pas être vide.'], 422);
        }

        $rawDriverName = $request->input('driver_name');
        $receiverId = $request->input('receiver_id');
        $cleanDriver = !empty($rawDriverName) ? trim(explode('(', $rawDriverName)[0]) : '';

        if ($receiverId && empty($cleanDriver)) {
            $dest = User::find($receiverId);
            if ($dest) {
                $cleanDriver = trim(explode('(', $dest->name)[0]);
            }
        }

        if (empty($cleanDriver)) {
            $cleanDriver = 'Chauffeur';
        }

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

        if ($isClientDest && $receiverId) {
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
            ], 201);
        }

        $msg = DriverMessage::create([
            'booking_id' => $bookingId,
            'driver_name' => $cleanDriver,
            'message' => $content,
            'sender_type' => 'admin',
            'is_read' => false,
        ]);

        $formatted = [
            'id' => $msg->id,
            'booking_id' => $msg->booking_id,
            'driver_name' => $msg->driver_name,
            'receiver_id' => $receiverId,
            'sender' => 'manager',
            'sender_type' => 'admin',
            'message' => $msg->message,
            'text' => $msg->message,
            'time' => $msg->time,
            'is_read' => true,
            'created_at' => $msg->created_at->toISOString(),
        ];

        return response()->json([
            'success' => true,
            'message' => 'Message envoyé avec succès',
            'data' => $formatted,
        ], 201);
    }
}
