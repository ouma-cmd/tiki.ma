<?php

namespace App\Http\Controllers\Api;

use App\Models\Property;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class PropertyController extends BaseApiController
{
    /**
     * Liste filtrée de tous les hébergements
     * GET /api/properties
     */
    public function index(Request $request): JsonResponse
    {
        $query = Property::query();

        // 1. Filtre par type (Riad, Villa, Appartement)
        if ($request->filled('type') && $request->type !== 'Tout') {
            $query->where('type', $request->type);
        }

        // 2. Filtre par ville (Marrakech, Casablanca, etc.)
        if ($request->filled('city')) {
            $query->where('city', 'like', '%' . $request->city . '%');
        }

        // 3. Filtre par fourchette de prix (MAD)
        if ($request->filled('minPrice')) {
            $query->where('price', '>=', (float) $request->minPrice);
        }
        if ($request->filled('maxPrice')) {
            $query->where('price', '<=', (float) $request->maxPrice);
        }

        // 4. Filtre par capacité de voyageurs
        if ($request->filled('guests')) {
            $query->where('guests', '>=', (int) $request->guests);
        }

        // 5. Recherche textuelle globale (nom, ville, type)
        if ($request->filled('search')) {
            $s = trim($request->search);
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('city', 'like', "%{$s}%")
                  ->orWhere('type', 'like', "%{$s}%");
            });
        }

        // 6. Tri (Par défaut: plus récents / ID décroissant pour voir les nouveaux logements créés immédiatement)
        if ($request->sortBy === '1') {
            $query->orderBy('price', 'asc');
        } elseif ($request->sortBy === '2') {
            $query->orderBy('rating', 'desc');
        } else {
            $query->orderBy('id', 'desc');
        }

        $properties = $query->get();

        // Renvoyer directement le tableau pour matcher l'interface React Axios
        return response()->json($properties);
    }

    /**
     * Détails d'un hébergement par son ID
     * GET /api/properties/{id}
     */
    public function show($id): JsonResponse
    {
        $property = Property::find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable avec l'identifiant {$id}", 404);
        }

        return response()->json($property);
    }

    /**
     * Avis d'un hébergement
     * GET /api/properties/{id}/reviews
     */
    public function reviews($id): JsonResponse
    {
        $property = Property::find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable", 404);
        }

        $reviews = $property->reviews;

        // Si aucun avis en base, renvoyer les critères standards
        if ($reviews->isEmpty()) {
            return response()->json([
                ['label' => 'Propreté', 'score' => 98],
                ['label' => 'Emplacement', 'score' => 96],
                ['label' => 'Communication', 'score' => 99],
                ['label' => 'Rapport qualité/prix', 'score' => 94],
            ]);
        }

        return response()->json($reviews);
    }

    /**
     * Ajouter un nouvel hébergement (utilisé par ImmoDashboard)
     * POST /api/properties
     */
    public function store(Request $request): JsonResponse
    {
        $name = trim($request->input('name', $request->input('title', '')));
        if (empty($name)) {
            return $this->error("Le nom du logement est obligatoire.", 422);
        }

        $type = $request->input('type', 'Riad');
        $city = $request->input('city', 'Marrakech');
        $price = (float) $request->input('price', 1500);
        $bedrooms = (int) $request->input('bedrooms', 3);
        $bathrooms = (int) $request->input('bathrooms', 2);
        $guests = (int) $request->input('guests', $request->input('max_guests', 6));
        $tag = $request->input('tag', 'Nouveau');

        $amenities = $request->input('amenities');
        if (is_string($amenities)) {
            $decoded = json_decode($amenities, true);
            $amenities = is_array($decoded) ? $decoded : array_map('trim', explode(',', $amenities));
        }
        if (!is_array($amenities) || empty($amenities)) {
            $amenities = ['Wifi inclus', 'Climatisation', 'Terrasse'];
        }

        $defaultImages = [
            'Riad' => 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
            'Villa' => 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
            'Appartement' => 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
            'Penthouse' => 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
        ];

        $image = $request->input('image') ?: ($defaultImages[$type] ?? $defaultImages['Riad']);

        $gallery = $request->input('gallery');
        if (!is_array($gallery) || empty($gallery)) {
            $gallery = [$image];
        }

        $cityCoords = [
            'Marrakech' => [31.6295, -7.9811],
            'Casablanca' => [33.5731, -7.5898],
            'Agadir' => [30.4278, -9.5981],
            'Tanger' => [35.7595, -5.8340],
            'Fès' => [34.0181, -5.0078],
            'Essaouira' => [31.5085, -9.7595],
            'Rabat' => [34.0209, -6.8416],
        ];

        $coords = $cityCoords[$city] ?? [31.6295, -7.9811];
        $latitude = (float) $request->input('latitude', $coords[0]);
        $longitude = (float) $request->input('longitude', $coords[1]);

        $hostId = $request->user()?->id;

        $property = Property::create([
            'name' => $name,
            'type' => $type,
            'city' => $city,
            'price' => $price,
            'rating' => 5.0,
            'bedrooms' => $bedrooms,
            'bathrooms' => $bathrooms,
            'guests' => $guests,
            'amenities' => $amenities,
            'tag' => $tag,
            'reviewsCount' => 0,
            'image' => $image,
            'gallery' => $gallery,
            'latitude' => $latitude,
            'longitude' => $longitude,
            'host_id' => $hostId,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Hébergement créé et publié avec succès',
            'data' => $property,
        ], 201);
    }

    /**
     * Mettre à jour un hébergement
     * PUT /api/properties/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $property = Property::find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable", 404);
        }

        $property->update($request->all());

        return response()->json([
            'success' => true,
            'message' => 'Hébergement mis à jour avec succès',
            'data' => $property,
        ]);
    }

    /**
     * Supprimer un hébergement
     * DELETE /api/properties/{id}
     */
    public function destroy($id): JsonResponse
    {
        $property = Property::find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable", 404);
        }

        $property->delete();

        return response()->json([
            'success' => true,
            'message' => 'Hébergement supprimé avec succès',
        ]);
    }

    /**
     * Planning de disponibilité et réservations d'un logement
     * GET /api/properties/{id}/calendar
     */
    public function calendar($id): JsonResponse
    {
        $property = Property::find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable avec l'identifiant {$id}", 404);
        }

        // Récupérer les réservations pour ce logement
        $bookings = Booking::with('user')
            ->where('property_id', $id)
            ->whereIn('status', ['confirmed', 'in_progress', 'pending', 'completed'])
            ->orderBy('arrival_date', 'asc')
            ->get();

        $statusFrMap = [
            'confirmed' => 'Confirmé',
            'in_progress' => 'En cours',
            'pending' => 'En attente',
            'completed' => 'Terminé',
            'cancelled' => 'Annulé',
        ];

        $tagMap = [
            'confirmed' => 'g',
            'in_progress' => 'b',
            'pending' => 'a',
            'completed' => 'g',
            'cancelled' => 'rd',
        ];

        $reservations = $bookings->map(function ($b) use ($statusFrMap, $tagMap) {
            $guestName = trim(($b->first_name ?? '') . ' ' . ($b->last_name ?? ''));
            if (empty($guestName) && $b->user) {
                $guestName = $b->user->name;
            }

            return [
                'id' => $b->id,
                'reference' => $b->reference ?? ('TK-PROP-' . $b->id),
                'guest' => $guestName ?: 'Voyageur vérifié',
                'email' => $b->email ?? $b->user?->email ?? '',
                'phone' => $b->phone ?? '',
                'arrival_date' => $b->arrival_date ? $b->arrival_date->format('Y-m-d') : null,
                'departure_date' => $b->departure_date ? $b->departure_date->format('Y-m-d') : null,
                'nights' => (int) $b->nights,
                'guests_count' => (int) $b->guests_count,
                'total_price' => (float) $b->total_price,
                'status' => $statusFrMap[$b->status] ?? ucfirst($b->status),
                'statusTag' => $tagMap[$b->status] ?? 'g',
                'raw_status' => $b->status,
            ];
        });

        // Extraire la liste des dates occupées (Y-m-d)
        $bookedDates = [];
        foreach ($bookings as $b) {
            if ($b->arrival_date && $b->departure_date) {
                $start = $b->arrival_date->copy();
                $end = $b->departure_date->copy();
                while ($start < $end) {
                    $bookedDates[] = $start->format('Y-m-d');
                    $start->addDay();
                }
            }
        }
        $bookedDates = array_values(array_unique($bookedDates));

        return response()->json([
            'success' => true,
            'property' => [
                'id' => $property->id,
                'name' => $property->name,
                'city' => $property->city,
                'type' => $property->type,
                'price' => (float) $property->price,
                'image' => $property->image,
            ],
            'reservations' => $reservations,
            'booked_dates' => $bookedDates,
        ]);
    }
}
