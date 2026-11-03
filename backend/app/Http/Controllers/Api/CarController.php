<?php

namespace App\Http\Controllers\Api;

use App\Models\Car;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CarController extends BaseApiController
{
    /**
     * Liste filtrée de tous les véhicules
     * GET /api/cars
     */
    public function index(Request $request): JsonResponse
    {
        $query = Car::query();

        // 1. Filtre par catégorie
        if ($request->filled('category') && $request->category !== 'Toutes catégories') {
            $cat = $request->category;
            $query->whereJsonContains('categories', $cat);
        }

        // 2. Filtre par agence ou aéroport
        if ($request->filled('agency') && $request->agency !== 'Toutes les agences') {
            $ag = $request->agency;
            $query->whereJsonContains('agencies', $ag);
        }

        // 3. Filtre par type
        if ($request->filled('type') && $request->type !== 'Tous les types') {
            $type = $request->type;
            $query->where(function ($q) use ($type) {
                $q->whereJsonContains('categories', $type)
                  ->orWhere('specs', 'like', "%{$type}%");
            });
        }

        // 4. Véhicules disponibles uniquement
        if ($request->boolean('onlyAvailable')) {
            $query->where('status', 'Disponible');
        }

        $cars = $query->get();

        return response()->json($cars);
    }

    /**
     * Détails d'un véhicule par son ID
     * GET /api/cars/{id}
     */
    public function show($id): JsonResponse
    {
        $car = Car::find($id);

        if (!$car) {
            return $this->error("Véhicule introuvable avec l'identifiant {$id}", 404);
        }

        return response()->json($car);
    }

    /**
     * Ajouter un nouveau véhicule à la flotte
     * POST /api/cars
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'category' => 'nullable|string',
            'categories' => 'nullable|array',
            'plate' => 'nullable|string|max:50',
            'pricePerDay' => 'required|numeric|min:50',
            'deposit' => 'nullable|numeric|min:0',
            'transmission' => 'nullable|string|max:100',
            'seats' => 'nullable|integer|min:1|max:20',
            'doors' => 'nullable|integer|min:2|max:8',
            'luggage' => 'nullable|string|max:100',
            'consumption' => 'nullable|string|max:100',
            'fuel' => 'nullable|string|max:100',
            'driver' => 'nullable|string|max:120',
            'photo' => 'nullable|string',
            'photo2' => 'nullable|string',
            'photos' => 'nullable|array',
            'status' => 'nullable|string|max:50',
            'tag' => 'nullable|string|max:80',
            'specs' => 'nullable|string|max:200',
            'agencies' => 'nullable|array',
            'features' => 'nullable|array',
            'description' => 'nullable|string',
            'tier_price_1_3' => 'nullable|numeric',
            'tier_price_4_7' => 'nullable|numeric',
            'tier_price_8_plus' => 'nullable|numeric',
        ]);

        $categories = $validated['categories'] ?? [];
        if (!empty($validated['category']) && !in_array($validated['category'], $categories)) {
            $categories[] = $validated['category'];
        }
        if (empty($categories)) {
            $categories = ['SUV & 4x4', 'Luxe & Premium'];
        }

        // Construction des photos réelles
        $photos = $validated['photos'] ?? [];
        if (!empty($validated['photo'])) {
            $photos[] = [
                'url' => $validated['photo'],
                'title' => ($validated['brand'] ?? '') . ' ' . ($validated['model'] ?? '') . ' — Vue principale',
                'caption' => 'Véhicule de la flotte Tiki Mobility',
            ];
        }
        if (!empty($validated['photo2'])) {
            $photos[] = [
                'url' => $validated['photo2'],
                'title' => ($validated['brand'] ?? '') . ' ' . ($validated['model'] ?? '') . ' — Intérieur / Détail',
                'caption' => 'Confort et finitions haut de gamme',
            ];
        }

        $transmission = $validated['transmission'] ?? 'Automatique';
        $seats = (int)($validated['seats'] ?? 5);
        $fuel = $validated['fuel'] ?? 'Diesel';

        $specs = $validated['specs'] ?? ("{$transmission} · {$seats} places · {$fuel}");
        $price = (float)$validated['pricePerDay'];
        $deposit = isset($validated['deposit']) ? (float)$validated['deposit'] : 5000;

        $car = Car::create([
            'brand' => $validated['brand'],
            'model' => $validated['model'],
            'specs' => $specs,
            'pricePerDay' => $price,
            'deposit' => $deposit,
            'tag' => $validated['tag'] ?? 'Disponible',
            'icon' => 'car',
            'categories' => $categories,
            'agencies' => !empty($validated['agencies']) ? $validated['agencies'] : [
                'Aéroport Casablanca Mohammed V (CMN)',
                'Aéroport Marrakech Menara (RAK)',
                'Aéroport Tanger Ibn Battouta (TNG)',
                'Centre-ville Rabat Agdal',
            ],
            'transmission' => $transmission,
            'fuel' => $fuel,
            'seats' => $seats,
            'doors' => (int)($validated['doors'] ?? 5),
            'luggage' => $validated['luggage'] ?? '3 valises',
            'consumption' => $validated['consumption'] ?? '6.2 L / 100 km',
            'rating' => 4.95,
            'reviewsCount' => 0,
            'description' => $validated['description'] ?? "Magnifique {$validated['brand']} {$validated['model']} disponible à la location sur Tiki.ma avec assistance 24/7.",
            'features' => !empty($validated['features']) ? $validated['features'] : [
                'Climatisation automatique',
                'GPS & Navigation',
                'Apple CarPlay & Android Auto',
                'Caméra de recul',
                'Régulateur de vitesse',
            ],
            'photos' => $photos,
            'plate' => $validated['plate'] ?? (rand(10, 80) . '-A-' . rand(10000, 99999)),
            'driver' => $validated['driver'] ?? 'Sans chauffeur (Location libre)',
            'status' => $validated['status'] ?? 'Disponible',
            'tier_price_1_3' => isset($validated['tier_price_1_3']) ? (float)$validated['tier_price_1_3'] : round($price * 1.1),
            'tier_price_4_7' => isset($validated['tier_price_4_7']) ? (float)$validated['tier_price_4_7'] : round($price),
            'tier_price_8_plus' => isset($validated['tier_price_8_plus']) ? (float)$validated['tier_price_8_plus'] : round($price * 0.9),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Véhicule ajouté avec succès à la flotte',
            'data' => $car,
        ], 201);
    }

    /**
     * Liste des catégories de véhicules
     * GET /api/cars/categories
     */
    public function categories(): JsonResponse
    {
        $categories = [
            'Toutes catégories',
            'Économique',
            'Luxe & Premium',
            'SUV & 4x4',
            'Sport',
            'Électrique',
            'Familial',
            'Avec chauffeur',
        ];

        return response()->json($categories);
    }

    /**
     * Avis d'un véhicule
     * GET /api/cars/{id}/reviews
     */
    public function reviews($id): JsonResponse
    {
        $car = Car::find($id);

        if (!$car) {
            return $this->error("Véhicule introuvable", 404);
        }

        $reviews = $car->reviews;

        if ($reviews->isEmpty()) {
            return response()->json([
                ['label' => 'Propreté & État', 'score' => 99],
                ['label' => 'Confort & Conduite', 'score' => 98],
                ['label' => 'Ponctualité livraison', 'score' => 100],
                ['label' => 'Rapport qualité/prix', 'score' => 96],
            ]);
        }

        return response()->json($reviews);
    }

    /**
     * Mise à jour d'un véhicule (utilisé par VehicleEditModal.jsx)
     * PUT /api/cars/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $car = Car::find($id);

        if (!$car) {
            return $this->error("Véhicule introuvable", 404);
        }

        $validated = $request->validate([
            'brand' => 'nullable|string',
            'model' => 'nullable|string',
            'category' => 'nullable|string',
            'plate' => 'nullable|string',
            'pricePerDay' => 'nullable|numeric',
            'driver' => 'nullable|string',
            'status' => 'nullable|string|in:Disponible,En mission,En révision',
            'tier_price_1_3' => 'nullable|numeric',
            'tier_price_4_7' => 'nullable|numeric',
            'tier_price_8_plus' => 'nullable|numeric',
        ]);

        $car->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Fiche véhicule mise à jour avec succès',
            'data' => $car,
        ]);
    }

    /**
     * Supprimer un véhicule de la flotte
     * DELETE /api/cars/{id}
     */
    public function destroy($id): JsonResponse
    {
        $car = Car::find($id);

        if (!$car) {
            return $this->error("Véhicule introuvable", 404);
        }

        $car->delete();

        return response()->json([
            'success' => true,
            'message' => 'Véhicule retiré de la flotte avec succès',
        ]);
    }
}
