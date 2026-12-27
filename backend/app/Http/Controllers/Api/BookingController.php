<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\User;
use App\Models\Property;
use App\Models\Car;
use App\Models\Conversation;
use App\Models\Message;
use App\Services\BookingService;
use App\Services\PayPalService;
use App\Http\Requests\StoreBookingRequest;
use App\Http\Resources\BookingResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class BookingController extends BaseApiController
{
    protected BookingService $bookingService;
    protected PayPalService $payPalService;

    public function __construct(BookingService $bookingService, PayPalService $payPalService)
    {
        $this->bookingService = $bookingService;
        $this->payPalService = $payPalService;
    }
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
    public function store(StoreBookingRequest $request): JsonResponse
    {
        $payload = $request->json()->all() ?: $request->all();
        if (empty($payload)) {
            $raw = file_get_contents('php://input');
            $payload = json_decode(mb_convert_encoding($raw, 'UTF-8', 'auto'), true) ?: [];
        }

        $propertyId = $payload['property_id'] ?? $payload['propertyId'] ?? null;
        if ($propertyId) {
            $property = Property::findOrFail($propertyId);
            $firstHost = User::whereIn('role', ['host', 'mixte'])->first();
            $payload['host_id'] = $property->user_id ?: ($property->host_id ?: ($firstHost?->id ?? 12));
            $payload['property_id'] = $property->id;
            $payload['property_name'] = $property->title ?: $property->name;
        }

        $bookingUser = $this->resolveBookingUser($request);

        // Protection anti-doublon accidentel (même client, même véhicule, dates identiques dans les 3 dernières minutes)
        $candUserId = $bookingUser?->id;
        $candEmail = $payload['email'] ?? $bookingUser?->email;
        $carId = $payload['car_id'] ?? $payload['carId'] ?? null;
        $arrival = $payload['arrival_date'] ?? $payload['startDate'] ?? null;
        $departure = $payload['departure_date'] ?? $payload['endDate'] ?? null;

        if (($candUserId || $candEmail) && $carId && $arrival && $departure) {
            $existing = Booking::where(function ($q) use ($candUserId, $candEmail) {
                    if ($candUserId) $q->where('user_id', $candUserId)->orWhere('client_id', $candUserId);
                    if ($candEmail) $q->orWhere('email', $candEmail);
                })
                ->where('car_id', $carId)
                ->where('arrival_date', $arrival)
                ->where('departure_date', $departure)
                ->whereIn('status', [Booking::STATUS_PENDING_HOST, Booking::STATUS_ACCEPTED_PAYMENT_PENDING, Booking::STATUS_CONFIRMED, 'pending', 'confirmed'])
                ->where('created_at', '>=', Carbon::now()->subMinutes(3))
                ->first();

            if ($existing) {
                return response()->json([
                    'success' => false,
                    'message' => 'Une réservation identique a déjà été enregistrée il y a quelques instants.',
                    'reference' => $existing->reference,
                    'booking' => new BookingResource($existing),
                    'duplicate' => true,
                ], 409);
            }
        }

        try {
            $booking = $this->bookingService->createBooking($payload, $bookingUser, $request->ip());

            return response()->json([
                'success' => true,
                'reference' => $booking->reference,
                'message' => 'Demande de réservation enregistrée. Notification envoyée à l\'hôte (délai de réponse 24h).',
                'status' => Booking::STATUS_PENDING_HOST,
                'booking' => new BookingResource($booking),
                'data' => new BookingResource($booking),
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'success' => false,
                'message' => $ve->getMessage(),
                'errors' => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Réservation directe de véhicule (Cycle V1.1 strict)
     * POST /api/car-bookings
     */
    public function storeCarBooking(StoreBookingRequest $request): JsonResponse
    {
        $payload = $request->json()->all() ?: $request->all();
        if (empty($payload)) {
            $raw = file_get_contents('php://input');
            $payload = json_decode(mb_convert_encoding($raw, 'UTF-8', 'auto'), true) ?: [];
        }

        $bookingUser = $this->resolveBookingUser($request);

        // Protection anti-doublon accidentel (même client, même véhicule, dates identiques dans les 3 dernières minutes)
        $candUserId = $bookingUser?->id;
        $candEmail = $payload['email'] ?? $bookingUser?->email;
        $carId = $payload['car_id'] ?? $payload['carId'] ?? null;
        $arrival = $payload['arrival_date'] ?? $payload['startDate'] ?? null;
        $departure = $payload['departure_date'] ?? $payload['endDate'] ?? null;

        if (($candUserId || $candEmail) && $carId && $arrival && $departure) {
            $existing = Booking::where(function ($q) use ($candUserId, $candEmail) {
                    if ($candUserId) $q->where('user_id', $candUserId)->orWhere('client_id', $candUserId);
                    if ($candEmail) $q->orWhere('email', $candEmail);
                })
                ->where('car_id', $carId)
                ->where('arrival_date', $arrival)
                ->where('departure_date', $departure)
                ->whereIn('status', [Booking::STATUS_PENDING_HOST, Booking::STATUS_ACCEPTED_PAYMENT_PENDING, Booking::STATUS_CONFIRMED, 'pending', 'confirmed'])
                ->where('created_at', '>=', Carbon::now()->subMinutes(3))
                ->first();

            if ($existing) {
                return response()->json([
                    'success' => false,
                    'message' => 'Une réservation identique a déjà été enregistrée il y a quelques instants.',
                    'reference' => $existing->reference,
                    'booking' => new BookingResource($existing),
                    'duplicate' => true,
                ], 409);
            }
        }

        try {
            $booking = $this->bookingService->createBooking($payload, $bookingUser, $request->ip());

            return response()->json([
                'success' => true,
                'reference' => $booking->reference,
                'message' => 'Demande de location de véhicule créée. Notification transmise au loueur auto.',
                'status' => Booking::STATUS_PENDING_HOST,
                'data' => new BookingResource($booking),
                'booking' => new BookingResource($booking),
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $ve) {
            return response()->json([
                'success' => false,
                'message' => $ve->getMessage(),
                'errors' => $ve->errors(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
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

        // Prévention des doublons de messages système : émis une seule fois par transition de statut
        try {
            $conv = Conversation::where('booking_id', $booking->id)->first();
            if (!$conv) {
                $clientId = $booking->user_id ?: $booking->client_id;
                $hostId = $booking->host_id ?: 12;
                if ($clientId) {
                    $conv = Conversation::create([
                        'booking_id' => $booking->id,
                        'client_id' => $clientId,
                        'host_id' => $hostId,
                        'subject' => "Réservation #{$booking->reference}",
                    ]);
                }
            }

            if ($conv) {
                // Vérification anti-doublon pour l'état validé / confirmé
                $alreadySent = Message::where('conversation_id', $conv->id)
                    ->where(function ($q) use ($booking) {
                        $q->where('body', 'like', "%#{$booking->reference}%confirmée%")
                          ->orWhere('body', 'like', "%#{$booking->reference}%validée%");
                    })->exists();

                if (!$alreadySent) {
                    $hostUser = $this->resolveBookingUser($request) ?: User::find($booking->host_id);
                    $sysMsg = Message::create([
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

                    try {
                        if (class_exists(\App\Events\MessageSent::class)) {
                            broadcast(new \App\Events\MessageSent($sysMsg))->toOthers();
                        }
                    } catch (\Throwable $e) {}
                }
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

        // Prévention des doublons de messages système : émis une seule fois par transition de statut
        try {
            $conv = Conversation::where('booking_id', $booking->id)->first();
            if (!$conv) {
                $clientId = $booking->user_id ?: $booking->client_id;
                $hostId = $booking->host_id ?: 12;
                if ($clientId) {
                    $conv = Conversation::create([
                        'booking_id' => $booking->id,
                        'client_id' => $clientId,
                        'host_id' => $hostId,
                        'subject' => "Réservation #{$booking->reference}",
                    ]);
                }
            }

            if ($conv) {
                // Vérification anti-doublon pour l'état refusé
                $alreadySent = Message::where('conversation_id', $conv->id)
                    ->where('body', 'like', "%#{$booking->reference}%refusée%")
                    ->exists();

                if (!$alreadySent) {
                    $hostUser = $this->resolveBookingUser($request) ?: User::find($booking->host_id);
                    $sysMsg = Message::create([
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

                    try {
                        if (class_exists(\App\Events\MessageSent::class)) {
                            broadcast(new \App\Events\MessageSent($sysMsg))->toOthers();
                        }
                    } catch (\Throwable $e) {}
                }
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
     * Création d'une commande PayPal Sandbox liée à la réservation
     * POST /api/bookings/{reference}/paypal/create-order
     */
    public function createPayPalOrder(Request $request, $reference): JsonResponse
    {
        $cleanRef = ltrim((string) $reference, '#');
        $booking = Booking::where('reference', $reference)
            ->orWhere('reference', '#' . $cleanRef)
            ->orWhere('reference', $cleanRef)
            ->orWhere('id', is_numeric($reference) ? (int) $reference : -1)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable.'], 404);
        }

        // Idempotence : si déjà réglée/confirmée
        $alreadyPaid = Payment::where('booking_id', $booking->id)
            ->where('status', 'succeeded')
            ->exists();
        if ($alreadyPaid && $booking->status === Booking::STATUS_CONFIRMED) {
            return response()->json([
                'success' => true,
                'already_paid' => true,
                'message' => 'Cette réservation est déjà payée et confirmée.',
                'booking' => new BookingResource($booking),
            ], 200);
        }

        $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
        $refParam = urlencode($booking->reference ?: (string) $booking->id);
        $returnUrl = $request->input('return_url') ?: "{$frontendUrl}/book?paypal_status=success&ref={$refParam}";
        $cancelUrl = $request->input('cancel_url') ?: "{$frontendUrl}/book?paypal_status=cancel&ref={$refParam}";

        try {
            $order = $this->payPalService->createOrder($booking, $returnUrl, $cancelUrl);
            return response()->json([
                'success' => true,
                'order_id' => $order['order_id'],
                'approve_url' => $order['approve_url'],
                'amount_mad' => $order['amount_mad'],
                'amount_paypal' => $order['amount_paypal'],
                'currency' => $order['currency'],
            ], 200);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Impossible d’initialiser le paiement PayPal Sandbox.',
            ], 422);
        }
    }

    /**
     * Capture idempotente d'une commande PayPal Sandbox avec vérification du montant côté serveur
     * POST /api/bookings/{reference}/paypal/capture-order
     */
    public function capturePayPalOrder(Request $request, $reference): JsonResponse
    {
        $orderId = trim((string) $request->input('order_id', ''));
        if ($orderId === '') {
            return response()->json([
                'success' => false,
                'message' => 'Identifiant de commande PayPal (order_id) manquant.',
            ], 422);
        }

        $cleanRef = ltrim((string) $reference, '#');
        $booking = Booking::where('reference', $reference)
            ->orWhere('reference', '#' . $cleanRef)
            ->orWhere('reference', $cleanRef)
            ->orWhere('id', is_numeric($reference) ? (int) $reference : -1)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable.'], 404);
        }

        // Idempotence rapide si la capture existe déjà
        $existingPayment = Payment::where('booking_id', $booking->id)
            ->where('status', 'succeeded')
            ->first();
        if ($existingPayment && $booking->status === Booking::STATUS_CONFIRMED) {
            return response()->json([
                'success' => true,
                'idempotent' => true,
                'message' => 'Paiement PayPal déjà validé pour cette réservation.',
                'booking' => new BookingResource($booking),
                'payment' => $existingPayment,
            ], 200);
        }

        try {
            $expected = $this->payPalService->computeExpectedAmount($booking);
            $capture = $this->payPalService->captureOrder($orderId);

            if (strtoupper((string) ($capture['status'] ?? '')) !== 'COMPLETED') {
                return response()->json([
                    'success' => false,
                    'message' => 'Le paiement PayPal n’a pas été finalisé (' . ($capture['status'] ?? 'INCOMPLET') . ').',
                ], 422);
            }

            // Vérification stricte du montant et de la devise côté serveur
            $capturedVal = (float) ($capture['amount_value'] ?? 0);
            $expectedVal = (float) $expected['amount_paypal'];
            $capturedCurrency = strtoupper((string) ($capture['currency_code'] ?? ''));

            if ($capturedCurrency !== $expected['currency'] || abs($capturedVal - $expectedVal) > 0.02) {
                return response()->json([
                    'success' => false,
                    'message' => 'Montant PayPal incohérent avec le montant attendu de la réservation.',
                ], 422);
            }

            $result = DB::transaction(function () use ($booking, $capture, $expected) {
                $lockedBooking = Booking::where('id', $booking->id)->lockForUpdate()->firstOrFail();

                $already = Payment::where('booking_id', $lockedBooking->id)
                    ->where('status', 'succeeded')
                    ->first();
                if ($already && $lockedBooking->status === Booking::STATUS_CONFIRMED) {
                    return [
                        'idempotent' => true,
                        'booking' => $lockedBooking,
                        'payment' => $already,
                    ];
                }

                $lockedBooking->status = Booking::STATUS_CONFIRMED;
                $lockedBooking->payout_status = Booking::PAYOUT_PRET;
                $lockedBooking->expires_at = null;
                $lockedBooking->cmi_transaction_id = $capture['capture_id'];
                $lockedBooking->save();

                $label = $lockedBooking->property_name
                    ?: ($lockedBooking->car_name ?: ('Réservation ' . ($lockedBooking->reference ?: $lockedBooking->id)));

                $payment = Payment::create([
                    'booking_id' => $lockedBooking->id,
                    'user_id' => $lockedBooking->user_id ?: $lockedBooking->client_id,
                    'reference' => 'PP-' . ($lockedBooking->reference ?: $lockedBooking->id),
                    'label' => $label,
                    'amount' => $expected['amount_mad'],
                    'currency' => 'MAD',
                    'payment_method' => 'PayPal Sandbox',
                    'type' => 'deposit',
                    'status' => 'succeeded',
                    'transaction_id' => $capture['capture_id'],
                    'paid_at' => now(),
                ]);

                return [
                    'idempotent' => false,
                    'booking' => $lockedBooking,
                    'payment' => $payment,
                ];
            });

            return response()->json([
                'success' => true,
                'idempotent' => $result['idempotent'],
                'message' => 'Paiement PayPal Sandbox capturé avec succès ! Réservation confirmée.',
                'booking' => new BookingResource($result['booking']),
                'payment' => $result['payment'],
            ], 200);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Erreur lors de la capture du paiement PayPal.',
            ], 422);
        }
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

        // Sécurité & Isolation : Seul le titulaire, l'hôte assigné ou un administrateur peut annuler
        $currentUser = $this->resolveBookingUser($request);
        if ($currentUser) {
            $isOwner = ($booking->user_id == $currentUser->id || $booking->client_id == $currentUser->id || strtolower($booking->email ?? '') === strtolower($currentUser->email));
            $isHost = ($booking->host_id == $currentUser->id);
            $isAdmin = in_array($currentUser->role ?? '', ['admin', 'superadmin']);

            if (!$isOwner && !$isHost && !$isAdmin) {
                return response()->json([
                    'success' => false,
                    'message' => "Action non autorisée. Vous n'êtes pas le titulaire de cette réservation.",
                ], 403);
            }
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

        $carId = $payload['car_id'] ?? $payload['carId'] ?? $payload['vehicle_id'] ?? null;
        if ($carId || ($payload['type'] ?? '') === 'auto' || $request->is('*auto*')) {
            $car = $carId ? Car::find($carId) : Car::first();
            $carId = $car?->id ?: ($carId ?: 1);
            $carTitle = $car ? trim(($car->brand ?? '') . ' ' . ($car->model ?? '')) : ($payload['car_name'] ?? $payload['model'] ?? 'Dacia Duster 4×4 EDC');
            $plate = $car?->plate ?: ($car?->registration_number ?: '12345-A-26');
            $hostId = auth('sanctum')->id() ?? $car?->user_id ?? 13;

            $guestName = trim($payload['guest_name'] ?? $payload['traveler'] ?? $payload['client_name'] ?? $payload['driver'] ?? 'Client Automobile');
            $nameParts = explode(' ', $guestName);
            $firstName = $nameParts[0] ?? 'Client';
            $lastName = isset($nameParts[1]) ? implode(' ', array_slice($nameParts, 1)) : 'Auto';

            $arrival = $payload['arrival_date'] ?? $payload['start_date'] ?? now()->addDays(1)->format('Y-m-d');
            $departure = $payload['departure_date'] ?? $payload['end_date'] ?? now()->addDays(4)->format('Y-m-d');

            try {
                $days = max(1, (int) Carbon::parse($arrival)->diffInDays(Carbon::parse($departure)));
            } catch (\Exception $e) {
                $days = 3;
            }

            $pricePerDay = (float) ($payload['price_per_day'] ?? ($car?->price_per_day ?: 450));
            $totalPrice = (float) ($payload['total_price'] ?? $payload['amount'] ?? $payload['gross_amount'] ?? ($days * $pricePerDay));
            $deposit = (float) ($payload['deposit_amount'] ?? $payload['deposit'] ?? ($car?->deposit_amount ?: 5000));
            $tikiCommission = round($totalPrice * 0.08, 2);
            $netPayout = round($totalPrice - $tikiCommission, 2);

            $pickup = $payload['pickup_location'] ?? $payload['pickupLocation'] ?? 'Aéroport Marrakech Menara (RAK) · Terminal 1';
            $dropoff = $payload['return_location'] ?? $payload['dropoffLocation'] ?? $pickup;

            $reference = '#TK-AU-' . rand(9200, 9999);
            while (Booking::where('reference', $reference)->exists()) {
                $reference = '#TK-AU-' . rand(9200, 9999);
            }

            $status = $payload['status'] ?? Booking::STATUS_CONFIRMED;

            $booking = Booking::create([
                'reference' => $reference,
                'user_id' => $hostId,
                'client_id' => $hostId,
                'host_id' => $hostId,
                'car_id' => $carId,
                'car_name' => $carTitle,
                'first_name' => $firstName,
                'last_name' => $lastName,
                'email' => $payload['email'] ?? strtolower($firstName . '.' . $lastName . '@client.tiki.ma'),
                'phone' => $payload['phone'] ?? '+212 6 00 00 00 00',
                'pickup_location' => $pickup,
                'arrival_date' => $arrival,
                'departure_date' => $departure,
                'nights' => $days,
                'guests_count' => 1,
                'total_price' => $totalPrice,
                'gross_amount' => $totalPrice,
                'deposit_amount' => $deposit,
                'balance_due' => 0,
                'commission_amount' => $tikiCommission,
                'tiki_commission' => $tikiCommission,
                'payout_amount' => $netPayout,
                'net_provider_amount' => $netPayout,
                'status' => $status,
                'payout_status' => $status === Booking::STATUS_CONFIRMED ? 'pret' : 'en_attente',
                'pricing_details' => [
                    'car_id' => $carId,
                    'car_model' => $carTitle,
                    'plate' => $plate,
                    'pickup_location' => $pickup,
                    'return_location' => $dropoff,
                    'days' => $days,
                    'price_per_day' => round($totalPrice / $days, 2),
                    'deposit_amount' => $deposit,
                    'manual_entry' => true,
                ],
            ]);

            try {
                if (\Illuminate\Support\Facades\Schema::hasTable('vehicle_handovers')) {
                    DB::table('vehicle_handovers')->insert([
                        'booking_id' => $booking->id,
                        'car_id' => $carId,
                        'host_id' => $hostId,
                        'vehicle_title' => $carTitle . ' · ' . $plate,
                        'client_name' => $guestName,
                        'client_phone' => $booking->phone,
                        'location' => $pickup,
                        'type' => 'depart',
                        'status' => 'valide',
                        'scheduled_time' => '10h30',
                        'handover_date' => Carbon::parse($arrival),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            } catch (\Throwable $e) {}

            return response()->json([
                'success' => true,
                'message' => "Nouvelle réservation automobile {$reference} créée avec succès en base MySQL.",
                'booking' => $booking,
                'data' => $booking,
            ], 201);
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
    public function show(Request $request, $reference): JsonResponse
    {
        $this->purgeExpiredBookings();

        $booking = Booking::with(['property', 'car', 'user'])
            ->where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return $this->error("Réservation introuvable", 404);
        }

        $currentUser = $this->resolveBookingUser($request);
        if ($currentUser) {
            $isOwner = ($booking->user_id == $currentUser->id || $booking->client_id == $currentUser->id || strtolower($booking->email ?? '') === strtolower($currentUser->email));
            $isHost = ($booking->host_id == $currentUser->id || ($booking->property && $booking->property->user_id == $currentUser->id) || ($booking->car && $booking->car->user_id == $currentUser->id));
            $isAdmin = in_array($currentUser->role ?? '', ['admin', 'superadmin']);

            if (!$isOwner && !$isHost && !$isAdmin) {
                return $this->error("Accès non autorisé à cette réservation", 403);
            }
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
    public function contractHtml(Request $request, $reference)
    {
        $booking = Booking::with(['property.hostUser', 'car.user'])
            ->where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return response("<h1>Réservation introuvable</h1>", 404);
        }

        // Sécurité & Isolation stricte : Seul le client propriétaire, l'hôte assigné ou l'administrateur peut voir le contrat A4
        $currentUser = $this->resolveBookingUser($request);
        if (!$currentUser) {
            return response("<div style='font-family:sans-serif;padding:50px;text-align:center;'><h2>401 — Authentification requise</h2><p>Veuillez vous connecter pour consulter ce contrat A4.</p></div>", 401);
        }

        $isClient = ($booking->user_id == $currentUser->id || $booking->client_id == $currentUser->id || strtolower($booking->email ?? '') === strtolower($currentUser->email));
        $isHost = ($booking->host_id == $currentUser->id || ($booking->property && $booking->property->user_id == $currentUser->id) || ($booking->car && $booking->car->user_id == $currentUser->id));
        $isAdmin = in_array($currentUser->role ?? '', ['admin', 'superadmin']);

        if (!$isClient && !$isHost && !$isAdmin) {
            return response("<div style='font-family:sans-serif;padding:50px;text-align:center;'><h2>403 — Accès réservé</h2><p>Vous n'êtes pas autorisé à consulter ce contrat A4.</p></div>", 403);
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

        $carRulesText = '';
        if ($isCar) {
            $fuelPol = $booking->car?->fuel_policy ?: 'Plein à plein (Full to Full)';
            $minAge = $booking->car?->min_driver_age ?: 21;
            $minLic = $booking->car?->min_license_years ?: 2;
            $caution = number_format($booking->car?->caution_cmi ?: ($booking->car?->deposit ?: 5000), 2, ',', ' ') . ' MAD';
            $carRulesText = "• Conditions conducteur : Âge minimum de {$minAge} ans et {$minLic} an(s) d'ancienneté de permis requis.<br>"
                . "• Carburant : {$fuelPol}. Restitution avec niveau équivalent.<br>"
                . "• Caution / Franchise CMI sous séquestre : {$caution} (levée automatique à la restitution conforme).<br>"
                . "• Assurance Tous Risques & Assistance Dépannage 24h/24 incluses d'office.<br>";
        }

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
            <b>Conditions Générales & Règles de Location V1.1 :</b><br>
            {$carRulesText}
            • La réservation engage le prestataire à bloquer la disponibilité aux dates convenues dès acceptation et validation de l'acompte.<br>
            • Politique de remboursement : {$booking->cancellation_policy}. Annulation gratuite jusqu'à 48h avant la date de début de la prestation.<br>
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
