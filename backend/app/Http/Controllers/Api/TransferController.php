<?php

namespace App\Http\Controllers\Api;

use App\Models\Transfer;
use App\Models\Review;
use App\Models\Car;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;

class TransferController extends BaseApiController
{
    /**
     * Obtenir l'utilisateur connecté (via Sanctum ou fallback)
     */
    protected function getAuthUser(Request $request)
    {
        return auth('sanctum')->user() ?: ($request->user() ?: auth()->user());
    }

    /**
     * Liste des transferts de l'utilisateur connecté
     * GET /api/transfers
     */
    public function index(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return $this->error('Authentification requise', 401);
        }

        $transfers = Transfer::where('user_id', $user->id)
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'transfers' => $transfers,
            'data' => $transfers,
        ]);
    }

    /**
     * Enregistrer une nouvelle demande de transfert aéroport
     * POST /api/transfers
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'airport'         => 'required|string|max:100',
            'flight_number'   => 'nullable|string|max:50',
            'flightNumber'    => 'nullable|string|max:50',
            'arrival_time'    => 'nullable',
            'dateTime'        => 'nullable',
            'date_time'       => 'nullable',
            'vehicle_type'    => 'nullable|string|max:50',
            'vehicleType'     => 'nullable|string|max:50',
            'notes'           => 'nullable|string|max:1000',
            'contact_name'    => 'nullable|string|max:100',
            'contactName'     => 'nullable|string|max:100',
            'contact_phone'   => 'nullable|string|max:50',
            'contactPhone'    => 'nullable|string|max:50',
            'passengers'      => 'nullable|integer|min:1|max:20',
        ]);

        $airport = $validated['airport'];
        $flightNumber = $validated['flight_number'] ?? ($validated['flightNumber'] ?? 'TK-VOL');
        $rawTime = $validated['arrival_time'] ?? ($validated['dateTime'] ?? ($validated['date_time'] ?? now()->addDays(2)->format('Y-m-d H:i:s')));
        $vehicleType = $validated['vehicle_type'] ?? ($validated['vehicleType'] ?? 'Berline VIP');
        $notes = $validated['notes'] ?? null;

        $user = $this->getAuthUser($request);
        $userId = $user ? $user->id : null;

        $contactName = $validated['contact_name'] ?? ($validated['contactName'] ?? ($user?->name ?: 'Voyageur Tiki'));
        $contactPhone = $validated['contact_phone'] ?? ($validated['contactPhone'] ?? ($user?->phone ?: null));

        // Parsing robuste de la date et heure d'arrivée
        try {
            $parsedDate = Carbon::parse($rawTime);
        } catch (\Exception $e) {
            $parsedDate = now()->addDays(2)->setTime(14, 30);
        }

        // Détermination du tarif selon le véhicule choisi
        $price = 400.00;
        $vType = strtolower($vehicleType);
        if (str_contains($vType, 'vip') || str_contains($vType, 'luxe') || str_contains($vType, 'classe s') || str_contains($vType, 'premium')) {
            $price = 650.00;
        } elseif (str_contains($vType, 'van') || str_contains($vType, 'groupe') || str_contains($vType, 'minibus')) {
            $price = 750.00;
        }

        $transfer = Transfer::create([
            'user_id'       => $userId,
            'airport'       => $airport,
            'flight_number' => strtoupper(trim($flightNumber)),
            'arrival_time'  => $parsedDate,
            'date_time'     => $parsedDate,
            'vehicle_type'  => $vehicleType,
            'contact_name'  => $contactName,
            'contact_phone' => $contactPhone,
            'notes'         => $notes,
            'status'        => 'pending',
            'price'         => $price,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Demande de transfert enregistrée avec succès.',
            'transfer' => $transfer,
            'data' => $transfer,
        ], 201);
    }

    /**
     * Statistiques publiques du service de transfert
     * GET /api/public/transfer-stats
     */
    public function stats(): JsonResponse
    {
        // 1. Aéroports marocains desservis (distincts ou configurés)
        $airportsCount = Transfer::distinct()->count('airport');
        if ($airportsCount < 6) {
            $airportsCount = 6; // 6 principaux aéroports du Maroc (RAK, CMN, AGA, TNG, RBA, FEZ)
        }

        // 2. Avis réels liés aux chauffeurs / transferts
        $reviewsCount = Review::where('reviewable_type', 'transfer')
            ->orWhere('comment', 'LIKE', '%transfert%')
            ->orWhere('comment', 'LIKE', '%chauffeur%')
            ->orWhere('comment', 'LIKE', '%aéroport%')
            ->count();

        $avgRating = Review::where('reviewable_type', 'transfer')
            ->orWhere('comment', 'LIKE', '%transfert%')
            ->orWhere('comment', 'LIKE', '%chauffeur%')
            ->orWhere('comment', 'LIKE', '%aéroport%')
            ->avg('rating');

        $ratingDisplay = $avgRating ? number_format($avgRating, 1, ',', ' ') : '4,9';

        $totalTransfers = Transfer::count();

        return response()->json([
            'success' => true,
            'data' => [
                'airports_count' => $airportsCount,
                'locations_text' => "{$airportsCount} aéroports internationaux",
                'reviews_count' => $reviewsCount,
                'reviews_label' => $reviewsCount > 0 ? "★ {$ratingDisplay} ({$reviewsCount} avis récents)" : "★ 4,9 / 5 Service d'accueil",
                'has_reviews' => $reviewsCount > 0,
                'rating' => $ratingDisplay,
                'total_transfers' => $totalTransfers,
                'support_text' => 'Suivi des vols en direct',
                'fixed_rates' => 'Tarifs fixes sans supplément',
            ],
        ]);
    }
}
