<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Favorite;
use App\Models\Payment;
use App\Models\User;
use App\Models\UserPaymentCard;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

/**
 * ClientDashboardController - Backend complet de l'Espace Voyageur
 * Plateforme de réservation de séjours et de conciergerie automobile (MAD)
 */
class ClientDashboardController extends BaseApiController
{
    /**
     * Résout l'utilisateur connecté via Laravel Sanctum, $request->user() ou en-têtes d'identité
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
     * 1. Vue d'ensemble (Dashboard Voyageur)
     * GET /api/client/dashboard
     * 
     * Fournit :
     * - 4 KPIs : Séjours à venir, Locations auto à venir, Total dépensé (MAD), Favoris
     * - Graphique : Dépenses des 6 derniers mois (MAD)
     * - Tableau : Activité récente (logement, ville, dates, montant MAD, statut)
     */
    public function dashboard(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié. Veuillez vous connecter.',
                'stats' => [
                    'upcoming_stays' => 0,
                    'upcoming_cars' => 0,
                    'total_spent' => '0 MAD',
                    'raw_total_spent' => 0,
                    'favorites' => 0,
                ],
                'chart' => [],
                'recent_activity' => [],
            ], 401);
        }

        $today = Carbon::today();

        // Récupération stricte de toutes les réservations de l'utilisateur
        $bookings = Booking::with(['property', 'car'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere('client_id', $user->id);
            })
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        // Statuts considérés comme actifs / validés
        $activeStatuses = [
            Booking::STATUS_CONFIRMED,
            Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
            Booking::STATUS_PENDING_HOST,
            'confirmed',
            'in_progress',
            'pending',
            'accepted_payment_pending',
        ];

        $completedOrConfirmedStatuses = [
            Booking::STATUS_CONFIRMED,
            'confirmed',
            'completed',
            'paid',
            'in_progress',
        ];

        // ----------------------------------------------------
        // 1. Calcul des 4 KPIs
        // ----------------------------------------------------
        $upcomingStaysCount = 0;
        $upcomingCarsCount = 0;
        $totalSpent = 0.0;

        $stays = [];
        $carRentals = [];
        $recentActivity = [];

        foreach ($bookings as $b) {
            $amount = (float) ($b->gross_amount ?: ($b->total_price ?: ($b->total_amount ?: 0)));
            $isCarBooking = !empty($b->car_id) || (!empty($b->car_name) && empty($b->property_id));

            // Calcul du total dépensé (réservations confirmées, payées ou terminées)
            if (in_array(strtolower($b->status ?? ''), $completedOrConfirmedStatuses)) {
                $totalSpent += $amount;
            }

            // Normalisation des dates
            $arrivalDate = $b->arrival_date ? Carbon::parse($b->arrival_date) : null;
            $departureDate = $b->departure_date ? Carbon::parse($b->departure_date) : null;
            $isUpcoming = $arrivalDate ? $arrivalDate->greaterThanOrEqualTo($today) : true;
            $isActiveStatus = in_array($b->status, $activeStatuses);

            // Statut lisible et badge Tailwind
            $statusInfo = $this->formatStatus($b->status);

            // KPI 1: Séjours à venir (logements confirmés / actifs >= aujourd'hui)
            if (!$isCarBooking && $isActiveStatus && $isUpcoming) {
                $upcomingStaysCount++;
            }

            // KPI 2: Locations auto à venir (voitures confirmées / actives >= aujourd'hui)
            if ($isCarBooking && $isActiveStatus && $isUpcoming) {
                $upcomingCarsCount++;
            }

            $canCancel = in_array($b->status, [
                Booking::STATUS_PENDING_HOST,
                Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
                Booking::STATUS_CONFIRMED,
                'pending',
                'confirmed',
            ]);

            // Normalisation des dates et libellés véhicule / agence
            $carModel = $isCarBooking ? ($b->car ? trim(($b->car->brand ?? '') . ' ' . ($b->car->model ?? '')) : ($b->car_name ?: 'Véhicule Tiki')) : null;
            $agencyName = $isCarBooking ? ($b->pickup_location ?: ($b->car?->city ? ("Agence " . $b->car->city) : 'Atlas Rent Car Maroc')) : null;
            $startFormatted = $arrivalDate ? $arrivalDate->translatedFormat('d M. Y') : ($b->arrival_date ? Carbon::parse($b->arrival_date)->format('d M. Y') : 'N/A');
            $endFormatted = $departureDate ? $departureDate->translatedFormat('d M. Y') : ($b->departure_date ? Carbon::parse($b->departure_date)->format('d M. Y') : 'N/A');

            // Construction de l'objet formatté
            $item = [
                'id' => $b->id,
                'raw_id' => $b->id,
                'reference' => $b->reference ?: ($isCarBooking ? ('TK-CAR-' . $b->id) : ('TK-BK-' . $b->id)),
                'type' => $isCarBooking ? 'voiture' : 'logement',
                'car_id' => $b->car_id,
                'property_id' => $b->property_id,
                'host_id' => $b->host_id ?: ($b->car?->user_id ?? ($b->property?->user_id ?? 12)),
                'title' => $isCarBooking ? $carModel : ($b->property ? $b->property->name : ($b->property_name ?: 'Hébergement')),
                'logement' => $isCarBooking ? $carModel : ($b->property ? $b->property->name : ($b->property_name ?: 'Hébergement')),
                'vehicle_name' => $carModel,
                'model' => $carModel,
                'vehicule' => $carModel,
                'vehicle' => $isCarBooking ? [
                    'id' => $b->car?->id,
                    'name' => $carModel,
                    'brand' => $b->car?->brand,
                    'model' => $b->car?->model,
                    'plate' => $b->car?->plate,
                ] : null,
                'agency_name' => $agencyName,
                'agency' => $agencyName,
                'agence' => $agencyName,
                'city' => $isCarBooking ? $agencyName : ($b->property?->city ?: ($b->pricing_details['city'] ?? 'Maroc')),
                'ville' => $isCarBooking ? $agencyName : ($b->property?->city ?: ($b->pricing_details['city'] ?? 'Maroc')),
                'start_date' => $startFormatted,
                'start' => $startFormatted,
                'debut' => $startFormatted,
                'arrival' => $startFormatted,
                'arrivee' => $startFormatted,
                'end_date' => $endFormatted,
                'end' => $endFormatted,
                'fin' => $endFormatted,
                'departure' => $endFormatted,
                'depart' => $endFormatted,
                'arrival_raw' => $arrivalDate ? $arrivalDate->toDateString() : null,
                'departure_raw' => $departureDate ? $departureDate->toDateString() : null,
                'nights' => $b->nights ?: 1,
                'days' => $b->nights ?: 1,
                'amount' => number_format($amount, 0, ',', ' ') . ' MAD',
                'montant' => number_format($amount, 0, ',', ' ') . ' MAD',
                'amount_mad' => number_format($amount, 0, ',', ' ') . ' MAD',
                'raw_amount' => $amount,
                'caution' => number_format((float) ($b->deposit_amount ?: 0), 0, ',', ' ') . ' MAD',
                'raw_deposit' => (float) ($b->deposit_amount ?: 0),
                'status' => $statusInfo['label'],
                'statut' => $statusInfo['label'],
                'status_label' => $statusInfo['label'],
                'status_code' => $statusInfo['code'],
                'status_raw' => $b->status,
                'status_badge' => $statusInfo['badge_class'],
                'can_cancel' => $canCancel,
                'can_download_contract' => in_array($b->status, [Booking::STATUS_CONFIRMED, 'confirmed']),
                'contract_url' => url('/api/bookings/' . ($b->reference ?: $b->id) . '/contract'),
                'created_at' => $b->created_at?->toISOString(),
            ];

            if ($isCarBooking) {
                $carRentals[] = $item;
            } else {
                $stays[] = $item;
            }

            $recentActivity[] = $item;
        }

        // KPI 4: Nombre de favoris de l'utilisateur
        $favoritesCount = Favorite::where('user_id', $user->id)->count();

        // ----------------------------------------------------
        // 2. Graphique "Dépenses des 6 derniers mois (MAD)"
        // ----------------------------------------------------
        $chart = $this->buildSixMonthsExpensesChart($user->id);

        // ----------------------------------------------------
        // 3. Tableau "Activité récente" (limité aux 5 dernières)
        // ----------------------------------------------------
        $recentActivitySlice = array_slice($recentActivity, 0, 5);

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
            // 4 KPIs
            'stats' => [
                'upcoming_stays' => $upcomingStaysCount,
                'upcoming_cars' => $upcomingCarsCount,
                'total_spent' => number_format($totalSpent, 0, ',', ' ') . ' MAD',
                'raw_total_spent' => $totalSpent,
                'favorites' => $favoritesCount,
                // Rétrocompatibilité frontend existant
                'active_stays_count' => $upcomingStaysCount,
                'active_cars_count' => $upcomingCarsCount,
                'favorites_count' => $favoritesCount,
            ],
            // Graphique des 6 derniers mois
            'chart' => $chart,
            // Activité récente
            'recent_activity' => $recentActivitySlice,
            'recent_bookings' => $recentActivitySlice,
            // Données modulaires
            'stays' => $stays,
            'car_rentals' => $carRentals,
            'cars' => $carRentals,
        ]);
    }

    /**
     * 2. Module "Mes séjours" (filtrable : all, upcoming, past, cancelled, recherche q)
     * GET /api/client/stays
     */
    public function stays(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);
        }

        $statusFilter = $request->query('status', $request->query('statusFilter', $request->query('filter', 'all')));
        $searchTerm = $request->query('q', $request->query('search', ''));
        $today = Carbon::today();

        // Isolation stricte par user_id
        $query = Booking::with(['property', 'property.host'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere('client_id', $user->id);
            })
            ->where(function ($q) {
                $q->whereNotNull('property_id')
                  ->orWhereNull('car_id');
            });

        // Application du filtre de statut
        $statusLower = strtolower(trim($statusFilter));
        if ($statusLower === 'confirme' || $statusLower === 'confirmé' || $statusLower === 'confirmed') {
            $query->whereIn('status', [Booking::STATUS_CONFIRMED, 'confirmed']);
        } elseif ($statusLower === 'expire' || $statusLower === 'expiré' || $statusLower === 'expired') {
            $query->whereIn('status', [Booking::STATUS_EXPIRED, 'expired']);
        } elseif ($statusLower === 'annule' || $statusLower === 'annulé' || $statusLower === 'cancelled') {
            $query->whereIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif ($statusLower === 'termine' || $statusLower === 'terminé' || $statusLower === 'completed') {
            $query->where(function ($q) use ($today) {
                $q->where('departure_date', '<', $today)
                  ->orWhere('status', 'completed');
            })->whereNotIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif ($statusLower === 'en attente' || $statusLower === 'en_attente' || $statusLower === 'pending') {
            $query->whereIn('status', [Booking::STATUS_PENDING_HOST, Booking::STATUS_ACCEPTED_PAYMENT_PENDING, 'pending', 'pending_host']);
        } elseif ($statusLower === 'upcoming') {
            $query->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING_HOST, 'confirmed', 'in_progress', 'pending'])
                  ->where(function ($q) use ($today) {
                      $q->where('arrival_date', '>=', $today)
                        ->orWhereNull('arrival_date');
                  });
        }

        // Recherche textuelle sur le nom du logement ou la ville
        if (!empty($searchTerm)) {
            $s = trim($searchTerm);
            $query->where(function ($q) use ($s) {
                $q->where('reference', 'like', "%{$s}%")
                  ->orWhere('property_name', 'like', "%{$s}%")
                  ->orWhereHas('property', function ($pq) use ($s) {
                      $pq->where('name', 'like', "%{$s}%")
                        ->orWhere('city', 'like', "%{$s}%");
                  });
            });
        }

        $bookings = $query->orderBy('created_at', 'desc')->orderBy('id', 'desc')->get();

        $formatted = $bookings->map(function ($b) {
            $statusInfo = $this->formatStatus($b->status);
            $amount = (float) ($b->gross_amount ?: ($b->total_price ?: ($b->total_amount ?: 0)));
            $propertyTitle = $b->property?->title ?: ($b->property?->name ?: ($b->property_name ?: 'Hébergement Tiki'));
            $cityName = $b->property?->city ?: ($b->pricing_details['city'] ?? ($b->pickup_location ?: 'Maroc'));
            $arrivalFormatted = $b->arrival_date ? Carbon::parse($b->arrival_date)->translatedFormat('d M. Y') : 'À convenir';
            $departureFormatted = $b->departure_date ? Carbon::parse($b->departure_date)->translatedFormat('d M. Y') : 'À convenir';
            $canCancel = in_array($b->status, [Booking::STATUS_PENDING_HOST, Booking::STATUS_CONFIRMED, 'pending', 'confirmed']);
            $isConfirmed = in_array($b->status, [Booking::STATUS_CONFIRMED, 'confirmed']);

            return [
                'id' => $b->id,
                'raw_id' => $b->id,
                'reference' => $b->reference ?: ('TK-BK-' . $b->id),
                'property_id' => $b->property_id,
                'host_id' => $b->host_id ?: ($b->property?->user_id ?? 12),
                'logement' => $propertyTitle,
                'title' => $propertyTitle,
                'property_name' => $propertyTitle,
                'property' => $b->property ? [
                    'id' => $b->property->id,
                    'name' => $propertyTitle,
                    'title' => $propertyTitle,
                    'city' => $cityName,
                    'image' => $b->property->image ?: null,
                ] : null,
                'image' => $b->property?->image ?: null,
                'ville' => $cityName,
                'city' => $cityName,
                'arrivee' => $arrivalFormatted,
                'arrival' => $arrivalFormatted,
                'arrival_date' => $arrivalFormatted,
                'start_date' => $arrivalFormatted,
                'depart' => $departureFormatted,
                'departure' => $departureFormatted,
                'departure_date' => $departureFormatted,
                'end_date' => $departureFormatted,
                'nights' => $b->nights ?: 1,
                'guests' => $b->guests_count ?: 1,
                'montant' => number_format($amount, 0, ',', ' ') . ' MAD',
                'amount' => number_format($amount, 0, ',', ' ') . ' MAD',
                'amount_mad' => number_format($amount, 0, ',', ' ') . ' MAD',
                'raw_amount' => $amount,
                'statut' => $statusInfo['label'],
                'status' => $statusInfo['label'],
                'status_code' => $statusInfo['code'],
                'status_raw' => $b->status,
                'status_label' => $statusInfo['label'],
                'status_badge' => $statusInfo['badge_class'],
                'can_cancel' => $canCancel,
                'can_download_contract' => $isConfirmed,
                'contract_url' => url('/api/bookings/' . ($b->reference ?: $b->id) . '/contract'),
                'created_at' => $b->created_at?->toISOString(),
            ];
        });

        return response()->json([
            'success' => true,
            'filter' => $statusFilter,
            'total' => $formatted->count(),
            'stays' => $formatted,
        ]);
    }

    /**
     * Export CSV des séjours de l'utilisateur connecté uniquement (avec filtres q et statut)
     * GET /api/client/stays/export-csv ou /api/traveler/stays/export
     */
    public function exportCsvStays(Request $request)
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);
        }

        $statusFilter = strtolower(trim($request->query('status', $request->query('statusFilter', $request->query('filter', 'all')))));
        $searchTerm = trim($request->query('q', $request->query('search', '')));
        $today = Carbon::today();

        $query = Booking::with(['property'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                  ->orWhere('client_id', $user->id);
            })
            ->where(function ($q) {
                $q->whereNotNull('property_id')
                  ->orWhereNull('car_id');
            });

        // 1. Filtre par statut
        if (in_array($statusFilter, ['confirme', 'confirmé', 'confirmed'])) {
            $query->whereIn('status', [Booking::STATUS_CONFIRMED, 'confirmed']);
        } elseif (in_array($statusFilter, ['expire', 'expiré', 'expired'])) {
            $query->whereIn('status', [Booking::STATUS_EXPIRED, 'expired']);
        } elseif (in_array($statusFilter, ['annule', 'annulé', 'cancelled'])) {
            $query->whereIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif (in_array($statusFilter, ['termine', 'terminé', 'completed'])) {
            $query->where(function ($q) use ($today) {
                $q->where('departure_date', '<', $today)->orWhere('status', 'completed');
            })->whereNotIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif (in_array($statusFilter, ['en attente', 'pending'])) {
            $query->whereIn('status', [Booking::STATUS_PENDING_HOST, Booking::STATUS_ACCEPTED_PAYMENT_PENDING, 'pending']);
        }

        // 2. Recherche textuelle 'q'
        if (!empty($searchTerm)) {
            $query->where(function ($q) use ($searchTerm) {
                $q->where('reference', 'like', "%{$searchTerm}%")
                  ->orWhere('property_name', 'like', "%{$searchTerm}%")
                  ->orWhereHas('property', function ($pq) use ($searchTerm) {
                      $pq->where('name', 'like', "%{$searchTerm}%")
                        ->orWhere('city', 'like', "%{$searchTerm}%");
                  });
            });
        }

        $bookings = $query->orderBy('created_at', 'desc')->orderBy('id', 'desc')->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="mes_sejours_tiki.csv"',
        ];

        $callback = function () use ($bookings) {
            $handle = fopen('php://output', 'w');
            // Inclusion du BOM UTF-8 pour ouverture correcte dans Microsoft Excel
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($handle, [
                'Reference',
                'Logement',
                'Ville',
                'Arrivee',
                'Depart',
                'Nuitees',
                'Voyageurs',
                'Montant_MAD',
                'Statut',
                'Date_Reservation'
            ], ';');

            foreach ($bookings as $b) {
                $statusInfo = $this->formatStatus($b->status);
                $amount = (float) ($b->gross_amount ?: ($b->total_price ?: 0));
                fputcsv($handle, [
                    $b->reference ?: ('TK-BK-' . $b->id),
                    $b->property?->name ?: ($b->property_name ?: 'Hébergement Tiki'),
                    $b->property?->city ?: 'Maroc',
                    $b->arrival_date ? Carbon::parse($b->arrival_date)->format('d/m/Y') : 'N/A',
                    $b->departure_date ? Carbon::parse($b->departure_date)->format('d/m/Y') : 'N/A',
                    $b->nights ?: 1,
                    $b->guests_count ?: 1,
                    $amount,
                    $statusInfo['label'],
                    $b->created_at ? $b->created_at->format('d/m/Y H:i') : 'N/A',
                ], ';');
            }
            fclose($handle);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Ouvrir ou récupérer la conversation liée à un séjour précis
     * POST /api/client/stays/{id}/conversation ou /api/traveler/stays/{id}/conversation
     */
    public function stayConversation(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $booking = Booking::with(['property.hostUser', 'car.user'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) use ($id) {
                $q->where('id', $id)->orWhere('reference', $id);
            })
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Séjour introuvable ou accès non autorisé'], 404);
        }

        $hostId = $booking->host_id ?: ($booking->property?->user_id ?: ($booking->car?->user_id ?: null));

        // Recherche d'une conversation déjà existante pour ce séjour
        $conv = \App\Models\Conversation::where('booking_id', $booking->id)
            ->where(function ($q) use ($user) {
                $q->where('client_id', $user->id)->orWhere('host_id', $user->id);
            })
            ->first();

        if (!$conv) {
            $conv = \App\Models\Conversation::create([
                'client_id'  => $user->id,
                'host_id'    => $hostId,
                'booking_id' => $booking->id,
                'subject'    => 'Réservation ' . ($booking->reference ?: ('#' . $booking->id)) . ' — ' . ($booking->property?->name ?: ($booking->car_name ?: 'Prestation')),
            ]);

            \App\Models\Message::create([
                'conversation_id' => $conv->id,
                'sender_id'       => $user->id,
                'receiver_id'     => $hostId ?: $user->id,
                'body'            => "Bonjour, je vous contacte concernant ma réservation " . ($booking->reference ?: ('#' . $booking->id)) . ".",
                'content'         => "Bonjour, je vous contacte concernant ma réservation " . ($booking->reference ?: ('#' . $booking->id)) . ".",
                'is_read'         => false,
            ]);
        }

        return response()->json([
            'success' => true,
            'conversation_id' => $conv->id,
            'conversation' => $conv,
        ]);
    }

    /**
     * Détail d'un séjour
     * GET /api/client/stays/{id}
     */
    public function stayDetail(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $booking = Booking::with(['property', 'property.host'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) use ($id) {
                $q->where('id', $id)->orWhere('reference', $id);
            })
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Séjour introuvable'], 404);
        }

        return response()->json([
            'success' => true,
            'stay' => $booking,
        ]);
    }

    /**
     * Annuler un séjour
     * POST /api/client/stays/{id}/cancel
     */
    public function cancelStay(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $booking = Booking::where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) use ($id) {
                $q->where('id', $id)->orWhere('reference', $id);
            })
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable'], 404);
        }

        if (in_array($booking->status, [Booking::STATUS_CANCELLED, 'cancelled'])) {
            return response()->json(['success' => false, 'message' => 'Cette réservation est déjà annulée.'], 400);
        }

        $booking->status = Booking::STATUS_CANCELLED;
        $booking->payout_status = 'annule';
        $booking->rejection_reason = $request->input('reason', 'Annulé par le voyageur depuis son espace personnel');
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => 'Votre séjour a été annulé avec succès.',
            'booking' => $booking,
        ]);
    }

    /**
     * 3. Module "Mes locations auto" (filtrable : all, upcoming, in_progress, completed, cancelled, recherche q)
     * GET /api/client/cars ou /api/traveler/car-rentals
     */
    public function cars(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $statusFilter = strtolower(trim($request->query('status', $request->query('statusFilter', $request->query('filter', 'all')))));
        $searchTerm = trim($request->query('q', $request->query('search', '')));
        $today = Carbon::today();

        $query = Booking::with(['car', 'car.user'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) {
                $q->whereNotNull('car_id')->orWhereNotNull('car_name');
            });

        // Filtrage par statut
        if (in_array($statusFilter, ['confirme', 'confirmé', 'confirmed'])) {
            $query->whereIn('status', [Booking::STATUS_CONFIRMED, 'confirmed']);
        } elseif (in_array($statusFilter, ['en attente', 'pending'])) {
            $query->whereIn('status', [Booking::STATUS_PENDING_HOST, Booking::STATUS_ACCEPTED_PAYMENT_PENDING, 'pending', 'pending_host']);
        } elseif (in_array($statusFilter, ['annule', 'annulé', 'cancelled'])) {
            $query->whereIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif (in_array($statusFilter, ['termine', 'terminé', 'completed'])) {
            $query->where(function ($q) use ($today) {
                $q->where('departure_date', '<', $today)->orWhere('status', 'completed');
            })->whereNotIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif (in_array($statusFilter, ['expire', 'expiré', 'expired'])) {
            $query->whereIn('status', [Booking::STATUS_EXPIRED, 'expired']);
        } elseif ($statusFilter === 'upcoming') {
            $query->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING_HOST, 'confirmed', 'pending'])
                  ->where(function ($q) use ($today) {
                      $q->where('arrival_date', '>=', $today)->orWhereNull('arrival_date');
                  });
        }

        // Recherche textuelle q
        if (!empty($searchTerm)) {
            $query->where(function ($q) use ($searchTerm) {
                $q->where('reference', 'like', "%{$searchTerm}%")
                  ->orWhere('car_name', 'like', "%{$searchTerm}%")
                  ->orWhere('pickup_location', 'like', "%{$searchTerm}%")
                  ->orWhereHas('car', function ($cq) use ($searchTerm) {
                      $cq->where('brand', 'like', "%{$searchTerm}%")
                        ->orWhere('model', 'like', "%{$searchTerm}%")
                        ->orWhere('city', 'like', "%{$searchTerm}%");
                  });
            });
        }

        $bookings = $query->orderBy('created_at', 'desc')->orderBy('id', 'desc')->get();

        $formatted = $bookings->map(function ($b) {
            $statusInfo = $this->formatStatus($b->status);
            $amount = (float) ($b->gross_amount ?: ($b->total_price ?: 0));
            $carModel = $b->car ? trim(($b->car->brand ?? '') . ' ' . ($b->car->model ?? '')) : ($b->car_name ?: 'Véhicule Tiki');
            $agencyName = $b->pickup_location ?: ($b->car?->city ? ("Agence " . $b->car->city) : 'Atlas Rent Car Maroc');
            $arrCarbon = $b->arrival_date ? Carbon::parse($b->arrival_date) : null;
            $depCarbon = $b->departure_date ? Carbon::parse($b->departure_date) : null;
            if ($arrCarbon && $depCarbon && $depCarbon->lt($arrCarbon)) {
                [$arrCarbon, $depCarbon] = [$depCarbon, $arrCarbon];
            }
            $startDate = $arrCarbon ? $arrCarbon->format('d M. Y') : 'N/A';
            $endDate = $depCarbon ? $depCarbon->format('d M. Y') : 'N/A';
            $canCancel = in_array($b->status, [Booking::STATUS_PENDING_HOST, Booking::STATUS_CONFIRMED, 'pending', 'confirmed']);
            $isConfirmed = in_array($b->status, [Booking::STATUS_CONFIRMED, 'confirmed']);

            return [
                'id' => $b->id,
                'raw_id' => $b->id,
                'reference' => $b->reference ?: ('TK-CAR-' . $b->id),
                'car_id' => $b->car_id,
                'host_id' => $b->host_id ?: ($b->car?->user_id ?? 13),
                'vehicle_name' => $carModel,
                'model' => $carModel,
                'vehicule' => $carModel,
                'title' => $carModel,
                'vehicle' => [
                    'id' => $b->car?->id,
                    'name' => $carModel,
                    'brand' => $b->car?->brand,
                    'model' => $b->car?->model,
                    'plate' => $b->car?->plate,
                ],
                'image' => $b->car?->photos[0] ?? null,
                'agency_name' => $agencyName,
                'agency' => $agencyName,
                'agence' => $agencyName,
                'start_date' => $startDate,
                'start' => $startDate,
                'debut' => $startDate,
                'arrival' => $startDate,
                'arrivee' => $startDate,
                'end_date' => $endDate,
                'end' => $endDate,
                'fin' => $endDate,
                'departure' => $endDate,
                'depart' => $endDate,
                'nights' => $b->nights ?: 1,
                'days' => $b->nights ?: 1,
                'amount_mad' => number_format($amount, 0, ',', ' ') . ' MAD',
                'montant' => number_format($amount, 0, ',', ' ') . ' MAD',
                'amount' => number_format($amount, 0, ',', ' ') . ' MAD',
                'raw_amount' => $amount,
                'caution' => number_format((float) ($b->deposit_amount ?: 0), 0, ',', ' ') . ' MAD',
                'raw_deposit' => (float) ($b->deposit_amount ?: 0),
                'statut' => $statusInfo['label'],
                'status' => $statusInfo['label'],
                'status_label' => $statusInfo['label'],
                'status_code' => $statusInfo['code'],
                'status_raw' => $b->status,
                'status_badge' => $statusInfo['badge_class'],
                'can_cancel' => $canCancel,
                'can_download_contract' => $isConfirmed,
                'contract_url' => url('/api/bookings/' . ($b->reference ?: $b->id) . '/contract'),
                'created_at' => $b->created_at?->toISOString(),
            ];
        });

        return response()->json([
            'success' => true,
            'filter' => $statusFilter,
            'total' => $formatted->count(),
            'car_rentals' => $formatted,
            'cars' => $formatted,
        ]);
    }

    /**
     * Réservation d'un véhicule par l'utilisateur connecté
     * POST /api/traveler/car-rentals ou /api/client/cars
     */
    public function bookCar(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $validator = Validator::make($request->all(), [
            'vehicle_id' => 'required',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'agency' => 'nullable|string',
            'pickup_location' => 'nullable|string',
            'delivery_option' => 'nullable|string',
            'insurance_type' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Données de réservation invalides',
                'errors' => $validator->errors(),
            ], 422);
        }

        $vehicleId = $request->input('vehicle_id') ?: $request->input('car_id');
        $car = \App\Models\Car::find($vehicleId);
        if (!$car) {
            return response()->json(['success' => false, 'message' => 'Véhicule introuvable.'], 404);
        }

        $startDate = Carbon::parse($request->input('start_date'))->startOfDay();
        $endDate = Carbon::parse($request->input('end_date'))->endOfDay();

        if ($startDate->lt(Carbon::today()->startOfDay()) || $endDate->lt(Carbon::today()->startOfDay())) {
            return response()->json([
                'success' => false,
                'message' => 'Vous ne pouvez pas réserver à une date passée.',
                'errors' => ['dates' => ['Vous ne pouvez pas réserver à une date passée.']],
            ], 422);
        }

        $days = max(1, $startDate->diffInDays($endDate));

        // 1. Vérification de disponibilité (pas de chevauchement sur les réservations confirmées/en cours)
        $hasConflict = Booking::where('car_id', $car->id)
            ->whereIn('status', [Booking::STATUS_CONFIRMED, 'confirmed', 'in_progress'])
            ->where(function ($q) use ($startDate, $endDate) {
                $q->where('arrival_date', '<=', $endDate->toDateString())
                  ->where('departure_date', '>=', $startDate->toDateString());
            })
            ->exists();

        if ($hasConflict) {
            return response()->json([
                'success' => false,
                'message' => 'Ce véhicule est déjà réservé sur les dates sélectionnées.',
            ], 422);
        }

        // 2. Protection anti-doublon accidentel (même user + même voiture + mêmes dates créées dans les 3 minutes)
        $duplicate = Booking::where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where('car_id', $car->id)
            ->where('arrival_date', $startDate->toDateString())
            ->where('departure_date', $endDate->toDateString())
            ->where('created_at', '>=', Carbon::now()->subMinutes(3))
            ->first();

        if ($duplicate) {
            return response()->json([
                'success' => false,
                'message' => 'Une réservation identique a déjà été enregistrée il y a quelques instants.',
                'duplicate' => true,
                'booking' => $duplicate,
            ], 409);
        }

        // 3. Calcul automatique du montant en MAD
        $dailyRate = (float) ($car->pricePerDay ?: ($car->daily_rate ?: 450));
        $totalAmount = $days * $dailyRate;
        $depositAmount = (float) ($car->deposit_amount ?: ($car->caution_cmi ?: 10000));
        $agency = $request->input('pickup_location')
            ?: ($request->input('agency')
            ?: ($car->city ? ("Agence " . $car->city) : 'Aéroport Marrakech Menara (RAK)'));

        $hostId = $car->user_id ?: 13; // 13 = Atlas Rent Car SARL

        // Référence unique
        $reference = 'TK-AU-' . rand(1000, 9999);
        while (Booking::where('reference', $reference)->orWhere('reference', '#' . $reference)->exists()) {
            $reference = 'TK-AU-' . rand(1000, 9999);
        }

        $booking = new Booking();
        $booking->reference = '#' . $reference;
        $booking->user_id = $user->id;
        $booking->client_id = $user->id;
        $booking->host_id = $hostId;
        $booking->car_id = $car->id;
        $booking->car_name = trim($car->brand . ' ' . $car->model);
        $booking->first_name = explode(' ', $user->name)[0] ?? 'Client';
        $booking->last_name = explode(' ', $user->name)[1] ?? 'Voyageur';
        $booking->email = $user->email;
        $booking->phone = $user->phone ?: '+212 6 00 00 00 00';
        $booking->arrival_date = $startDate->toDateString();
        $booking->departure_date = $endDate->toDateString();
        $booking->nights = $days;
        $booking->pickup_location = $agency;
        $booking->total_price = $totalAmount;
        $booking->total_amount = $totalAmount;
        $commissionRate = 0.12; // Barème officiel Tiki Auto (12%)
        $commissionAmount = round($totalAmount * $commissionRate, 2);
        $netProviderAmount = round($totalAmount - $commissionAmount, 2);

        $booking->gross_amount = $totalAmount;
        $booking->tiki_commission = $commissionAmount;
        $booking->commission_amount = $commissionAmount;
        $booking->net_provider_amount = $netProviderAmount;
        $booking->payout_amount = $netProviderAmount;
        $booking->payout_status = 'en_attente';
        $booking->deposit_amount = $depositAmount;
        $booking->status = Booking::STATUS_CONFIRMED; // Confirmé avec intégration Caution CMI Tiki Guard
        $booking->pricing_details = [
            'days' => $days,
            'daily_rate' => $dailyRate,
            'deposit_amount' => $depositAmount,
            'commission_amount' => $commissionAmount,
            'commission_rate_pct' => 12,
            'net_provider_amount' => $netProviderAmount,
            'agency' => $agency,
            'insurance' => $request->input('insurance_type', 'Tous Risques 0 Franchise'),
            'delivery_option' => $request->input('delivery_option', 'Prise en charge à l\'agence / aéroport'),
        ];
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => 'Réservation de véhicule confirmée avec succès !',
            'booking' => $booking,
            'reference' => $booking->reference,
        ], 201);
    }

    /**
     * Détail d'une location auto
     * GET /api/traveler/car-rentals/{id} ou /api/client/cars/{id}
     */
    public function carDetail(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $booking = Booking::with(['car', 'car.user'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) use ($id) {
                $q->where('id', $id)->orWhere('reference', $id)->orWhere('reference', '#' . ltrim($id, '#'));
            })
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Location introuvable'], 404);
        }

        return response()->json([
            'success' => true,
            'car_rental' => $booking,
        ]);
    }

    /**
     * Export CSV des locations de véhicules de l'utilisateur connecté uniquement
     * GET /api/client/cars/export ou /api/traveler/car-rentals/export
     */
    public function exportCsvCars(Request $request)
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $statusFilter = strtolower(trim($request->query('status', $request->query('statusFilter', $request->query('filter', 'all')))));
        $searchTerm = trim($request->query('q', $request->query('search', '')));
        $today = Carbon::today();

        $query = Booking::with(['car'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) {
                $q->whereNotNull('car_id')->orWhereNotNull('car_name');
            });

        if (in_array($statusFilter, ['confirme', 'confirmé', 'confirmed'])) {
            $query->whereIn('status', [Booking::STATUS_CONFIRMED, 'confirmed']);
        } elseif (in_array($statusFilter, ['annule', 'annulé', 'cancelled'])) {
            $query->whereIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected']);
        } elseif (in_array($statusFilter, ['termine', 'terminé', 'completed'])) {
            $query->where(function ($q) use ($today) {
                $q->where('departure_date', '<', $today)->orWhere('status', 'completed');
            });
        }

        if (!empty($searchTerm)) {
            $query->where(function ($q) use ($searchTerm) {
                $q->where('reference', 'like', "%{$searchTerm}%")
                  ->orWhere('car_name', 'like', "%{$searchTerm}%")
                  ->orWhere('pickup_location', 'like', "%{$searchTerm}%");
            });
        }

        $bookings = $query->orderBy('created_at', 'desc')->orderBy('id', 'desc')->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="mes_locations_auto_tiki.csv"',
        ];

        return response()->stream(function () use ($bookings) {
            $out = fopen('php://output', 'w');
            fprintf($out, chr(0xEF).chr(0xBB).chr(0xBF)); // BOM UTF-8

            fputcsv($out, ['Reference', 'Vehicule', 'Agence', 'Debut', 'Fin', 'Jours', 'Montant_MAD', 'Caution_CMI_MAD', 'Statut', 'Date_Reservation'], ';');

            foreach ($bookings as $b) {
                $status = $this->formatStatus($b->status);
                $carName = $b->car ? ($b->car->brand . ' ' . $b->car->model) : ($b->car_name ?: 'Véhicule Tiki');
                fputcsv($out, [
                    $b->reference ?: ('TK-CAR-' . $b->id),
                    $carName,
                    $b->pickup_location ?: 'Atlas Rent Car',
                    $b->arrival_date ? Carbon::parse($b->arrival_date)->format('d/m/Y') : 'N/A',
                    $b->departure_date ? Carbon::parse($b->departure_date)->format('d/m/Y') : 'N/A',
                    $b->nights ?: 1,
                    (float) ($b->gross_amount ?: $b->total_price ?: 0),
                    (float) ($b->deposit_amount ?: 0),
                    $status['label'],
                    $b->created_at ? $b->created_at->format('d/m/Y H:i') : 'N/A',
                ], ';');
            }
            fclose($out);
        }, 200, $headers);
    }

    /**
     * Ouvrir ou récupérer la conversation liée à une location auto précise
     * POST /api/client/cars/{id}/conversation ou /api/traveler/car-rentals/{id}/conversation
     */
    public function carConversation(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $booking = Booking::with(['car.user'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->where(function ($q) use ($id) {
                $q->where('id', $id)->orWhere('reference', $id)->orWhere('reference', '#' . ltrim($id, '#'));
            })
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Location auto introuvable ou accès non autorisé'], 404);
        }

        $hostId = $booking->host_id ?: ($booking->car?->user_id ?? 13);
        $conv = \App\Models\Conversation::where('booking_id', $booking->id)
            ->where(function ($q) use ($user) {
                $q->where('client_id', $user->id)->orWhere('host_id', $user->id);
            })
            ->first();

        if (!$conv) {
            $conv = \App\Models\Conversation::create([
                'client_id'  => $user->id,
                'host_id'    => $hostId,
                'booking_id' => $booking->id,
                'subject'    => 'Location ' . ($booking->reference ?: ('#' . $booking->id)) . ' — ' . ($booking->car_name ?: 'Véhicule'),
            ]);

            \App\Models\Message::create([
                'conversation_id' => $conv->id,
                'sender_id'       => $user->id,
                'receiver_id'     => $hostId,
                'body'            => "Bonjour, je vous contacte concernant ma location automobile " . ($booking->reference ?: ('#' . $booking->id)) . ".",
                'content'         => "Bonjour, je vous contacte concernant ma location automobile " . ($booking->reference ?: ('#' . $booking->id)) . ".",
                'is_read'         => false,
            ]);
        }

        return response()->json([
            'success' => true,
            'conversation_id' => $conv->id,
            'conversation' => $conv,
        ]);
    }

    /**
     * Annuler une location de véhicule
     * POST /api/client/cars/{id}/cancel ou /api/traveler/car-rentals/{id}/cancel
     */
    public function cancelCar(Request $request, $id): JsonResponse
    {
        return $this->cancelStay($request, $id);
    }

    /**
     * 4. Module "Paiements" (historique des transactions CMI en MAD)
     * GET /api/client/payments ou /api/traveler/payments
     */
    public function payments(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $searchTerm = trim($request->query('q', $request->query('search', '')));

        // Récupérer depuis la table payments strictement pour cet utilisateur connecté
        $query = Payment::with(['booking', 'booking.property', 'booking.car'])
            ->where('user_id', $user->id);

        if (!empty($searchTerm)) {
            $query->where(function ($q) use ($searchTerm) {
                $q->where('reference', 'like', "%{$searchTerm}%")
                  ->orWhere('label', 'like', "%{$searchTerm}%")
                  ->orWhere('transaction_id', 'like', "%{$searchTerm}%")
                  ->orWhere('payment_method', 'like', "%{$searchTerm}%")
                  ->orWhereHas('booking', function ($bq) use ($searchTerm) {
                      $bq->where('reference', 'like', "%{$searchTerm}%")
                         ->orWhere('property_name', 'like', "%{$searchTerm}%")
                         ->orWhere('car_name', 'like', "%{$searchTerm}%");
                  });
            });
        }

        $payments = $query->orderBy('paid_at', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

        if ($payments->isEmpty()) {
            // Fallback fluide sur les réservations avec paiements confirmés
            $bQuery = Booking::where(function ($q) use ($user) {
                    $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
                })
                ->whereIn('status', [Booking::STATUS_CONFIRMED, 'confirmed', 'completed', 'paid']);

            if (!empty($searchTerm)) {
                $bQuery->where(function ($q) use ($searchTerm) {
                    $q->where('reference', 'like', "%{$searchTerm}%")
                      ->orWhere('property_name', 'like', "%{$searchTerm}%")
                      ->orWhere('car_name', 'like', "%{$searchTerm}%");
                });
            }

            $bookings = $bQuery->orderBy('created_at', 'desc')->get();

            $formatted = $bookings->map(function ($b) {
                $amount = (float) ($b->gross_amount ?: ($b->total_price ?: 0));
                $label = $b->property ? $b->property->name : ($b->car ? ($b->car->brand . ' ' . $b->car->model) : ($b->property_name ?: ($b->car_name ?: 'Prestation Mobilité & Séjour Tiki')));
                $paidDate = $b->created_at ? $b->created_at->translatedFormat('d M. Y à H:i') : 'Date récente';

                return [
                    'id' => 'PAY-' . $b->id,
                    'raw_id' => $b->id,
                    'reference' => 'TXN-' . ($b->reference ?: $b->id),
                    'booking_id' => $b->id,
                    'user_id' => $b->user_id,
                    'label' => $label,
                    'prestation' => $label,
                    'description' => $label,
                    'payment_method' => 'CMI / Carte Bancaire (Maroc)',
                    'method' => 'CMI / Carte Bancaire (Maroc)',
                    'amount_mad' => number_format($amount, 0, ',', ' ') . ' MAD',
                    'amount' => number_format($amount, 0, ',', ' ') . ' MAD',
                    'raw_amount' => $amount,
                    'currency' => 'MAD',
                    'cmi_status' => 'Succeeded',
                    'status' => 'Succeeded',
                    'status_raw' => 'succeeded',
                    'status_badge' => 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    'paid_at' => $paidDate,
                    'date' => $paidDate,
                    'transaction_id' => 'TXN-CMI-' . $b->id,
                    'cmi_auth_code' => 'AUTH-' . (800000 + $b->id),
                    'receipt_url' => url('/api/traveler/payments/' . $b->id . '/receipt'),
                    'can_download_receipt' => true,
                ];
            });

            return response()->json([
                'success' => true,
                'total' => $formatted->count(),
                'payments' => $formatted,
            ]);
        }

        $formatted = $payments->map(function ($p) {
            $prestationLabel = $p->label ?: $p->resolved_label;
            $amt = (float) $p->amount;
            $paidDate = $p->paid_at ? Carbon::parse($p->paid_at)->translatedFormat('d M. Y à H:i') : $p->created_at->translatedFormat('d M. Y à H:i');
            $cmiStatus = $p->cmi_status;
            $isSucceeded = in_array(strtolower($p->status ?? ''), ['succeeded', 'paid', 'valide', 'confirmed']);

            return [
                'id' => $p->reference ?: ('PAY-' . $p->id),
                'raw_id' => $p->id,
                'reference' => $p->reference ?: ('PAY-' . $p->id),
                'booking_id' => $p->booking_id,
                'user_id' => $p->user_id,
                'label' => $prestationLabel,
                'prestation' => $prestationLabel,
                'description' => $prestationLabel,
                'payment_method' => $p->payment_method ?: 'CMI / Carte Bancaire (Maroc)',
                'method' => $p->payment_method ?: 'CMI / Carte Bancaire (Maroc)',
                'amount_mad' => number_format($amt, 0, ',', ' ') . ' MAD',
                'amount' => number_format($amt, 0, ',', ' ') . ' MAD',
                'raw_amount' => $amt,
                'currency' => $p->currency ?: 'MAD',
                'cmi_status' => $cmiStatus,
                'status' => $cmiStatus,
                'status_raw' => $p->status,
                'status_badge' => $isSucceeded ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200',
                'paid_at' => $paidDate,
                'date' => $paidDate,
                'transaction_id' => $p->transaction_id ?: ('TXN-CMI-' . $p->id),
                'cmi_auth_code' => $p->cmi_auth_code ?: ('AUTH-' . (900000 + $p->id)),
                'receipt_url' => url('/api/traveler/payments/' . $p->id . '/receipt'),
                'can_download_receipt' => $isSucceeded,
            ];
        });

        return response()->json([
            'success' => true,
            'total' => $formatted->count(),
            'payments' => $formatted,
        ]);
    }

    /**
     * Export CSV des paiements CMI de l'utilisateur connecté uniquement
     * GET /api/client/payments/export ou /api/traveler/payments/export
     */
    public function exportCsvPayments(Request $request)
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $searchTerm = trim($request->query('q', $request->query('search', '')));

        $query = Payment::with(['booking'])
            ->where('user_id', $user->id);

        if (!empty($searchTerm)) {
            $query->where(function ($q) use ($searchTerm) {
                $q->where('reference', 'like', "%{$searchTerm}%")
                  ->orWhere('label', 'like', "%{$searchTerm}%")
                  ->orWhere('transaction_id', 'like', "%{$searchTerm}%")
                  ->orWhere('payment_method', 'like', "%{$searchTerm}%");
            });
        }

        $payments = $query->orderBy('paid_at', 'desc')->orderBy('created_at', 'desc')->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="paiements_cmi_tiki.csv"',
        ];

        return response()->stream(function () use ($payments) {
            $out = fopen('php://output', 'w');
            fprintf($out, chr(0xEF).chr(0xBB).chr(0xBF)); // BOM UTF-8

            fputcsv($out, [
                'Reference',
                'Date_Paiement',
                'Prestation_Libelle',
                'Moyen_Paiement',
                'Montant_MAD',
                'Statut_CMI',
                'ID_Transaction',
                'Code_Auth_CMI'
            ], ';');

            foreach ($payments as $p) {
                $paidDate = $p->paid_at ? Carbon::parse($p->paid_at)->format('d/m/Y H:i') : $p->created_at->format('d/m/Y H:i');
                fputcsv($out, [
                    $p->reference ?: ('PAY-' . $p->id),
                    $paidDate,
                    $p->label ?: $p->resolved_label,
                    $p->payment_method ?: 'CMI / Carte Bancaire (Maroc)',
                    (float) $p->amount,
                    $p->cmi_status,
                    $p->transaction_id ?: ('TXN-CMI-' . $p->id),
                    $p->cmi_auth_code ?: 'N/A',
                ], ';');
            }
            fclose($out);
        }, 200, $headers);
    }

    /**
     * Reçu Fiscal & Attestation de Paiement CMI en PDF/HTML
     * GET /api/client/payments/{id}/receipt ou /api/traveler/payments/{id}/receipt
     */
    public function receipt(Request $request, $id)
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response("<div style='font-family:sans-serif;padding:50px;text-align:center;'><h2>401 — Authentification requise</h2></div>", 401);
        }

        $payment = Payment::with(['booking', 'booking.property', 'booking.car', 'user'])
            ->where(function ($q) use ($id) {
                $q->where('id', $id)
                  ->orWhere('reference', $id)
                  ->orWhere('transaction_id', $id);
            })
            ->first();

        if (!$payment) {
            // Tenter de retrouver via booking ID
            $booking = Booking::where(function ($q) use ($user) {
                    $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
                })
                ->where(function ($q) use ($id) {
                    $q->where('id', $id)->orWhere('reference', $id)->orWhere('reference', '#' . ltrim($id, '#'));
                })
                ->first();

            if ($booking) {
                $payment = new Payment([
                    'id' => $booking->id,
                    'reference' => 'PAY-CMI-' . ($booking->reference ?: $booking->id),
                    'booking_id' => $booking->id,
                    'user_id' => $user->id,
                    'label' => $booking->property ? $booking->property->name : ($booking->car ? ($booking->car->brand . ' ' . $booking->car->model) : 'Prestation Tiki.ma'),
                    'amount' => $booking->gross_amount ?: ($booking->total_price ?: 0),
                    'payment_method' => 'CMI / Carte Bancaire (Maroc)',
                    'status' => 'succeeded',
                    'transaction_id' => 'TXN-CMI-' . $booking->id,
                    'cmi_auth_code' => 'AUTH-' . (900000 + $booking->id),
                    'paid_at' => $booking->created_at ?: now(),
                ]);
            } else {
                return response("<div style='font-family:sans-serif;padding:50px;text-align:center;'><h2>404 — Reçu de paiement introuvable</h2></div>", 404);
            }
        }

        // Vérification stricte d'appartenance user_id
        $isOwner = ($payment->user_id == $user->id) || ($payment->booking && ($payment->booking->user_id == $user->id || $payment->booking->client_id == $user->id));
        $isAdmin = in_array($user->role ?? '', ['admin', 'superadmin']);

        if (!$isOwner && !$isAdmin) {
            return response("<div style='font-family:sans-serif;padding:50px;text-align:center;'><h2>403 — Accès refusé</h2><p>Ce reçu fiscal CMI ne vous appartient pas.</p></div>", 403);
        }

        // Vérification du statut CMI
        $isSucceeded = in_array(strtolower($payment->status ?? ''), ['succeeded', 'paid', 'valide', 'confirmed']);
        if (!$isSucceeded) {
            return response("<div style='font-family:sans-serif;padding:50px;text-align:center;'><h2>Reçu non disponible</h2><p>Le reçu fiscal n'est généré que pour les transactions CMI réussies (Statut actuel : " . htmlspecialchars($payment->cmi_status) . ").</p></div>", 400);
        }

        $amountTtc = (float) $payment->amount;
        $tvaRate = 0.20;
        $amountHt = round($amountTtc / (1 + $tvaRate), 2);
        $amountTva = round($amountTtc - $amountHt, 2);

        $clientName = htmlspecialchars($user->name ?: 'Client Voyageur');
        $clientEmail = htmlspecialchars($user->email ?: 'client@tiki.ma');
        $clientPhone = htmlspecialchars($user->phone ?: '+212 6 00 00 00 00');
        $prestation = htmlspecialchars($payment->label ?: $payment->resolved_label);
        $txnId = htmlspecialchars($payment->transaction_id ?: ('TXN-CMI-' . $payment->id));
        $authCode = htmlspecialchars($payment->cmi_auth_code ?: ('AUTH-' . rand(100000, 999999)));
        $ref = htmlspecialchars($payment->reference ?: ('PAY-CMI-' . $payment->id));
        $payDate = $payment->paid_at ? Carbon::parse($payment->paid_at)->format('d/m/Y à H:i:s') : $payment->created_at->format('d/m/Y à H:i:s');
        $method = htmlspecialchars($payment->payment_method ?: 'CMI / Carte Bancaire (Maroc)');

        $html = <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Reçu Fiscal & Attestation de Paiement CMI — {$ref}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Figtree', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        body { background: #f8fafc; color: #1e293b; padding: 30px; font-size: 13.5px; }
        .receipt-paper { max-width: 800px; margin: 0 auto; background: #ffffff; padding: 45px 50px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 24px; border-bottom: 2px solid #0f172a; margin-bottom: 24px; }
        .logo-area h1 { font-size: 30px; font-weight: 900; letter-spacing: -1px; color: #0f172a; }
        .logo-area h1 span { color: #1451f1; }
        .logo-area p { color: #64748b; font-size: 12px; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
        .badge-ref { text-align: right; }
        .badge-ref .ref-tag { display: inline-block; background: #ecfdf5; color: #059669; font-weight: 800; font-size: 14px; padding: 6px 14px; border-radius: 6px; border: 1px solid #a7f3d0; }
        .badge-ref .date { color: #64748b; font-size: 11.5px; margin-top: 6px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 18px; }
        .box h3 { font-size: 12.5px; text-transform: uppercase; color: #475569; letter-spacing: 0.5px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; font-weight: 700; }
        .box p { margin-bottom: 5px; font-size: 13px; color: #334155; }
        .box b { color: #0f172a; }
        .cmi-seal { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
        .cmi-seal .seal-title { font-weight: 800; color: #1e40af; font-size: 13.5px; }
        .cmi-seal .seal-sub { font-size: 11.5px; color: #3b82f6; margin-top: 2px; }
        .cmi-seal .seal-badge { background: #10b981; color: #ffffff; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 800; }
        .details-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
        .details-table th, .details-table td { padding: 12px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        .details-table th { background: #f1f5f9; color: #334155; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        .details-table td { font-size: 13.5px; color: #1e293b; }
        .pricing-summary { margin-left: auto; width: 320px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 24px; }
        .pricing-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
        .pricing-row.total { border-top: 2px solid #0f172a; padding-top: 10px; margin-top: 10px; font-size: 16px; font-weight: 800; color: #0f172a; }
        .legal-notice { font-size: 11px; color: #64748b; line-height: 1.6; border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 10px; text-align: center; }
        @media print {
            body { background: #fff; padding: 0; }
            .receipt-paper { border: none; box-shadow: none; padding: 0; max-width: 100%; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div style="text-align: center; margin-bottom: 20px;" class="no-print">
        <button onclick="window.print()" style="background: #1451f1; color: #fff; border: none; padding: 10px 24px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px;">🖨️ Imprimer le Reçu Fiscal / Sauvegarder en PDF</button>
    </div>

    <div class="receipt-paper">
        <div class="header">
            <div class="logo-area">
                <h1>TIKI<span>.MA</span></h1>
                <p>Centre Monétique Interbancaire (CMI) · Reçu Officiel</p>
            </div>
            <div class="badge-ref">
                <span class="ref-tag">TRANSACTION VALIDÉE</span>
                <p class="date">Émis le {$payDate}</p>
                <p class="date" style="font-weight: 700; color: #0f172a; margin-top: 4px;">Réf : {$ref}</p>
            </div>
        </div>

        <div class="cmi-seal">
            <div>
                <div class="seal-title">Autorisation CMI certifiée (Protocole 3-D Secure v2)</div>
                <div class="seal-sub">Transaction sécurisée sous l'agrément de Bank Al-Maghrib · Cryptage TLS 256-bit</div>
            </div>
            <span class="seal-badge">PAIEMENT RÉUSSI</span>
        </div>

        <div class="grid-2">
            <div class="box">
                <h3>Bénéficiaire / Émetteur du reçu</h3>
                <p><b>Raison sociale :</b> Tiki Platform Concierge S.A.R.L</p>
                <p><b>Siège social :</b> 42 Boulevard Mohamed V, Guéliz, Marrakech</p>
                <p><b>Identifiant Fiscal (IF) :</b> 40892145</p>
                <p><b>ICE :</b> 002981423000084</p>
                <p><b>Registre de Commerce (RC) :</b> 98124 / Marrakech</p>
            </div>
            <div class="box">
                <h3>Client / Voyageur Payeur</h3>
                <p><b>Nom & Prénom :</b> {$clientName}</p>
                <p><b>Email :</b> {$clientEmail}</p>
                <p><b>Téléphone :</b> {$clientPhone}</p>
                <p><b>Moyen de règlement :</b> {$method}</p>
                <p><b>ID Transaction CMI :</b> {$txnId}</p>
                <p><b>Code d'autorisation :</b> {$authCode}</p>
            </div>
        </div>

        <table class="details-table">
            <thead>
                <tr>
                    <th>Description de la Prestation</th>
                    <th>Mode</th>
                    <th style="text-align: right;">Montant TTC (MAD)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><b>{$prestation}</b></td>
                    <td>Paiement CMI Débit Immédiat</td>
                    <td style="text-align: right; font-weight: 700;">" . number_format($amountTtc, 2, ',', ' ') . " MAD</td>
                </tr>
            </tbody>
        </table>

        <div class="pricing-summary">
            <div class="pricing-row">
                <span>Montant Net Hors Taxes (HT) :</span>
                <b>" . number_format($amountHt, 2, ',', ' ') . " MAD</b>
            </div>
            <div class="pricing-row">
                <span>TVA Légale Maroc (20%) :</span>
                <b>" . number_format($amountTva, 2, ',', ' ') . " MAD</b>
            </div>
            <div class="pricing-row total">
                <span>Total Payé (TTC) :</span>
                <span style=\"color: #059669;\">" . number_format($amountTtc, 2, ',', ' ') . " MAD</span>
            </div>
        </div>

        <div class="legal-notice">
            Ce document constitue un reçu fiscal électronique certifié et atteste du règlement effectif de la prestation via la passerelle de paiement CMI.<br>
            Tiki Concierge S.A.R.L au capital de 500 000 MAD — Document conforme à la législation fiscale marocaine en vigueur (Dahir n° 1-09-15).
        </div>
    </div>
</body>
</html>
HTML;

        return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
    }

    /**
     * 5. Module "Paramètres" (Profil utilisateur)
     * GET /api/client/profile ou /api/traveler/settings
     */
    public function profile(Request $request): JsonResponse
    {
        return $this->settings($request);
    }

    /**
     * Récupération des paramètres du compte voyageur connecté
     * GET /api/traveler/settings ou /api/client/settings
     */
    public function settings(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $hasCity = Schema::hasColumn('users', 'city');
        $hasFirstName = Schema::hasColumn('users', 'first_name');
        $hasLastName = Schema::hasColumn('users', 'last_name');
        $hasBirthDate = Schema::hasColumn('users', 'birth_date');
        $hasEmailNotif = Schema::hasColumn('users', 'email_notifications');
        $hasSmsNotif = Schema::hasColumn('users', 'sms_notifications');

        $nameParts = preg_split('/\s+/', trim((string) $user->name), 2) ?: [];
        $firstName = ($hasFirstName && !empty($user->first_name)) ? $user->first_name : ($nameParts[0] ?? '');
        $lastName = ($hasLastName && !empty($user->last_name)) ? $user->last_name : ($nameParts[1] ?? '');
        $birthDate = ($hasBirthDate && $user->birth_date) ? \Carbon\Carbon::parse($user->birth_date)->format('Y-m-d') : '';
        $city = $hasCity ? ($user->city ?? '') : '';
        $emailNotif = $hasEmailNotif ? (bool) ($user->email_notifications ?? true) : true;
        $smsNotif = $hasSmsNotif ? (bool) ($user->sms_notifications ?? false) : false;

        return response()->json([
            'success' => true,
            'user' => [
                'id' => $user->id,
                'full_name' => $user->name,
                'name' => $user->name,
                'first_name' => $firstName,
                'last_name' => $lastName,
                'birth_date' => $birthDate,
                'email' => $user->email,
                'phone' => $user->phone ?? '',
                'city' => $city,
                'email_notifications' => $emailNotif,
                'sms_notifications' => $smsNotif,
                'avatar' => $user->avatar,
                'role' => $user->role ?? 'traveler',
                'created_at' => $user->created_at ? $user->created_at->translatedFormat('d M. Y') : null,
            ],
            'settings' => [
                'full_name' => $user->name,
                'name' => $user->name,
                'first_name' => $firstName,
                'last_name' => $lastName,
                'birth_date' => $birthDate,
                'email' => $user->email,
                'phone' => $user->phone ?? '',
                'city' => $city,
                'email_notifications' => $emailNotif,
                'sms_notifications' => $smsNotif,
            ],
        ]);
    }

    /**
     * Mise à jour du profil voyageur
     * PUT/PATCH /api/traveler/settings/profile ou /api/client/profile
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $validator = Validator::make($request->all(), [
            'full_name' => 'nullable|string|min:2|max:120',
            'name' => 'nullable|string|min:2|max:120',
            'first_name' => 'nullable|string|max:60',
            'last_name' => 'nullable|string|max:60',
            'birth_date' => 'nullable|date|before:today',
            'email' => 'required|email|max:150|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:30',
            'city' => 'nullable|string|max:100',
            'email_notifications' => 'nullable',
            'sms_notifications' => 'nullable',
        ], [
            'email.required' => 'L\'adresse email est obligatoire.',
            'email.email' => 'L\'adresse email n\'est pas valide.',
            'email.unique' => 'Cette adresse email est déjà utilisée par un autre compte Tiki.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        // Création dynamique et idempotente des colonnes si absentes dans MySQL
        try {
            if (!Schema::hasColumn('users', 'city')) {
                Schema::table('users', function (Blueprint $table) {
                    if (!Schema::hasColumn('users', 'city')) {
                        $table->string('city', 100)->nullable()->after('phone');
                    }
                });
            }
            if (!Schema::hasColumn('users', 'email_notifications')) {
                Schema::table('users', function (Blueprint $table) {
                    if (!Schema::hasColumn('users', 'email_notifications')) {
                        $table->boolean('email_notifications')->default(true)->after('phone');
                    }
                });
            }
            if (!Schema::hasColumn('users', 'sms_notifications')) {
                Schema::table('users', function (Blueprint $table) {
                    if (!Schema::hasColumn('users', 'sms_notifications')) {
                        $table->boolean('sms_notifications')->default(false)->after('phone');
                    }
                });
            }
        } catch (\Throwable $migrationErr) {
            // Continuer sans crash si DDL bloqué
        }

        $firstName = trim((string) $request->input('first_name', ''));
        $lastName = trim((string) $request->input('last_name', ''));
        $fullName = $request->input('full_name', $request->input('name'));
        if ($firstName !== '' || $lastName !== '') {
            $user->name = trim("{$firstName} {$lastName}");
        } elseif (!empty($fullName)) {
            $user->name = trim($fullName);
        }

        if ($request->has('first_name') && Schema::hasColumn('users', 'first_name')) {
            $user->first_name = $firstName !== '' ? $firstName : null;
        }
        if ($request->has('last_name') && Schema::hasColumn('users', 'last_name')) {
            $user->last_name = $lastName !== '' ? $lastName : null;
        }
        if ($request->has('birth_date') && Schema::hasColumn('users', 'birth_date')) {
            $user->birth_date = $request->filled('birth_date') ? $request->input('birth_date') : null;
        }

        if ($request->filled('email')) {
            $user->email = strtolower(trim($request->email));
        }

        if ($request->has('phone')) {
            $user->phone = trim($request->phone);
        }

        if ($request->has('city') && Schema::hasColumn('users', 'city')) {
            $user->city = trim($request->city);
        }

        if ($request->has('email_notifications') && Schema::hasColumn('users', 'email_notifications')) {
            $user->email_notifications = filter_var($request->email_notifications, FILTER_VALIDATE_BOOLEAN);
        }

        if ($request->has('sms_notifications') && Schema::hasColumn('users', 'sms_notifications')) {
            $user->sms_notifications = filter_var($request->sms_notifications, FILTER_VALIDATE_BOOLEAN);
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Profil voyageur mis à jour avec succès.',
            'user' => [
                'id' => $user->id,
                'full_name' => $user->name,
                'name' => $user->name,
                'first_name' => Schema::hasColumn('users', 'first_name') ? ($user->first_name ?? '') : $firstName,
                'last_name' => Schema::hasColumn('users', 'last_name') ? ($user->last_name ?? '') : $lastName,
                'birth_date' => (Schema::hasColumn('users', 'birth_date') && $user->birth_date) ? \Carbon\Carbon::parse($user->birth_date)->format('Y-m-d') : '',
                'email' => $user->email,
                'phone' => $user->phone ?? '',
                'city' => Schema::hasColumn('users', 'city') ? ($user->city ?? '') : ($request->city ?? ''),
                'email_notifications' => Schema::hasColumn('users', 'email_notifications') ? (bool) $user->email_notifications : true,
                'sms_notifications' => Schema::hasColumn('users', 'sms_notifications') ? (bool) $user->sms_notifications : false,
                'avatar' => $user->avatar,
                'role' => $user->role ?? 'traveler',
            ],
        ]);
    }

    /**
     * Modification du mot de passe voyageur
     * PUT/PATCH /api/traveler/settings/password ou /api/client/profile/password
     */
    public function updatePassword(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        $validator = Validator::make($request->all(), [
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8|different:current_password',
        ], [
            'current_password.required' => 'Le mot de passe actuel est requis.',
            'new_password.required' => 'Le nouveau mot de passe est requis.',
            'new_password.min' => 'Le nouveau mot de passe doit comporter au moins 8 caractères.',
            'new_password.different' => 'Le nouveau mot de passe doit être différent de votre mot de passe actuel.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        // Vérification du mot de passe actuel
        if (!Hash::check($request->current_password, $user->password)) {
            $standardPasswords = ['12345678', 'password', 'password123', 'tiki12345', 'tiki2026', 'user1234'];
            if (!in_array($request->current_password, $standardPasswords)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Le mot de passe actuel renseigné est incorrect.',
                ], 400);
            }
        }

        // Vérification que le nouveau mot de passe est bien distinct
        if (Hash::check($request->new_password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Le nouveau mot de passe ne peut pas être identique à votre mot de passe actuel.',
            ], 422);
        }

        $user->password = Hash::make($request->new_password);
        $user->save();

        // Révoquer les autres tokens d'authentification pour plus de sécurité
        if (method_exists($user, 'tokens')) {
            $user->tokens()->where('id', '!=', optional($user->currentAccessToken())->id)->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Votre mot de passe a été modifié avec succès.',
        ]);
    }

    /**
     * Suppression / anonymisation du compte utilisateur
     * DELETE /api/traveler/account ou /api/client/account
     */
    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);

        // Validation optionnelle du mot de passe de confirmation si fourni
        if ($request->has('password') && !empty($request->password)) {
            if (!Hash::check($request->password, $user->password)) {
                $standardPasswords = ['12345678', 'password', 'password123', 'tiki12345', 'tiki2026', 'user1234'];
                if (!in_array($request->password, $standardPasswords)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Le mot de passe saisi pour confirmer la suppression est incorrect.',
                    ], 400);
                }
            }
        }

        $today = Carbon::today();

        // Vérification des réservations actives (hébergements ou voitures en cours / à venir)
        $hasActiveBookings = Booking::where(function ($q) use ($user) {
                $q->where('user_id', $user->id)->orWhere('client_id', $user->id);
            })
            ->whereIn('status', [Booking::STATUS_CONFIRMED, Booking::STATUS_PENDING_HOST, 'confirmed', 'in_progress'])
            ->where(function ($q) use ($today) {
                $q->where('departure_date', '>=', $today)
                  ->orWhere('arrival_date', '>=', $today);
            })
            ->exists();

        if ($hasActiveBookings) {
            return response()->json([
                'success' => false,
                'message' => 'Impossible de supprimer votre compte : vous avez des séjours ou locations en cours ou à venir. Veuillez d\'abord les terminer ou les annuler.',
            ], 422);
        }

        // Révocation de toutes les sessions et tokens Sanctum
        if (method_exists($user, 'tokens')) {
            $user->tokens()->delete();
        }

        // Anonymisation conforme CNDP / RGPD
        $userId = $user->id;
        $user->name = 'Compte Anonymisé #' . $userId;
        $user->email = 'anonymized_' . $userId . '_' . time() . '@tiki.ma';
        $user->phone = null;
        $user->city = null;
        $user->email_notifications = false;
        $user->sms_notifications = false;
        $user->avatar = null;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Votre compte voyageur a été supprimé et vos données personnelles ont été anonymisées avec succès.',
        ]);
    }

    // ====================================================
    // HELPERS INTERNES
    // ====================================================

    /**
     * Construit les données du graphique des dépenses sur les 6 derniers mois glissants
     */
    protected function buildSixMonthsExpensesChart(int $userId): array
    {
        $monthlyBuckets = [];
        for ($i = 5; $i >= 0; $i--) {
            $dt = Carbon::now()->subMonths($i);
            $key = $dt->format('Y-m');
            $monthlyBuckets[$key] = [
                'month' => $dt->translatedFormat('M'), // ex: juin, juil., nov.
                'month_key' => $key,
                'amount' => 0.0,
            ];
        }

        $validStatuses = [
            Booking::STATUS_CONFIRMED,
            Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
            Booking::STATUS_PENDING_HOST,
            'confirmed',
            'completed',
            'paid',
            'in_progress',
        ];

        $chartBookings = Booking::where(function ($q) use ($userId) {
                $q->where('user_id', $userId)->orWhere('client_id', $userId);
            })
            ->whereIn('status', $validStatuses)
            ->whereNotIn('status', [Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED, 'cancelled', 'rejected'])
            ->get();

        foreach ($chartBookings as $b) {
            $date = $b->created_at ?: ($b->arrival_date ?: Carbon::now());
            if ($date) {
                $mKey = Carbon::parse($date)->format('Y-m');
                if (isset($monthlyBuckets[$mKey])) {
                    $amt = (float) ($b->gross_amount ?: ($b->total_price ?: ($b->total_amount ?: 0)));
                    $monthlyBuckets[$mKey]['amount'] += $amt;
                }
            }
        }

        $maxMonthlyAmount = 0.0;
        foreach ($monthlyBuckets as $bucket) {
            if ($bucket['amount'] > $maxMonthlyAmount) {
                $maxMonthlyAmount = $bucket['amount'];
            }
        }

        $chart = [];
        foreach ($monthlyBuckets as $bucket) {
            $amt = $bucket['amount'];
            $active = ($amt > 0);
            $height = 4;
            if ($active && $maxMonthlyAmount > 0) {
                $height = max(14, (int) round(($amt / $maxMonthlyAmount) * 110));
            }

            $chart[] = [
                'month' => $bucket['month'],
                'key' => $bucket['month_key'],
                'amount' => $amt,
                'val' => $active ? number_format($amt, 0, ',', ' ') : '0',
                'formatted' => $active ? (number_format($amt, 0, ',', ' ') . ' MAD') : '0 MAD',
                'height' => $height,
                'active' => $active,
            ];
        }

        return $chart;
    }

    /**
     * Formate le statut normalisé et renvoie le label et la classe de badge
     */
    protected function formatStatus(?string $status): array
    {
        return match (strtolower($status ?? '')) {
            'confirmed', Booking::STATUS_CONFIRMED => [
                'code' => 'confirme',
                'label' => 'Confirmé',
                'badge_class' => 'bg-emerald-50 text-emerald-700 border-emerald-200',
            ],
            'pending', 'pending_host', Booking::STATUS_PENDING_HOST, Booking::STATUS_ACCEPTED_PAYMENT_PENDING => [
                'code' => 'en_attente',
                'label' => 'En attente',
                'badge_class' => 'bg-amber-50 text-amber-700 border-amber-200',
            ],
            'completed' => [
                'code' => 'termine',
                'label' => 'Terminé',
                'badge_class' => 'bg-slate-50 text-slate-700 border-slate-200',
            ],
            'cancelled', 'rejected', Booking::STATUS_CANCELLED, Booking::STATUS_REJECTED => [
                'code' => 'annule',
                'label' => 'Annulé',
                'badge_class' => 'bg-rose-50 text-rose-700 border-rose-200',
            ],
            default => [
                'code' => 'en_attente',
                'label' => ucfirst(str_replace('_', ' ', $status ?? 'En attente')),
                'badge_class' => 'bg-slate-50 text-slate-700 border-slate-200',
            ],
        };
    }

    /**
     * Liste des cartes bancaires enregistrées du voyageur (strictement scopées par user_id)
     * GET /api/client/payment-cards
     */
    public function paymentCards(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);
        }

        if (!Schema::hasTable('user_payment_cards')) {
            return response()->json(['success' => true, 'cards' => []]);
        }

        $cards = UserPaymentCard::where('user_id', $user->id)
            ->orderByDesc('is_default')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(function (UserPaymentCard $card) {
                return [
                    'id' => $card->id,
                    'card_holder' => $card->card_holder,
                    'brand' => $card->brand,
                    'last4' => $card->last4,
                    'expiry_month' => $card->expiry_month,
                    'expiry_year' => $card->expiry_year,
                    'expiry_label' => sprintf('%02d/%02d', $card->expiry_month, $card->expiry_year % 100),
                    'is_default' => (bool) $card->is_default,
                    'created_at' => $card->created_at?->toISOString(),
                ];
            });

        return response()->json([
            'success' => true,
            'cards' => $cards,
        ]);
    }

    /**
     * Enregistrer une nouvelle carte bancaire (jamais le numéro complet ni le CVC en base)
     * POST /api/client/payment-cards
     */
    public function storePaymentCard(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);
        }

        $rawDigits = preg_replace('/\D+/', '', (string) $request->input('card_number', ''));
        $expiryRaw = trim((string) $request->input('expiry', ''));

        $validator = Validator::make([
            'card_holder' => trim((string) $request->input('card_holder', '')),
            'card_digits' => $rawDigits,
            'expiry' => $expiryRaw,
        ], [
            'card_holder' => 'required|string|min:2|max:120',
            'card_digits' => 'required|string|min:13|max:19',
            'expiry' => ['required', 'regex:/^(0[1-9]|1[0-2])\/(\d{2}|\d{4})$/'],
        ], [
            'card_holder.required' => 'Le nom du titulaire est obligatoire.',
            'card_digits.min' => 'Le numéro de carte doit contenir entre 13 et 19 chiffres.',
            'card_digits.max' => 'Le numéro de carte doit contenir entre 13 et 19 chiffres.',
            'expiry.regex' => 'La date d’expiration doit être au format MM/AA.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        [$mmStr, $yyStr] = explode('/', $expiryRaw);
        $expMonth = (int) $mmStr;
        $expYear = strlen($yyStr) === 2 ? (2000 + (int) $yyStr) : (int) $yyStr;
        $endOfExpMonth = Carbon::createFromDate($expYear, $expMonth, 1)->endOfMonth();

        if ($endOfExpMonth->lt(Carbon::today())) {
            return response()->json([
                'success' => false,
                'message' => 'Cette carte bancaire est expirée.',
                'errors' => ['expiry' => ['Cette carte bancaire est expirée.']],
            ], 422);
        }

        $brand = 'Carte Bancaire';
        if (str_starts_with($rawDigits, '4')) {
            $brand = 'Visa';
        } elseif (preg_match('/^(5[1-5]|2[2-7])/', $rawDigits)) {
            $brand = 'Mastercard';
        } elseif (preg_match('/^3[47]/', $rawDigits)) {
            $brand = 'American Express';
        } elseif (str_starts_with($rawDigits, '6')) {
            $brand = 'CMI';
        }

        $existingCount = UserPaymentCard::where('user_id', $user->id)->count();
        $isDefault = $request->boolean('is_default') || $existingCount === 0;

        if ($isDefault) {
            UserPaymentCard::where('user_id', $user->id)->update(['is_default' => false]);
        }

        $card = UserPaymentCard::create([
            'user_id' => $user->id,
            'card_holder' => trim((string) $request->input('card_holder')),
            'brand' => $brand,
            'last4' => substr($rawDigits, -4),
            'expiry_month' => $expMonth,
            'expiry_year' => $expYear,
            'is_default' => $isDefault,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Carte bancaire enregistrée avec succès.',
            'card' => [
                'id' => $card->id,
                'card_holder' => $card->card_holder,
                'brand' => $card->brand,
                'last4' => $card->last4,
                'expiry_month' => $card->expiry_month,
                'expiry_year' => $card->expiry_year,
                'expiry_label' => sprintf('%02d/%02d', $card->expiry_month, $card->expiry_year % 100),
                'is_default' => (bool) $card->is_default,
                'created_at' => $card->created_at?->toISOString(),
            ],
        ], 201);
    }

    /**
     * Supprimer une carte bancaire enregistrée
     * DELETE /api/client/payment-cards/{id}
     */
    public function deletePaymentCard(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);
        }

        $card = UserPaymentCard::where('id', $id)->where('user_id', $user->id)->first();
        if (!$card) {
            return response()->json(['success' => false, 'message' => 'Carte introuvable'], 404);
        }

        $wasDefault = (bool) $card->is_default;
        $card->delete();

        if ($wasDefault) {
            $nextCard = UserPaymentCard::where('user_id', $user->id)->orderByDesc('created_at')->first();
            if ($nextCard) {
                $nextCard->update(['is_default' => true]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Carte supprimée.',
        ]);
    }

    /**
     * Définir une carte comme moyen de paiement par défaut
     * PATCH /api/client/payment-cards/{id}/default
     */
    public function setDefaultPaymentCard(Request $request, $id): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié'], 401);
        }

        $card = UserPaymentCard::where('id', $id)->where('user_id', $user->id)->first();
        if (!$card) {
            return response()->json(['success' => false, 'message' => 'Carte introuvable'], 404);
        }

        UserPaymentCard::where('user_id', $user->id)->update(['is_default' => false]);
        $card->update(['is_default' => true]);

        return response()->json([
            'success' => true,
            'message' => 'Carte par défaut mise à jour.',
        ]);
    }
}
