<?php

namespace App\Http\Controllers\Api;

use App\Models\Service;
use App\Models\Transfer;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ServiceController extends BaseApiController
{
    /**
     * Liste des prestations de conciergerie
     * GET /api/services
     */
    public function index(): JsonResponse
    {
        $services = Service::all();
        return response()->json($services);
    }

    /**
     * Réservation d'un transfert aéroport
     * POST /api/transfers
     */
    public function bookTransfer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'airport' => 'required|string',
            'flightNumber' => 'required|string',
            'dateTime' => 'required|string',
            'vehicleType' => 'nullable|string',
            'contactName' => 'nullable|string',
            'contactPhone' => 'nullable|string',
        ]);

        $transfer = Transfer::create([
            'airport' => $validated['airport'],
            'flight_number' => $validated['flightNumber'],
            'date_time' => date('Y-m-d H:i:s', strtotime($validated['dateTime'])),
            'vehicle_type' => $validated['vehicleType'] ?? 'Berline VIP',
            'contact_name' => $validated['contactName'] ?? null,
            'contact_phone' => $validated['contactPhone'] ?? null,
            'status' => 'confirmed',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Transfert réservé avec succès',
            'bookingId' => $transfer->id,
            'transfer' => $transfer,
        ], 201);
    }
}
