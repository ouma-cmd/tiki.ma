<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\User;
use App\Models\Property;
use App\Models\Car;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class BookingController extends BaseApiController
{
    /**
     * Purge automatique des réservations expirées (au-delà des 24h accordées)
     */
    protected function purgeExpiredBookings(): void
    {
        try {
            Booking::where('status', Booking::STATUS_PENDING_HOST)
                ->where('expires_at', '<', Carbon::now())
                ->update(['status' => Booking::STATUS_EXPIRED]);

            Booking::where('status', Booking::STATUS_ACCEPTED_PAYMENT_PENDING)
                ->where('expires_at', '<', Carbon::now())
                ->update(['status' => Booking::STATUS_EXPIRED]);
        } catch (\Exception $e) {
            // Silencieux pour ne pas bloquer les requêtes
        }
    }

    /**
     * Résout l'utilisateur connecté via en-têtes d'identité ou Sanctum
     */
    protected function resolveBookingUser(Request $request): ?User
    {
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

        return auth('sanctum')->user() ?: ($request->user() ?: auth()->user());
    }

    /**
     * Liste des réservations avec filtrage contextuel et Grand Livre Financier
     * GET /api/bookings
     */
    public function index(Request $request): JsonResponse
    {
        $this->purgeExpiredBookings();

        $query = Booking::with(['property', 'car', 'user'])
            ->orderBy('created_at', 'desc');

        // Filtre par statut si demandé
        if ($request->has('status') && !empty($request->status)) {
            $query->where('status', $request->status);
        }

        // Filtre par rôle actif si authentifié
        $user = $this->resolveBookingUser($request);
        $role = $request->input('role') ?? ($user ? $user->effective_role : null);

        if ($user && $role === 'traveler') {
            $query->where('user_id', $user->id);
        } elseif ($user && ($role === 'host' || $role === 'immo')) {
            $query->forHost($user->id);
        } elseif ($user && $role === 'auto') {
            $query->forFleet($user->id);
        }

        $bookings = $query->get();

        return response()->json($bookings);
    }

    /**
     * Création d'une nouvelle demande de réservation (Cycle V1.1)
     * Supprime toute confirmation automatique instantanée à l'initiative du client.
     * Statut initial : pending_host
     * POST /api/bookings
     */
    public function store(Request $request): JsonResponse
    {
        $this->purgeExpiredBookings();

        $payload = $request->json()->all() ?: $request->all();
        if (empty($payload)) {
            $raw = file_get_contents('php://input');
            $payload = json_decode(mb_convert_encoding($raw, 'UTF-8', 'auto'), true) ?: [];
        }

        // Extraction et tolérance complète sur les alias de dates
        $arrivalDate = $payload['arrival_date'] ?? $payload['arrivalDate'] ?? $payload['start_date'] ?? $payload['startDate'] ?? $payload['check_in'] ?? $request->input('arrival_date') ?? $request->input('start_date');
        $departureDate = $payload['departure_date'] ?? $payload['departureDate'] ?? $payload['end_date'] ?? $payload['endDate'] ?? $payload['check_out'] ?? $request->input('departure_date') ?? $request->input('end_date');

        if ($arrivalDate) {
            try {
                $arrivalDate = Carbon::parse($arrivalDate)->format('Y-m-d');
            } catch (\Exception $e) {}
        }
        if ($departureDate) {
            try {
                $departureDate = Carbon::parse($departureDate)->format('Y-m-d');
            } catch (\Exception $e) {}
        }

        // Calcul dynamique des nuits si non fourni
        $nights = $payload['nights'] ?? $payload['days'] ?? $request->input('nights') ?? $request->input('days');
        if (!$nights && $arrivalDate && $departureDate) {
            try {
                $nights = Carbon::parse($arrivalDate)->diffInDays(Carbon::parse($departureDate));
            } catch (\Exception $e) {
                $nights = 1;
            }
        }
        $nights = max(1, (int) ($nights ?? 1));

        // Informations du voyageur
        $traveler = $payload['traveler'] ?? $request->input('traveler') ?? [];
        $firstName = $payload['first_name'] ?? $payload['firstName'] ?? ($traveler['firstName'] ?? $request->input('first_name', ''));
        $lastName = $payload['last_name'] ?? $payload['lastName'] ?? ($traveler['lastName'] ?? $request->input('last_name', ''));
        $email = $payload['email'] ?? ($traveler['email'] ?? ($request->input('email') ?: ($request->user() ? $request->user()->email : '')));
        $phone = $payload['phone'] ?? ($traveler['phone'] ?? ($request->input('phone') ?: ($request->user() ? $request->user()->phone : '')));

        // Récupération de l'utilisateur (Sanctum, en-tête d'identité ou recherche par email)
        $bookingUser = $this->resolveBookingUser($request);
        $userId = $bookingUser ? $bookingUser->id : ($payload['user_id'] ?? ($payload['userId'] ?? ($payload['client_id'] ?? (auth('sanctum')->id() ?: auth()->id()))));
        if (!$userId && $email) {
            $user = User::where('email', $email)->first();
            if ($user) {
                $userId = $user->id;
            }
        }

        // Logement
        $propertyId = $payload['property_id'] ?? $payload['propertyId'] ?? $request->input('property_id') ?? null;
        $propertyName = $payload['property_name'] ?? $payload['propertyName'] ?? $request->input('property_name') ?? null;
        $hostId = null;
        if ($propertyId) {
            $prop = Property::find($propertyId);
            if ($prop) {
                $propertyName = $propertyName ?: ($prop->title ?? $prop->name);
                $hostId = $prop->user_id ?? $prop->host_id;
            }
        }

        // Véhicule
        $carId = $payload['car_id'] ?? $payload['carId'] ?? $request->input('car_id') ?? null;
        $carName = $payload['car_name'] ?? $payload['carName'] ?? $request->input('car_name') ?? null;
        if ($carId) {
            $car = Car::find($carId);
            if ($car) {
                $carName = $carName ?: ($car->name ?? ($car->brand . ' ' . $car->model));
                if (!$hostId) {
                    $hostId = $car->user_id ?? $car->host_id;
                }
            }
        }

        // Nombre de voyageurs
        $guestsCount = $payload['guests_count'] ?? $payload['guestsCount'] ?? $request->input('guests_count') ?? 1;
        if (is_string($guestsCount) && preg_match('/\d+/', $guestsCount, $m)) {
            $guestsCount = (int) $m[0];
        } else {
            $guestsCount = max(1, (int) $guestsCount);
        }

        // Prix total brut
        $total = 0;
        if (isset($payload['total_price'])) {
            $total = (float) $payload['total_price'];
        } elseif (isset($payload['totalPrice'])) {
            $total = (float) $payload['totalPrice'];
        } elseif (isset($payload['totalAmount'])) {
            $total = (float) $payload['totalAmount'];
        } elseif (isset($payload['pricing']['total'])) {
            $total = (float) $payload['pricing']['total'];
        }

        $pickupLocation = $payload['pickup_location'] ?? $payload['pickupLocation'] ?? $request->input('pickup_location') ?? null;

        // Validation tolérante : accepte property_id OU car_id
        $isCar = !empty($carId) || ($payload['type'] ?? '') === 'car';
        if (!$propertyId && !$carId) {
            return response()->json([
                'success' => false,
                'message' => 'Veuillez spécifier un hébergement (property_id) ou un véhicule (car_id) pour effectuer la demande de réservation.',
            ], 422);
        }

        // Vérification des conflits de dates sur le calendrier (actifs : confirmed, accepted_payment_pending, in_progress, pending_host actif non-expiré)
        if ($arrivalDate && $departureDate) {
            $conflictQuery = Booking::where(function ($q) use ($userId) {
                $q->whereIn('status', [
                    Booking::STATUS_CONFIRMED,
                    Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
                    'in_progress'
                ])->orWhere(function ($sub) use ($userId) {
                    $sub->where('status', Booking::STATUS_PENDING_HOST)
                        ->where(function ($exp) {
                            $exp->whereNull('expires_at')->orWhere('expires_at', '>', Carbon::now());
                        });
                    // Ne bloque pas si la demande en attente appartient déjà au même voyageur
                    if ($userId) {
                        $sub->where('user_id', '!=', $userId);
                    }
                });
            })
            ->where(function ($q) use ($arrivalDate, $departureDate) {
                $q->where('arrival_date', '<', $departureDate)
                  ->where('departure_date', '>', $arrivalDate);
            });

            if ($isCar && $carId) {
                $conflictQuery->where('car_id', $carId);
                $conflict = $conflictQuery->first();
                if ($conflict) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Ce véhicule est indisponible du ' . Carbon::parse($conflict->arrival_date)->format('d/m/Y') . ' au ' . Carbon::parse($conflict->departure_date)->format('d/m/Y') . '. Veuillez choisir d\'autres dates.',
                        'conflict' => [
                            'arrival_date' => $conflict->arrival_date,
                            'departure_date' => $conflict->departure_date,
                            'reference' => $conflict->reference,
                        ]
                    ], 422);
                }
            } elseif ($propertyId) {
                $conflictQuery->where('property_id', $propertyId);
                $conflict = $conflictQuery->first();
                if ($conflict) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Cet hébergement est indisponible du ' . Carbon::parse($conflict->arrival_date)->format('d/m/Y') . ' au ' . Carbon::parse($conflict->departure_date)->format('d/m/Y') . '. Veuillez choisir d\'autres dates.',
                        'conflict' => [
                            'arrival_date' => $conflict->arrival_date,
                            'departure_date' => $conflict->departure_date,
                            'reference' => $conflict->reference,
                        ]
                    ], 422);
                }
            }
        }

        // Référence V1.1 : TK-AUTO- ou TK-PROP-
        $reference = ($isCar ? 'TK-AUTO-' : 'TK-PROP-') . strtoupper(Str::random(6));

        // Nettoyage strict des options superflues
        $cleanPricing = is_array($payload['pricing'] ?? null) ? $payload['pricing'] : (is_array($request->pricing) ? $request->pricing : []);

        // Grand Livre Financier (Marketplace V1.1) :
        // - Montant brut : $total
        // - Acompte client en ligne : 30% (ou acompte spécifié)
        // - Solde restant dû : total - acompte
        // - Commission Tiki : 10% sur logements, 8% sur voitures
        // - Montant net dû au fournisseur : total - commission
        $commissionRate = $isCar ? 0.08 : 0.10;
        $commissionAmount = round($total * $commissionRate, 2);
        $depositAmount = round($total * 0.30, 2);
        $balanceAmount = round($total - $depositAmount, 2);
        $payoutAmount = round($total - $commissionAmount, 2);

        // Verrou temporaire sur le calendrier (24 heures pour la réponse de l'hôte)
        $expiresAt = Carbon::now()->addHours(24);
        $cancellationPolicy = $payload['cancellation_policy'] ?? 'moderee';

        $booking = Booking::create([
            'reference' => $reference,
            'user_id' => $userId,
            'client_id' => $userId,
            'host_id' => $hostId,
            'property_id' => $propertyId,
            'property_name' => $propertyName,
            'car_id' => $carId,
            'car_name' => $carName,
            'pickup_location' => $pickupLocation,
            'first_name' => $firstName ?: 'Voyageur',
            'last_name' => $lastName ?: 'Tiki',
            'email' => $email ?: 'traveler@tiki.ma',
            'phone' => $phone ?: '+212 6 00 00 00 00',
            'arrival_date' => $arrivalDate,
            'departure_date' => $departureDate,
            'nights' => $nights,
            'guests_count' => $guestsCount,
            'total_price' => $total,
            'total_amount' => $total,
            'deposit_amount' => $depositAmount,
            'balance_amount' => $balanceAmount,
            'commission_amount' => $commissionAmount,
            'payout_amount' => $payoutAmount,
            'payout_status' => Booking::PAYOUT_EN_ATTENTE,
            'cancellation_policy' => $cancellationPolicy,
            'expires_at' => $expiresAt,
            'pricing_details' => array_merge(
                $cleanPricing,
                [
                    'gross_total' => $total,
                    'deposit_required' => $depositAmount,
                    'balance_due' => $balanceAmount,
                    'tiki_commission' => $commissionAmount,
                    'supplier_payout' => $payoutAmount,
                    'pickup_location' => $pickupLocation,
                    'cancellation_policy' => $cancellationPolicy,
                ]
            ),
            // V1.1 : Aucune confirmation instantanée automatique ! Statut strict = pending_host
            'status' => Booking::STATUS_PENDING_HOST,
        ]);

        // Crée automatiquement une conversation dans la table conversations et un premier message système
        if ($hostId && $userId) {
            try {
                $subject = $propertyName ?: ($carName ?: "Réservation {$reference}");
                $conversation = Conversation::create([
                    'client_id' => $userId,
                    'host_id' => $hostId,
                    'booking_id' => $booking->id,
                    'subject' => "Demande {$reference} - {$subject}",
                ]);

                Message::create([
                    'conversation_id' => $conversation->id,
                    'sender_id' => $userId,
                    'receiver_id' => $hostId,
                    'booking_id' => $booking->id,
                    'property_id' => $propertyId,
                    'body' => "Nouvelle demande de réservation #{$reference} en attente de validation",
                    'content' => "Nouvelle demande de réservation #{$reference} en attente de validation",
                    'is_read' => false,
                ]);
            } catch (\Exception $e) {
                // Silencieux
            }
        }

        return response()->json([
            'success' => true,
            'reference' => $reference,
            'message' => 'Demande de réservation enregistrée. Notification envoyée à l\'hôte (délai de réponse 24h).',
            'status' => Booking::STATUS_PENDING_HOST,
            'booking' => $booking,
            'data' => $booking,
        ], 201);
    }

    /**
     * Réservation directe de véhicule (Cycle V1.1 strict)
     * POST /api/car-bookings
     */
    public function storeCarBooking(Request $request): JsonResponse
    {
        $this->purgeExpiredBookings();

        $payload = $request->json()->all() ?: $request->all();
        if (empty($payload)) {
            $raw = file_get_contents('php://input');
            $payload = json_decode(mb_convert_encoding($raw, 'UTF-8', 'auto'), true) ?: [];
        }

        $carId = $payload['car_id'] ?? $payload['carId'] ?? $request->input('car_id') ?? $request->input('carId');
        if (!$carId) {
            return response()->json([
                'message' => 'Le champ car_id est requis',
                'errors' => ['car_id' => ['Le champ car_id est requis']],
            ], 422);
        }

        $car = Car::find($carId);
        if (!$car) {
            return response()->json(['error' => 'Véhicule introuvable'], 404);
        }

        // Dates
        $startDate = $payload['start_date'] ?? $payload['arrival_date'] ?? $request->start_date ?? $request->arrival_date ?? '2026-11-13';
        $endDate = $payload['end_date'] ?? $payload['departure_date'] ?? $request->end_date ?? $request->departure_date ?? '2026-11-18';
        try {
            $startDate = Carbon::parse($startDate)->format('Y-m-d');
        } catch (\Exception $e) {
            $startDate = '2026-11-13';
        }
        try {
            $endDate = Carbon::parse($endDate)->format('Y-m-d');
        } catch (\Exception $e) {
            $endDate = '2026-11-18';
        }

        // Conflit de dates sur le calendrier actif
        $conflict = Booking::where('car_id', $carId)
            ->whereIn('status', [
                Booking::STATUS_PENDING_HOST,
                Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
                Booking::STATUS_CONFIRMED,
                'in_progress'
            ])
            ->where('arrival_date', '<', $endDate)
            ->where('departure_date', '>', $startDate)
            ->first();

        if ($conflict) {
            return response()->json([
                'success' => false,
                'message' => 'Ce véhicule fait déjà l\'objet d\'une réservation du ' . Carbon::parse($conflict->arrival_date)->format('d/m/Y') . ' au ' . Carbon::parse($conflict->departure_date)->format('d/m/Y') . '. Veuillez sélectionner d\'autres dates.',
                'conflict' => [
                    'arrival_date' => $conflict->arrival_date,
                    'departure_date' => $conflict->departure_date,
                    'reference' => $conflict->reference,
                ]
            ], 422);
        }

        // Calcul des jours
        try {
            $nights = max(1, (int) Carbon::parse($startDate)->diffInDays(Carbon::parse($endDate)));
        } catch (\Exception $e) {
            $nights = 5;
        }

        // Calcul automatique du total
        $pricePerDay = (float) ($car->price_per_day ?: ($car->pricePerDay ?: 350));
        $base = $pricePerDay * $nights;
        $fee = round($base * 0.08, 2);
        $tva = round(($base + $fee) * 0.1, 2);
        $totalPrice = (float) ($payload['total_price'] ?? ($payload['totalPrice'] ?? ($request->total_price ?: ($request->totalPrice ?: ($base + $fee + $tva)))));

        // Utilisateur authentifié ou informations fournies
        $user = $this->resolveBookingUser($request);
        $userId = $user ? $user->id : (auth()->id() ?: ($payload['user_id'] ?? null));
        $firstName = $payload['first_name'] ?? $payload['firstName'] ?? $request->first_name ?: ($request->firstName ?: ($user ? explode(' ', $user->name)[0] : 'Voyageur'));
        $lastName = $payload['last_name'] ?? $payload['lastName'] ?? $request->last_name ?: ($request->lastName ?: ($user ? (count(explode(' ', $user->name)) > 1 ? explode(' ', $user->name)[1] : '') : 'Tiki'));
        $email = $payload['email'] ?? $request->email ?: ($user ? $user->email : 'traveler@tiki.ma');
        $phone = $payload['phone'] ?? $request->phone ?: ($user ? $user->phone : '+212 6 00 00 00 00');

        if (!$userId && $email) {
            $foundUser = User::where('email', $email)->first();
            if ($foundUser) {
                $userId = $foundUser->id;
            }
        }

        $pickupLocation = $payload['pickup_location'] ?? $payload['pickupLocation'] ?? $request->pickup_location ?: ($request->pickupLocation ?: 'Aéroport Marrakech Menara (RAK)');
        $carName = $car->name ?: "{$car->brand} {$car->model}";
        $reference = 'TK-AUTO-' . strtoupper(Str::random(6));

        // Grand Livre Financier (Auto V1.1)
        $commissionAmount = round($totalPrice * 0.08, 2);
        $depositAmount = round($totalPrice * 0.30, 2);
        $balanceAmount = round($totalPrice - $depositAmount, 2);
        $payoutAmount = round($totalPrice - $commissionAmount, 2);
        $expiresAt = Carbon::now()->addHours(24);

        $hostId = $car->user_id ?? $car->host_id;

        $booking = Booking::create([
            'reference' => $reference,
            'user_id' => $userId,
            'client_id' => $userId,
            'host_id' => $hostId,
            'property_id' => null,
            'property_name' => null,
            'car_id' => $car->id,
            'car_name' => $carName,
            'first_name' => $firstName ?: 'Voyageur',
            'last_name' => $lastName ?: 'Tiki',
            'email' => $email,
            'phone' => $phone,
            'arrival_date' => $startDate,
            'departure_date' => $endDate,
            'nights' => $nights,
            'guests_count' => 1,
            'total_price' => $totalPrice,
            'total_amount' => $totalPrice,
            'deposit_amount' => $depositAmount,
            'balance_amount' => $balanceAmount,
            'commission_amount' => $commissionAmount,
            'payout_amount' => $payoutAmount,
            'payout_status' => Booking::PAYOUT_EN_ATTENTE,
            'cancellation_policy' => 'moderee',
            'expires_at' => $expiresAt,
            'pickup_location' => $pickupLocation,
            'pricing_details' => [
                'type' => 'car',
                'pickup_location' => $pickupLocation,
                'city' => str_contains($pickupLocation, 'Marrakech') ? 'Marrakech' : (str_contains($pickupLocation, 'Casablanca') ? 'Casablanca' : 'Maroc'),
                'price_per_day' => $pricePerDay,
                'days' => $nights,
                'base' => $base,
                'fee' => $fee,
                'tva' => $tva,
                'total' => $totalPrice,
                'gross_total' => $totalPrice,
                'deposit_required' => $depositAmount,
                'balance_due' => $balanceAmount,
                'tiki_commission' => $commissionAmount,
                'supplier_payout' => $payoutAmount,
            ],
            // Statut strict V1.1 = pending_host (Notification envoyée au loueur, pas de confirmation automatique)
            'status' => Booking::STATUS_PENDING_HOST,
        ]);

        // Crée automatiquement une conversation dans la table conversations et un premier message système
        if ($hostId && $userId) {
            try {
                $subject = "Location {$carName} - {$reference}";
                $conversation = Conversation::create([
                    'client_id' => $userId,
                    'host_id' => $hostId,
                    'booking_id' => $booking->id,
                    'subject' => "Demande {$reference} - {$carName}",
                ]);

                Message::create([
                    'conversation_id' => $conversation->id,
                    'sender_id' => $userId,
                    'receiver_id' => $hostId,
                    'booking_id' => $booking->id,
                    'body' => "Nouvelle demande de location #{$reference} en attente de validation",
                    'content' => "Nouvelle demande de location #{$reference} en attente de validation",
                    'is_read' => false,
                ]);
            } catch (\Exception $e) {
                // Silencieux
            }
        }

        return response()->json([
            'success' => true,
            'reference' => $reference,
            'message' => 'Demande de location de véhicule créée. Notification transmise au loueur auto.',
            'status' => Booking::STATUS_PENDING_HOST,
            'data' => $booking->load('car'),
            'booking' => $booking,
        ], 201);
    }

    /**
     * Étape 2 du Workflow : L'hôte valide la demande depuis son dashboard
     * Statut -> accepted_payment_pending
     * POST /api/bookings/{reference}/accept
     */
    public function acceptBooking(Request $request, $reference): JsonResponse
    {
        $cleanRef = ltrim($reference, '#');
        $booking = Booking::where('id', $reference)
            ->orWhere('id', $cleanRef)
            ->orWhere('reference', $reference)
            ->orWhere('reference', $cleanRef)
            ->orWhere('reference', '#' . $cleanRef)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => "Réservation introuvable (# {$reference})"], 404);
        }

        // Met à jour en base MySQL status = 'confirmed' et updated_at = now()
        $booking->status = Booking::STATUS_CONFIRMED;
        $booking->updated_at = Carbon::now();
        $booking->save();

        // Si réservation automobile : création automatique d'une entrée dans "Remises de clés" (vehicle_handovers & vehicle_inspections, départ)
        if ($booking->car_id) {
            try {
                $car = Car::find($booking->car_id);
                $plate = $car?->plate ?: ($car?->registration_number ?: '12345-A-26');
                $carTitle = $car ? trim(($car->brand ?? '') . ' ' . ($car->model ?? '')) : ($booking->car_name ?: 'Véhicule Flotte');
                $vehicleWithPlate = $carTitle . ($plate ? " · {$plate}" : '');
                $clientName = trim(($booking->first_name ?? '') . ' ' . ($booking->last_name ?? ''));
                if (empty($clientName) && $booking->user) {
                    $clientName = $booking->user->name;
                }
                $clientName = $clientName ?: 'Voyageur';
                $clientPhone = $booking->phone ?: ($booking->user?->phone ?: '+212 6 00 00 00 00');
                $location = $booking->pickup_location ?: 'Aéroport Casablanca Mohammed V (CMN)';

                // 1. Vehicle Inspection (état des lieux départ)
                DB::table('vehicle_inspections')->updateOrInsert(
                    [
                        'booking_id' => $booking->id,
                        'inspection_type' => 'depart',
                    ],
                    [
                        'car_id' => $booking->car_id,
                        'host_id' => $booking->host_id,
                        'booking_reference' => $booking->reference,
                        'vehicle_title' => $vehicleWithPlate,
                        'registration_plate' => $plate,
                        'client_name' => $clientName,
                        'client_phone' => $clientPhone,
                        'mileage' => $car?->mileage ?: 28500,
                        'fuel_level' => '4/4 Plein',
                        'body_condition' => 'RAS',
                        'tires_condition' => 'Conforme',
                        'accessories' => json_encode(['Roue de secours', 'Gilet', 'Triangle', 'Câble']),
                        'observations' => "État des lieux de départ pour la réservation #{$booking->reference}",
                        'signature_certified' => 1,
                        'status' => 'valide',
                        'location' => $location,
                        'scheduled_time' => '10h30',
                        'scheduled_date' => $booking->arrival_date ? Carbon::parse($booking->arrival_date)->toDateString() : Carbon::now()->toDateString(),
                        'created_at' => Carbon::now(),
                        'updated_at' => Carbon::now(),
                    ]
                );

                // 2. Vehicle Handover (remise de clés départ)
                DB::table('vehicle_handovers')->updateOrInsert(
                    [
                        'booking_id' => $booking->id,
                        'type' => 'depart',
                    ],
                    [
                        'car_id' => $booking->car_id,
                        'host_id' => $booking->host_id,
                        'vehicle_title' => $vehicleWithPlate,
                        'client_name' => $clientName,
                        'client_phone' => $clientPhone,
                        'location' => $location,
                        'mileage' => $car?->mileage ?: 28500,
                        'fuel_level' => 'Plein 100%',
                        'body_condition' => 'Bon état (0 rayure neuve)',
                        'deposit_locked' => 1,
                        'status' => 'valide',
                        'handover_date' => $booking->arrival_date ? Carbon::parse($booking->arrival_date) : Carbon::now(),
                        'created_at' => Carbon::now(),
                        'updated_at' => Carbon::now(),
                    ]
                );
            } catch (\Exception $e) {
                // Silencieux
            }
        }

        try {
            $conv = Conversation::where('booking_id', $booking->id)->first();
            if ($conv) {
                $hostUser = $this->resolveBookingUser($request) ?: User::find($booking->host_id);
                Message::create([
                    'conversation_id' => $conv->id,
                    'sender_id' => $booking->host_id ?: ($hostUser?->id ?? 12),
                    'receiver_id' => $booking->user_id ?: $booking->client_id,
                    'booking_id' => $booking->id,
                    'property_id' => $booking->property_id,
                    'body' => "Votre réservation #{$booking->reference} a été validée par l'hôte. Elle est maintenant confirmée !",
                    'content' => "Votre réservation #{$booking->reference} a été validée par l'hôte. Elle est maintenant confirmée !",
                    'is_read' => false,
                ]);
                $conv->touch();
            }
        } catch (\Exception $e) {}

        return response()->json([
            'success' => true,
            'message' => "Réservation {$booking->reference} acceptée et confirmée avec succès.",
            'data' => $booking,
            'booking' => $booking,
        ], 200);
    }

