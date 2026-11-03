<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class BookingController extends BaseApiController
{
    /**
     * Liste des réservations
     * GET /api/bookings
     */
    public function index(Request $request): JsonResponse
    {
        $bookings = Booking::orderBy('created_at', 'desc')->get();
        return response()->json($bookings);
    }

    /**
     * Création d'une nouvelle réservation
     * POST /api/bookings
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'propertyId' => 'nullable|integer',
            'propertyName' => 'nullable|string',
            'carId' => 'nullable|integer',
            'carName' => 'nullable|string',
            'traveler' => 'required|array',
            'traveler.firstName' => 'required|string',
            'traveler.lastName' => 'required|string',
            'traveler.email' => 'required|email',
            'traveler.phone' => 'required|string',
            'pricing' => 'nullable|array',
            'arrivalDate' => 'nullable|string',
            'departureDate' => 'nullable|string',
            'nights' => 'nullable|integer',
            'guestsCount' => 'nullable|integer',
        ]);

        $reference = 'TK-' . strtoupper(Str::random(6));

        $total = 0;
        if (isset($validated['pricing']['total'])) {
            $total = (float) $validated['pricing']['total'];
        }

        $booking = Booking::create([
            'reference' => $reference,
            'user_id' => $request->user() ? $request->user()->id : null,
            'property_id' => $validated['propertyId'] ?? null,
            'property_name' => $validated['propertyName'] ?? null,
            'car_id' => $validated['carId'] ?? null,
            'car_name' => $validated['carName'] ?? null,
            'first_name' => $validated['traveler']['firstName'],
            'last_name' => $validated['traveler']['lastName'],
            'email' => $validated['traveler']['email'],
            'phone' => $validated['traveler']['phone'],
            'arrival_date' => $validated['arrivalDate'] ?? null,
            'departure_date' => $validated['departureDate'] ?? null,
            'nights' => $validated['nights'] ?? 1,
            'guests_count' => $validated['guestsCount'] ?? 1,
            'total_price' => $total,
            'pricing_details' => $validated['pricing'] ?? [],
            'status' => 'confirmed',
        ]);

        return response()->json([
            'success' => true,
            'reference' => $reference,
            'message' => 'Réservation confirmée avec succès',
            'data' => $booking,
        ], 201);
    }

    /**
     * Détails d'une réservation par sa référence ou ID
     * GET /api/bookings/{reference}
     */
    public function show($reference): JsonResponse
    {
        $booking = Booking::where('reference', $reference)
            ->orWhere('id', $reference)
            ->first();

        if (!$booking) {
            return $this->error("Réservation introuvable", 404);
        }

        return response()->json($booking);
    }

    /**
     * Mettre à jour le statut d'une réservation (ex: Valider la remise des clés)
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
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => 'Statut de la réservation mis à jour avec succès',
            'data' => $booking
        ]);
    }
}
