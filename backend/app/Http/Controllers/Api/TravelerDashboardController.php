<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class TravelerDashboardController extends BaseApiController
{
    /**
     * Données du tableau de bord Voyageur (strictement isolées pour l'utilisateur connecté)
     * GET /api/traveler/dashboard
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth('sanctum')->user() ?? $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Non authentifié',
                'user' => null,
                'stats' => [
                    'upcoming_stays' => 0,
                    'car_rentals' => 0,
                    'fidelity_points' => 0,
                    'unread_messages' => 0,
                    'active_location' => '',
                    'car_model' => '',
                ],
                'recent_bookings' => [],
            ], 401);
        }

        // Synchroniser user_id pour les réservations avec le même email si non assigné
        Booking::whereNull('user_id')
            ->where('email', $user->email)
            ->update(['user_id' => $user->id]);

        // Récupérer STRICTEMENT les réservations appartenant à cet utilisateur uniquement
        $bookings = Booking::with(['property', 'car'])
            ->where(function ($query) use ($user) {
                $query->where('user_id', $user->id)
                      ->orWhere('email', $user->email);

                // Prise en compte du nom complet si disponible (ex: Sophie Martin, Marc Dubois)
                if (!empty($user->name)) {
                    $parts = preg_split('/\s+/', trim($user->name));
                    if (count($parts) >= 2) {
                        $query->orWhere(function ($q) use ($parts) {
                            $q->where('first_name', 'like', $parts[0])
                              ->where('last_name', 'like', $parts[1]);
                        });
                    }
                }
            })
            ->orderBy('created_at', 'desc')
            ->get();

        // 1. upcoming_stays : réservations confirmées/en attente avec date d'arrivée future ou en cours
        $today = Carbon::today();
        $upcomingStays = $bookings->filter(function ($b) use ($today) {
            $isConfirmed = in_array($b->status, ['confirmed', 'in_progress', 'pending']);
            if (!$isConfirmed) return false;
            if ($b->arrival_date) {
                $arrival = Carbon::parse($b->arrival_date);
                return $arrival->gte($today) || $b->status === 'confirmed';
            }
            return true;
        })->count();

        // 2. car_rentals : réservations contenant un véhicule
        $carRentals = $bookings->filter(function ($b) {
            return !empty($b->car_id) || !empty($b->car_name);
        })->count();

        // 3. fidelity_points : 10 points par 100 MAD dépensés (soit 10%)
        $totalSpent = $bookings->sum('total_price');
        $fidelityPoints = $totalSpent > 0 ? intval(round($totalSpent * 0.1)) : 0;

        // 4. unread_messages : messages non lus destinés à cet utilisateur
        $unreadMessages = Message::where('receiver_id', $user->id)
            ->where('is_read', false)
            ->count();

        // Localisation et véhicule actifs
        $activeProperty = $bookings->first(function ($b) {
            return !empty($b->property_id) || !empty($b->property_name);
        });
        $activeLocation = $activeProperty?->property?->city
            ?? ($activeProperty?->pricing_details['city'] ?? null)
            ?? $activeProperty?->city
            ?? ($bookings->isNotEmpty() ? 'Maroc' : 'Aucun séjour en cours');

        $firstCar = $bookings->first(function ($b) {
            return !empty($b->car_id) || !empty($b->car_name);
        });
        $carModel = $firstCar ? ($firstCar->car_name ?: ($firstCar->car?->brand . ' ' . $firstCar->car?->model)) : 'Aucune location';

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'stats' => [
                'upcoming_stays' => $upcomingStays,
                'car_rentals' => $carRentals,
                'fidelity_points' => $fidelityPoints,
                'unread_messages' => $unreadMessages,
                'active_location' => $activeLocation,
                'car_model' => $carModel,
            ],
            'recent_bookings' => $bookings,
            // Rétrocompatibilité
            'totalBookings' => $bookings->count(),
            'activeBookings' => $upcomingStays,
            'carRentals' => $carRentals,
            'tikiPoints' => $fidelityPoints,
            'bookings' => $bookings,
        ]);
    }
}