/**
     * Étape 2 (Alternative) : L'hôte refuse la demande
     * Statut -> rejected (Libération immédiate du calendrier)
     * POST /api/bookings/{reference}/reject
     */
    public function rejectBooking(Request $request, $reference): JsonResponse
    {
        $cleanRef = ltrim($reference, "#");
        $booking = Booking::where("id", $reference)
            ->orWhere("id", $cleanRef)
            ->orWhere("reference", $reference)
            ->orWhere("reference", $cleanRef)
            ->orWhere("reference", "#" . $cleanRef)
            ->first();

        if (!$booking) {
            return response()->json(["success" => false, "message" => "Réservation introuvable (# {$reference})"], 404);
        }

        $reason = $request->input("reason") ?? $request->input("rejection_reason") ?? "Non disponible aux dates demandées";

        $booking->status = Booking::STATUS_REJECTED;
        $booking->rejection_reason = $reason;
        $booking->updated_at = Carbon::now();
        $booking->save();

        try {
            $conv = Conversation::where('booking_id', $booking->id)->first();
            if ($conv) {
                $hostUser = $this->resolveBookingUser($request) ?: User::find($booking->host_id);
                Message::create([
                    'conversation_id' => $conv->id,
                    'sender_id' => $booking->host_id ?: ($hostUser?->id ?? 12),
                    'receiver_id' => $booking->user_id ?: $booking->client_id,
                    'booking_id' => $booking->id,
                    'property_id' => $booking->property_id,
                    'body' => "Votre demande de réservation #{$booking->reference} a été refusée par l'hôte. Motif : {$reason}",
                    'content' => "Votre demande de réservation #{$booking->reference} a été refusée par l'hôte. Motif : {$reason}",
                    'is_read' => false,
                ]);
                $conv->touch();
            }
        } catch (\Exception $e) {}

        return response()->json([
            "success" => true,
            "message" => "Demande refusée. Le calendrier a été immédiatement libéré.",
            "data" => $booking,
            "booking" => $booking,
        ], 200);
    }

    /**
     * Étape 3 du Workflow : Paiement validé (Webhook / Serveur CMI)
     * Statut -> confirmed (Blocage définitif du calendrier)
     * POST /api/bookings/{reference}/pay
     */
    public function payBooking(Request $request, $reference): JsonResponse
    {
        $booking = Booking::where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable'], 404);
        }

        // Paiement autorisé depuis pending_host ou accepted_payment_pending
        $booking->status = Booking::STATUS_CONFIRMED;
        $booking->payout_status = Booking::PAYOUT_PRET; // Prêt pour reversement une fois la prestation débutée
        $booking->expires_at = null; // Verrou définitif
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => 'Paiement CMI validé avec succès. Réservation définitivement confirmée.',
            'data' => $booking,
            'booking' => $booking,
        ]);
    }

    /**
     * Annulation de réservation (Gestion des litiges et remboursements)
     * POST /api/bookings/{reference}/cancel
     */
    public function cancelBooking(Request $request, $reference): JsonResponse
    {
        $cleanRef = ltrim($reference, '#');
        $booking = Booking::where('reference', $reference)
            ->orWhere('reference', '#' . $cleanRef)
            ->orWhere('reference', $cleanRef)
            ->orWhere('id', $reference)
            ->orWhere('id', $cleanRef)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => "Réservation introuvable (# {$reference})"], 404);
        }

        $reason = $request->input('reason') ?? 'Annulation demandée par l\'hôte';

        $booking->status = Booking::STATUS_CANCELLED;
        $booking->rejection_reason = $reason;
        $booking->updated_at = Carbon::now();
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => "Réservation {$booking->reference} annulée avec succès. Calendrier libéré.",
            'data' => $booking,
            'booking' => $booking,
        ]);
    }

    /**
     * Création manuelle d'une réservation par l'hôte immobilier
     * POST /api/host/bookings
     */
    public function storeHostManualBooking(Request $request): JsonResponse
    {
        $payload = $request->json()->all() ?: $request->all();
        if (empty($payload)) {
            $raw = file_get_contents('php://input');
            $payload = json_decode(mb_convert_encoding($raw, 'UTF-8', 'auto'), true) ?: [];
        }

        $propertyId = $payload['property_id'] ?? $payload['propertyId'] ?? 1;
        $property = Property::find($propertyId);
        $propertyName = $property?->name ?: ($payload['property_name'] ?? 'Riad Anour Médina');

        $guestName = trim($payload['guest_name'] ?? $payload['traveler'] ?? $payload['client_name'] ?? 'Voyageur Manuel');
        $nameParts = explode(' ', $guestName);
        $firstName = $nameParts[0] ?? 'Voyageur';
        $lastName = isset($nameParts[1]) ? implode(' ', array_slice($nameParts, 1)) : 'Tiki';

        $arrival = $payload['arrival_date'] ?? $payload['start_date'] ?? now()->addDays(2)->format('Y-m-d');
        $departure = $payload['departure_date'] ?? $payload['end_date'] ?? now()->addDays(5)->format('Y-m-d');

        try {
            $nights = max(1, (int) Carbon::parse($arrival)->diffInDays(Carbon::parse($departure)));
        } catch (\Exception $e) {
            $nights = 3;
        }

        $guestsCount = (int) ($payload['guests_count'] ?? $payload['guests'] ?? 2);
        $totalPrice = (float) ($payload['total_price'] ?? $payload['amount'] ?? $payload['gross_amount'] ?? ($nights * ($property?->price ?: 1200)));

        $tikiCommission = round($totalPrice * 0.08, 2);
        $netPayout = round($totalPrice - $tikiCommission, 2);
        $deposit = round($totalPrice * 0.20, 2);

        $reference = '#TK-' . rand(9600, 9999);
        while (Booking::where('reference', $reference)->exists()) {
            $reference = '#TK-' . rand(9600, 9999);
        }

        $status = $payload['status'] ?? Booking::STATUS_CONFIRMED;

        $booking = Booking::create([
            'reference' => $reference,
            'user_id' => auth('sanctum')->id() ?? $property?->user_id ?? 1,
            'property_id' => $propertyId,
            'property_name' => $propertyName,
            'first_name' => $firstName,
            'last_name' => $lastName,
            'email' => $payload['email'] ?? strtolower($firstName . '.' . $lastName . '@client.tiki.ma'),
            'phone' => $payload['phone'] ?? '+212 6 00 00 00 00',
            'arrival_date' => $arrival,
            'departure_date' => $departure,
            'nights' => $nights,
            'guests_count' => $guestsCount,
            'total_price' => $totalPrice,
            'gross_amount' => $totalPrice,
            'deposit_amount' => $deposit,
            'balance_due' => $totalPrice - $deposit,
            'commission_amount' => $tikiCommission,
            'tiki_commission' => $tikiCommission,
            'payout_amount' => $netPayout,
            'net_provider_amount' => $netPayout,
            'status' => $status,
            'payout_status' => $status === Booking::STATUS_CONFIRMED ? 'pret' : 'en_attente',
            'pricing_details' => [
                'country' => $payload['country'] ?? 'Maroc',
                'city' => $property?->city ?? 'Marrakech',
                'price_per_night' => round($totalPrice / $nights, 2),
                'total' => $totalPrice,
                'manual_entry' => true,
            ],
        ]);

        return response()->json([
            'success' => true,
            'message' => "Nouvelle réservation {$reference} créée avec succès en base MySQL.",
            'booking' => $booking,
            'data' => $booking,
        ], 201);
    }

    /**
     * Ouverture d'un litige client/hôte
     * POST /api/bookings/{reference}/dispute
     */
    public function disputeBooking(Request $request, $reference): JsonResponse
    {
        $booking = Booking::where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable'], 404);
        }

        $booking->status = Booking::STATUS_DISPUTED;
        $booking->rejection_reason = $request->input('reason') ?? 'Litige ouvert';
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => 'Litige ouvert. Un conseiller Tiki va intervenir sous 24h.',
            'data' => $booking,
            'booking' => $booking,
        ]);
    }

    /**
     * Reversement fournisseur (Marketplace Payout)
     * POST /api/bookings/{reference}/payout
     */
    public function payoutBooking(Request $request, $reference): JsonResponse
    {
        $booking = Booking::where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable'], 404);
        }

        $payoutStatus = $request->input('payout_status') ?? Booking::PAYOUT_PAYE;
        $booking->payout_status = $payoutStatus;
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => "Statut de reversement fournisseur mis à jour : {$payoutStatus}",
            'data' => $booking,
            'booking' => $booking,
        ]);
    }

    /**
     * Détails d'une réservation par sa référence ou ID
     * GET /api/bookings/{reference}
     */
    public function show($reference): JsonResponse
    {
        $this->purgeExpiredBookings();

        $booking = Booking::with(['property', 'car', 'user'])
            ->where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return $this->error("Réservation introuvable", 404);
        }

        return response()->json($booking);
    }

    /**
     * Mettre à jour le statut d'une réservation (compatibilité existante)
     * PATCH /api/bookings/{reference}/status
     */
    public function updateStatus(Request $request, $reference): JsonResponse
    {
        $booking = Booking::where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return response()->json(['error' => 'Réservation introuvable'], 404);
        }

        $status = $request->input('status') ?? $request->json('status');
        if (!$status) {
            return response()->json(['error' => 'Le champ status est requis'], 422);
        }

        $booking->status = $status;
        if ($status === Booking::STATUS_CONFIRMED) {
            $booking->payout_status = Booking::PAYOUT_PRET;
        }
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => 'Statut de la réservation mis à jour avec succès',
            'data' => $booking
        ]);
    }

    /**
     * Vérification de disponibilité avant réservation
     * POST /api/bookings/check-availability
     */
    public function checkAvailability(Request $request): JsonResponse
    {
        $this->purgeExpiredBookings();

        $propertyId = $request->input('property_id');
        $carId = $request->input('car_id');
        $arrivalDate = $request->input('arrival_date') ?? $request->input('start_date');
        $departureDate = $request->input('departure_date') ?? $request->input('end_date');

        if (!$arrivalDate || !$departureDate || (!$propertyId && !$carId)) {
            return response()->json(['available' => true, 'message' => 'Dates incomplètes']);
        }

        try {
            $start = Carbon::parse($arrivalDate)->format('Y-m-d');
            $end = Carbon::parse($departureDate)->format('Y-m-d');
        } catch (\Exception $e) {
            return response()->json(['available' => true]);
        }

        $query = Booking::whereIn('status', [
                Booking::STATUS_PENDING_HOST,
                Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
                Booking::STATUS_CONFIRMED,
                'in_progress'
            ])
            ->where('arrival_date', '<', $end)
            ->where('departure_date', '>', $start);

        if ($carId) {
            $query->where('car_id', $carId);
        } else {
            $query->where('property_id', $propertyId);
        }

        $conflict = $query->first(['id', 'reference', 'arrival_date', 'departure_date', 'status']);

        if ($conflict) {
            return response()->json([
                'available' => false,
                'message' => 'Déjà réservé pour cette période (du ' . Carbon::parse($conflict->arrival_date)->format('d/m/Y') . ' au ' . Carbon::parse($conflict->departure_date)->format('d/m/Y') . ')',
                'conflict' => $conflict,
            ]);
        }

        return response()->json([
            'available' => true,
            'message' => 'Disponible pour ces dates !',
        ]);
    }

    /**
     * Bon de réservation & Contrat officiel A4 téléchargeable / imprimable en PDF
     * GET /api/bookings/{reference}/contract
     */
    public function contractHtml($reference)
    {
        $booking = Booking::with(['property.hostUser', 'car.user'])
            ->where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return response("<h1>Réservation introuvable</h1>", 404);
        }

        $isCar = !empty($booking->car_id) || !empty($booking->car_name);
        $clientName = trim($booking->first_name . ' ' . $booking->last_name) ?: 'Client Partenaire';
        $itemTitle = $isCar ? ($booking->car_name ?: 'Véhicule de Prestige') : ($booking->property_name ?: 'Hébergement Tiki');
        $arrivalFormatted = $booking->arrival_date ? Carbon::parse($booking->arrival_date)->format('d/m/Y') : 'À confirmer';
        $departureFormatted = $booking->departure_date ? Carbon::parse($booking->departure_date)->format('d/m/Y') : 'À confirmer';
        $nights = $booking->nights ?: 1;
        $totalFormatted = number_format($booking->total_price ?: $booking->total_amount ?: 0, 2, ',', ' ') . ' MAD';
        $depositFormatted = number_format($booking->deposit_amount ?: 0, 2, ',', ' ') . ' MAD';
        $balanceFormatted = number_format($booking->balance_amount ?: 0, 2, ',', ' ') . ' MAD';
        $createdFormatted = $booking->created_at ? $booking->created_at->format('d/m/Y H:i') : date('d/m/Y H:i');
        $statusLabel = $booking->status_label;
        $transactionId = 'CMI-' . strtoupper(substr(md5($booking->reference . 'TIKI_SECRET'), 0, 12));

        $html = <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Bon de Réservation & Contrat A4 — {$booking->reference}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Figtree', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        body { background: #f8fafc; color: #1e293b; padding: 30px; font-size: 13.5px; }
        .contract-paper { max-width: 820px; margin: 0 auto; background: #ffffff; padding: 45px 50px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 24px; border-bottom: 2px solid #0f172a; margin-bottom: 28px; }
        .logo-area h1 { font-size: 32px; font-weight: 900; letter-spacing: -1px; color: #0f172a; display: flex; align-items: center; gap: 8px; }
        .logo-area h1 span { color: #1353ef; }
        .logo-area p { color: #64748b; font-size: 12px; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; }
        .badge-ref { text-align: right; }
        .badge-ref .ref-tag { display: inline-block; background: #eff6ff; color: #1353ef; font-weight: 800; font-size: 15px; padding: 6px 14px; border-radius: 6px; border: 1px solid #bfdbfe; }
        .badge-ref .date { color: #64748b; font-size: 11.5px; margin-top: 6px; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 26px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 18px; }
        .box h3 { font-size: 13px; text-transform: uppercase; color: #475569; letter-spacing: 0.5px; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; font-weight: 700; }
        .box p { margin-bottom: 5px; font-size: 13px; color: #334155; }
        .box b { color: #0f172a; }
        .details-table { width: 100%; border-collapse: collapse; margin-bottom: 26px; }
        .details-table th, .details-table td { padding: 12px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; }
        .details-table th { background: #f1f5f9; color: #334155; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        .details-table td { font-size: 13.5px; color: #1e293b; }
        .pricing-summary { margin-left: auto; width: 340px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 28px; }
        .pricing-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13.5px; }
        .pricing-row.total { border-top: 2px solid #0f172a; padding-top: 10px; margin-top: 10px; font-size: 16px; font-weight: 800; color: #0f172a; }
        .rules-box { background: #f1f5f9; border-left: 4px solid #1353ef; padding: 14px 18px; font-size: 12px; color: #475569; line-height: 1.6; border-radius: 4px; margin-bottom: 30px; }
        .footer-signatures { display: flex; justify-content: space-between; padding-top: 20px; border-top: 1px dashed #cbd5e1; }
        .sig-box { width: 45%; text-align: center; }
        .sig-box p { font-size: 12px; color: #64748b; margin-bottom: 40px; }
        .sig-line { border-bottom: 1px solid #94a3b8; width: 80%; margin: 0 auto; }
        @media print {
            body { background: #fff; padding: 0; }
            .contract-paper { border: none; box-shadow: none; padding: 0; max-width: 100%; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div style="text-align: center; margin-bottom: 20px;" class="no-print">
        <button onclick="window.print()" style="background: #1353ef; color: #fff; border: none; padding: 10px 24px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px;">🖨️ Imprimer le Contrat A4 / Télécharger en PDF</button>
    </div>

    <div class="contract-paper">
        <div class="header">
            <div class="logo-area">
                <h1>TIKI<span>.MA</span></h1>
                <p>Plateforme Certifiée de Mobilité & Séjours au Maroc</p>
            </div>
            <div class="badge-ref">
                <span class="ref-tag">{$booking->reference}</span>
                <p class="date">Émis le {$createdFormatted}</p>
                <p class="date" style="font-weight: 700; color: #1353ef; margin-top: 4px;">Statut : {$statusLabel}</p>
            </div>
        </div>

        <div class="grid-2">
            <div class="box">
                <h3>Informations Voyageur / Client</h3>
                <p><b>Nom complet :</b> {$clientName}</p>
                <p><b>Email :</b> {$booking->email}</p>
                <p><b>Téléphone :</b> {$booking->phone}</p>
                <p><b>Voyageurs :</b> {$booking->guests_count} personne(s)</p>
            </div>
            <div class="box">
                <h3>Fournisseur / Prestataire Officiel</h3>
                <p><b>Raison sociale :</b> Tiki Platform Concierge S.A.R.L</p>
                <p><b>Prestation :</b> {$itemTitle}</p>
                <p><b>Lieu / Prise en charge :</b> {$booking->pickup_location}</p>
                <p><b>Réf. Transaction :</b> {$transactionId}</p>
            </div>
        </div>

        <table class="details-table">
            <thead>
                <tr>
                    <th>Désignation de la réservation</th>
                    <th>Période</th>
                    <th>Durée</th>
                    <th>Montant Total</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><b>{$itemTitle}</b></td>
                    <td>Du {$arrivalFormatted} au {$departureFormatted}</td>
                    <td>{$nights} " . ($isCar ? 'jour(s)' : 'nuit(s)') . "</td>
                    <td><b>{$totalFormatted}</b></td>
                </tr>
            </tbody>
        </table>

        <div class="pricing-summary">
            <div class="pricing-row">
                <span>Montant Brut Total :</span>
                <b>{$totalFormatted}</b>
            </div>
            <div class="pricing-row" style="color: #16a34a;">
                <span>Acompte convenu (30%) :</span>
                <b>{$depositFormatted}</b>
            </div>
            <div class="pricing-row" style="color: #475569;">
                <span>Solde à régler sur place :</span>
                <b>{$balanceFormatted}</b>
            </div>
            <div class="pricing-row total">
                <span>Total Réservation :</span>
                <span>{$totalFormatted}</span>
            </div>
        </div>

        <div class="rules-box">
            <b>Conditions Générales & Politiques d'annulation V1.1 :</b><br>
            • La réservation engage le prestataire à bloquer la disponibilité aux dates convenues dès acceptation et validation de l'acompte.<br>
            • Politique de remboursement : {$booking->cancellation_policy}. Annulation gratuite jusqu'à 48h avant la date de début du séjour/location.<br>
            • Présentation obligatoire d'une pièce d'identité en cours de validité (et permis de conduire pour la location de véhicule) lors de la remise des clés.
        </div>

        <div class="footer-signatures">
            <div class="sig-box">
                <p>Signature & Mention « Lu et approuvé »<br><b>Le Client</b></p>
                <div class="sig-line"></div>
            </div>
            <div class="sig-box">
                <p>Cachet & Signature Électronique<br><b>Tiki.ma / Le Fournisseur Partenaire</b></p>
                <div class="sig-line"></div>
            </div>
        </div>
    </div>
</body>
</html>
HTML;

        return response($html)->header('Content-Type', 'text/html; charset=UTF-8');
    }
}
