<?php

namespace App\Http\Controllers\Api;

use App\Models\DriverMessage;
use App\Models\Booking;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class DriverMessageController extends BaseApiController
{
    /**
     * Total des messages non lus pour le badge de la sidebar ("Messages chauffeurs (X)")
     * GET /api/driver-messages/unread-count
     */
    public function unreadCount(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user && $user->role === 'driver') {
            $cleanName = trim(explode('(', $user->name)[0]);
            $count = DriverMessage::where('driver_name', 'LIKE', "%{$cleanName}%")
                ->where('is_read', false)
                ->where('sender_type', 'admin')
                ->count();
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
     * Liste des conversations avec le dernier message, l'heure et le nombre de non lus
     * GET /api/driver-messages/conversations
     */
    public function conversations(Request $request): JsonResponse
    {
        $user = $request->user();

        // 1. Si l'utilisateur connecté est un chauffeur : il ne voit que son canal avec l'admin
        if ($user && $user->role === 'driver') {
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

        // 2. Si l'utilisateur est un admin : il voit toutes les conversations des chauffeurs
        $registeredDrivers = User::where('role', 'driver')->pluck('name');
        $messageDrivers = DriverMessage::select('driver_name')->distinct()->pluck('driver_name');

        $driverNames = $registeredDrivers->merge($messageDrivers)
            ->map(fn($n) => trim(explode('(', $n)[0]))
            ->filter()
            ->unique()
            ->values();

        if ($driverNames->isEmpty()) {
            $driverNames = collect(['Hamid B.', 'Rachid T.', 'Amine K.', 'Karim E.']);
        }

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

            // Trouver la réservation ou voiture associée
            $booking = null;
            if ($lastMsg && $lastMsg->booking_id) {
                $booking = Booking::with('car')->find($lastMsg->booking_id);
            }
            if (!$booking) {
                $booking = Booking::with('car')->whereHas('car', function ($q) use ($driver) {
                    $q->where('driver', 'like', "%{$driver}%");
                })->first();
            }

            $carName = $booking ? ($booking->car ? ($booking->car->brand . ' ' . $booking->car->model) : $booking->car_name) : 'Véhicule Flotte';
            $initials = collect(explode(' ', $driver))->map(fn($part) => strtoupper(substr($part, 0, 1)))->implode('');
            if (empty($initials)) $initials = 'CH';

            $conversations[] = [
                'id' => $index,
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
        $user = $request->user();
        $isDriver = $user && $user->role === 'driver';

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

            $bookingId = $request->query('booking_id');
            if ($bookingId && !is_numeric($bookingId)) {
                $b = Booking::where('reference', $bookingId)->first();
                $bookingId = $b ? $b->id : null;
            }

            // Normalisation vers l'utilisateur driver si existant
            if ($cleanDriver) {
                $matchedDriverUser = User::where('role', 'driver')
                    ->where('name', 'LIKE', "%{$cleanDriver}%")
                    ->first();
                if ($matchedDriverUser) {
                    $cleanDriver = $matchedDriverUser->name;
                }
            }

            $query = DriverMessage::query();

            // Recherche et groupement flexibles :
            // 1. Soit booking_id prioritaire si fourni
            // 2. Soit LIKE sur le nom du chauffeur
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
                $firstDriver = DriverMessage::value('driver_name') ?: 'Hamid B.';
                $cleanFirst = trim(explode('(', $firstDriver)[0]);
                $query->where('driver_name', 'LIKE', "%{$cleanFirst}%");
                $cleanDriver = $cleanFirst;
            }

            $messages = $query->orderBy('created_at', 'asc')->get();

            // Marque les messages reçus du chauffeur comme lus par l'admin
            $updateQuery = DriverMessage::where('sender_type', 'driver')->where('is_read', false);
            if ($cleanDriver && $bookingId) {
                $updateQuery->where(function ($q) use ($cleanDriver, $bookingId) {
                    $q->where('driver_name', 'LIKE', "%{$cleanDriver}%")
                      ->orWhere('booking_id', $bookingId);
                });
            } elseif ($cleanDriver) {
                $updateQuery->where('driver_name', 'LIKE', "%{$cleanDriver}%");
            } elseif ($bookingId) {
                $updateQuery->where('booking_id', $bookingId);
            }
            $updateQuery->update(['is_read' => true]);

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
            'driver_name' => $driverName,
            'booking_id' => $bookingId,
            'unread_count' => $unreadCount,
            'messages' => $formatted,
            'data' => $formatted,
        ]);
    }

    /**
     * Enregistre un nouveau message envoyé par l'admin ou le chauffeur (sans simulation de bot)
     * POST /api/driver-messages
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'message' => 'required|string|max:5000',
            'driver_name' => 'nullable|string|max:150',
            'booking_id' => 'nullable',
            'sender_type' => 'nullable|string|in:admin,driver',
        ]);

        $user = $request->user();
        $isDriver = $user && $user->role === 'driver';

        if ($isDriver) {
            $senderType = 'driver';
            $driverName = trim(explode('(', $user->name)[0]);
            $bookingId = $request->input('booking_id');
        } else {
            $senderType = $request->input('sender_type', 'admin');
            $rawDriverName = $request->input('driver_name');
            $cleanDriver = !empty($rawDriverName) ? trim(explode('(', $rawDriverName)[0]) : '';
            $bookingId = $request->input('booking_id');

            if ($bookingId && !is_numeric($bookingId)) {
                $b = Booking::where('reference', $bookingId)->first();
                $bookingId = $b ? $b->id : null;
            }

            if (empty($cleanDriver) && $bookingId) {
                $b = Booking::with('car')->find($bookingId);
                $cleanDriver = $b && $b->car ? trim(explode('(', $b->car->driver)[0]) : 'Hamid B.';
            }
            if (empty($cleanDriver)) {
                $cleanDriver = 'Hamid B.';
            }

            $driverUser = User::where('role', 'driver')
                ->where('name', 'LIKE', "%{$cleanDriver}%")
                ->first();
            $driverName = $driverUser ? $driverUser->name : $cleanDriver;
        }

        // Le message est marqué non-lu pour le destinataire
        $msg = DriverMessage::create([
            'booking_id' => $bookingId,
            'driver_name' => $driverName,
            'message' => trim($request->message),
            'sender_type' => $senderType,
            'is_read' => false,
        ]);

        $cleanTarget = trim(explode('(', $driverName)[0]);
        $unreadCount = $isDriver
            ? DriverMessage::where('driver_name', 'LIKE', "%{$cleanTarget}%")->where('is_read', false)->where('sender_type', 'admin')->count()
            : DriverMessage::where('is_read', false)->where('sender_type', 'driver')->count();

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
            'unread_count' => $unreadCount,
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
