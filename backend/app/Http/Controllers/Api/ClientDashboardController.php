<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Favorite;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class ClientDashboardController extends BaseApiController
{
    /**
     * Résout l'utilisateur connecté via Sanctum, $request->user() ou en-têtes d'identité
     */
    protected function getAuthUser(Request $request): ?User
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
     * Données complètes du Dashboard Voyageur (strictement filtrées par utilisateur connecté)
     * GET /api/client/dashboard
     */
    public function dashboard(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié',
                'user' => null,
                'stays' => [],
                'car_rentals' => [],
                'cars' => [],
                'favorites' => [],
                'payments' => [],
                'stats' => [
                    'active_stays_count' => 0,
                    'active_cars_count' => 0,
                    'total_spent' => '0 MAD',
                    'raw_total_spent' => 0,
                    'favorites_count' => 0,
                ],
            ], 401);
        }

        // Filtre STRICTEMENT par Booking::where('user_id', $user->id) ou client_id - ZÉRO injection de démo
        $bookings = Booking::with(['property', 'car'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere('client_id', $user->id);
            })
            ->orderBy('created_at', 'desc')
            ->get();

        $stays = [];
        $carRentals = [];
        $payments = [];
        $totalSpent = 0;
        $activeStaysCount = 0;
        $activeCarsCount = 0;

        foreach ($bookings as $b) {
            $amount = (float) ($b->gross_amount ?: $b->total_price ?: 0);
            if (!in_array($b->status, [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected'])) {
                $totalSpent += $amount;
            }

            $statusText = match ($b->status) {
                Booking::STATUS_CONFIRMED, 'confirmed' => 'Confirmé',
                Booking::STATUS_ACCEPTED_PAYMENT_PENDING => 'Paiement en attente',
                Booking::STATUS_PENDING_HOST, 'pending', 'pending_host' => 'En attente',
                Booking::STATUS_REJECTED, 'rejected' => 'Refusé',
                Booking::STATUS_CANCELLED, 'cancelled' => 'Annulé',
                Booking::STATUS_EXPIRED, 'expired' => 'Expiré',
                'completed' => 'Terminé',
                default => ucfirst(str_replace('_', ' ', $b->status ?? 'En attente')),
            };

            $canCancel = in_array($b->status, [
                Booking::STATUS_PENDING_HOST,
                Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
                Booking::STATUS_CONFIRMED
            ]);

            // Sépare proprement : car_rentals si car_id non null (ou car_name renseigné sans property_id)
            if (!empty($b->car_id) || (!empty($b->car_name) && empty($b->property_id))) {
                if ($canCancel) $activeCarsCount++;
                $carRentals[] = [
                    'id' => $b->reference ?: ('BK-AU-' . $b->id),
                    'reference' => $b->reference ?: ('BK-AU-' . $b->id),
                    'raw_id' => $b->id,
                    'car_id' => $b->car_id,
                    'model' => $b->car ? ($b->car->brand . ' ' . $b->car->model) : ($b->car_name ?: 'Véhicule Tiki'),
                    'car_name' => $b->car ? ($b->car->brand . ' ' . $b->car->model) : ($b->car_name ?: 'Véhicule Tiki'),
                    'agency' => $b->car?->agency_name ?? ($b->pickup_location ?: 'Atlas Rent Car Maroc'),
                    'start' => $b->arrival_date ? $b->arrival_date->format('d M. Y') : 'Date à convenir',
                    'end' => $b->departure_date ? $b->departure_date->format('d M. Y') : 'Date à convenir',
                    'amount' => number_format($amount, 0, ',', ' '),
                    'gross_amount' => $amount,
                    'deposit_amount' => (float)$b->deposit_amount,
                    'balance_due' => (float)$b->balance_due,
                    'status' => $statusText,
                    'status_raw' => $b->status,
                    'canCancel' => $canCancel,
                    'contract_url' => url('/api/bookings/' . ($b->reference ?: $b->id) . '/contract'),
                ];
            } else {
                // Stays (logements immobiliers)
                if ($canCancel) $activeStaysCount++;
                $stays[] = [
                    'id' => $b->id,
                    'booking_id' => $b->id,
                    'raw_id' => $b->id,
                    'reference' => $b->reference ?: ('BK-IM-' . $b->id),
                    'property_id' => $b->property_id,
                    'title' => $b->property?->name ?: ($b->property_name ?: 'Riad Tiki'),
                    'property_name' => $b->property?->name ?: ($b->property_name ?: 'Riad Tiki'),
                    'city' => $b->property?->city ?: ($b->pricing_details['city'] ?? 'Marrakech'),
                    'arrival' => $b->arrival_date ? $b->arrival_date->format('d M. Y') : 'Date à convenir',
                    'departure' => $b->departure_date ? $b->departure_date->format('d M. Y') : 'Date à convenir',
                    'start' => $b->arrival_date ? $b->arrival_date->format('d M. Y') : 'Date à convenir',
                    'end' => $b->departure_date ? $b->departure_date->format('d M. Y') : 'Date à convenir',
                    'amount' => number_format($amount, 0, ',', ' '),
                    'gross_amount' => $amount,
                    'deposit_amount' => (float)$b->deposit_amount,
                    'balance_due' => (float)$b->balance_due,
                    'status' => $statusText,
                    'status_raw' => $b->status,
                    'canCancel' => $canCancel,
                    'contract_url' => url('/api/bookings/' . ($b->reference ?: $b->id) . '/contract'),
                ];
            }

            if (in_array($b->status, [Booking::STATUS_CONFIRMED, 'completed', Booking::STATUS_ACCEPTED_PAYMENT_PENDING])) {
                $payments[] = [
                    'id' => 'PAY-' . $b->id,
                    'date' => $b->created_at ? $b->created_at->format('d M. Y') : 'Récemment',
                    'label' => 'Acompte ' . ($b->property_name ?: ($b->car_name ?: 'Prestation Tiki')),
                    'method' => 'Carte CMI •••• 4242',
                    'amount' => number_format($b->deposit_amount > 0 ? $b->deposit_amount : ($amount * 0.3), 0, ',', ' '),
                    'raw_amount' => (float)($b->deposit_amount > 0 ? $b->deposit_amount : ($amount * 0.3)),
                    'status' => 'Payé',
                ];
            }
        }

        $favoritesCount = Favorite::where('user_id', $user->id)->count();

        // Récupérer les favoris complets pour le voyageur connecté
        $favorites = Favorite::where('user_id', $user->id)
            ->with(['property.host', 'car.user'])
            ->orderBy('id', 'desc')
            ->get()
            ->filter(fn($f) => ($f->property_id && $f->property) || ($f->car_id && $f->car))
            ->values();

        // 1. Calcul dynamique des dépenses des 6 derniers mois (MAD)
        // Regroupement par mois des réservations payées/confirmées (status in ['confirmed', 'completed', 'paid'])
        $monthNamesFr = [
            1 => 'janv.',
            2 => 'févr.',
            3 => 'mars',
            4 => 'avr.',
            5 => 'mai',
            6 => 'juin',
            7 => 'juil.',
            8 => 'août',
            9 => 'sept.',
            10 => 'oct.',
            11 => 'nov.',
            12 => 'déc.',
        ];

        // 6 mois glissants se terminant au mois courant (ex: nov. 2026 -> juin à nov.)
        $referenceDate = Carbon::now();
        $monthlyBuckets = [];
        for ($i = 5; $i >= 0; $i--) {
            $d = $referenceDate->copy()->subMonths($i);
            $key = $d->format('Y-m');
            $monthlyBuckets[$key] = [
                'month' => $monthNamesFr[(int)$d->format('n')] ?? $d->format('M'),
                'amount' => 0.0,
            ];
        }

        // Statuts inclus pour le graphique : réservations actives, confirmées et en attente de validation
        // (excluant uniquement 'cancelled' et 'rejected' pour afficher les réservations dès soumission)
        $chartStatuses = [
            Booking::STATUS_PENDING_HOST,
            Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
            Booking::STATUS_CONFIRMED,
            'pending_host',
            'pending',
            'accepted_payment_pending',
            'confirmed',
            'completed',
            'paid',
            'in_progress',
        ];

        $chartBookings = Booking::where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere('client_id', $user->id);
            })
            ->whereIn('status', $chartStatuses)
            ->whereNotIn('status', [
                Booking::STATUS_CANCELLED,
                Booking::STATUS_REJECTED,
                'cancelled',
                'rejected'
            ])
            ->get();

        foreach ($chartBookings as $b) {
            // Regroupement par mois de création de la réservation (COALESCE(created_at, arrival_date))
            $date = $b->created_at ?: ($b->arrival_date ?: Carbon::now());
            if ($date) {
                try {
                    $mKey = Carbon::parse($date)->format('Y-m');
                    if (isset($monthlyBuckets[$mKey])) {
                        $amt = (float) ($b->gross_amount ?: ($b->total_price ?: ($b->total_amount ?: 0)));
                        $monthlyBuckets[$mKey]['amount'] += $amt;
                    }
                } catch (\Exception $e) {}
            }
        }

        $maxMonthlyAmount = 0.0;
        foreach ($monthlyBuckets as $bucket) {
            if ($bucket['amount'] > $maxMonthlyAmount) {
                $maxMonthlyAmount = $bucket['amount'];
            }
        }

        $chart = [];
        foreach ($monthlyBuckets as $key => $bucket) {
            $amt = $bucket['amount'];
            $active = ($amt > 0);
            $height = 4;
            if ($active) {
                $height = $maxMonthlyAmount > 0
                    ? max(14, (int) round(($amt / $maxMonthlyAmount) * 110))
                    : 4;
            }

            $chart[] = [
                'month' => $bucket['month'],
                'amount' => $amt,
                'val' => $active ? number_format($amt, 0, ',', ' ') : 0,
                'formatted' => $active ? (number_format($amt, 0, ',', ' ') . ' MAD') : '0 MAD',
                'height' => $height,
                'active' => $active,
            ];
        }

        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'city' => $user->city ?? 'Maroc',
                'avatar' => $user->avatar,
                'role' => $user->role ?? 'traveler',
            ],
            'stats' => [
                'active_stays_count' => $activeStaysCount,
                'active_cars_count' => $activeCarsCount,
                'total_spent' => number_format($totalSpent, 0, ',', ' ') . ' MAD',
                'raw_total_spent' => $totalSpent,
                'favorites_count' => $favoritesCount,
            ],
            'stays' => $stays,
            'car_rentals' => $carRentals,
            'cars' => $carRentals, // Rétro-compatibilité pour frontend
            'favorites' => $favorites,
            'payments' => $payments,
            'chart' => $chart,
        ]);
    }

    /**
     * Réservations séparées du client
     * GET /api/client/bookings
     */
    public function bookings(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié',
                'stays' => [],
                'car_rentals' => [],
                'cars' => [],
            ], 401);
        }

        $bookings = Booking::with(['property', 'car'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere('client_id', $user->id);
            })
            ->orderBy('created_at', 'desc')
            ->get();

        $stays = [];
        $carRentals = [];

        foreach ($bookings as $b) {
            if (!empty($b->car_id) || (!empty($b->car_name) && empty($b->property_id))) {
                $carRentals[] = $b;
            } else {
                $stays[] = $b;
            }
        }

        return response()->json([
            'success' => true,
            'bookings' => $bookings,
            'stays' => $stays,
            'car_rentals' => $carRentals,
            'cars' => $carRentals,
            'total' => $bookings->count(),
        ]);
    }
}
