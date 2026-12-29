<?php

namespace App\Http\Controllers\Api;

use App\Models\Property;
use App\Models\Booking;
use App\Models\Review;
use App\Services\GeoCoordinateService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PropertyController extends BaseApiController
{
    /**
     * Liste filtrée de tous les hébergements
     * GET /api/properties
     */
    public function index(Request $request): JsonResponse
    {
        $query = Property::query();

        // Sélection optimisée des colonnes nécessaires pour la grille catalogue (< 30ms)
        $columns = [
            'id', 'user_id', 'host_id', 'name', 'title', 'type',
            'status', 'city', 'price', 'rating', 'reviewsCount',
            'bedrooms', 'beds', 'bathrooms', 'guests',
            'latitude', 'longitude', 'image', 'images', 'tag'
        ];
        $query->select($columns);

        // Exclusion stricte du catalogue public des annonces non validées (en attente, rejetées ou hors ligne)
        $query->where(function ($q) {
            $q->whereNull('status')
              ->orWhereNotIn(DB::raw('LOWER(TRIM(status))'), [
                  'pending', 'en_attente', 'attente', 'en attente', 'en attente de validation',
                  'pending_approval', 'rejected', 'rejetee', 'rejetée', 'rejeté',
                  'refused', 'refuse', 'inactive', 'draft'
              ]);
        });
        if (\Illuminate\Support\Facades\Schema::hasColumn('properties', 'moderation_status')) {
            $query->where(function ($q) {
                $q->whereNull('moderation_status')
                  ->orWhereNotIn(DB::raw('LOWER(TRIM(moderation_status))'), ['pending', 'en_attente', 'rejected', 'rejetee', 'rejeté']);
            });
        }
        if (\Illuminate\Support\Facades\Schema::hasColumn('properties', 'is_online')) {
            $query->where(function ($q) {
                $q->whereNull('is_online')
                  ->orWhere('is_online', true);
            });
        }

        // 1. Filtre par type (Riad, Villa, Appartement)
        if ($request->filled('type') && $request->type !== 'Tout') {
            $query->where('type', $request->type);
        }

        // 2. Filtre par ville (normalisation Tanger / Tanja Balia, etc.)
        if ($request->filled('city')) {
            $citySearch = trim((string) $request->city);
            $cityNormalized = preg_replace('/\btanja\b/i', 'Tanger', $citySearch);
            $cityTanja = preg_replace('/\btanger\b/i', 'Tanja', $citySearch);
            $query->where(function ($q) use ($citySearch, $cityNormalized, $cityTanja) {
                $q->where('city', 'like', "%{$citySearch}%")
                  ->orWhere('city', 'like', "%{$cityNormalized}%")
                  ->orWhere('city', 'like', "%{$cityTanja}%")
                  ->orWhere('name', 'like', "%{$citySearch}%")
                  ->orWhere('title', 'like', "%{$citySearch}%");
            });
        }

        // 3. Filtre par fourchette de prix (MAD)
        $minPrice = $request->input('minPrice', $request->input('min_price'));
        $maxPrice = $request->input('maxPrice', $request->input('max_price'));
        if ($minPrice !== null && $minPrice !== '') {
            $query->where('price', '>=', (float) $minPrice);
        }
        if ($maxPrice !== null && $maxPrice !== '') {
            $query->where('price', '<=', (float) $maxPrice);
        }

        // 4. Filtre par capacité de voyageurs
        $guests = $request->input('guests', $request->input('max_guests'));
        if ($guests !== null && $guests !== '') {
            $query->where('guests', '>=', (int) $guests);
        }

        // Filtre par disponibilité et dates (exclusion des logements réservés ou bloqués)
        $startDate = $request->input('start_date', $request->input('arrival_date', $request->input('checkin')));
        $endDate = $request->input('end_date', $request->input('departure_date', $request->input('checkout')));
        if (!empty($startDate) && !empty($endDate)) {
            $query->whereDoesntHave('bookings', function ($b) use ($startDate, $endDate) {
                $b->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'completed', 'in_progress'])
                  ->where('arrival_date', '<', $endDate)
                  ->where('departure_date', '>', $startDate);
            });

            $query->whereNotExists(function ($sub) use ($startDate, $endDate) {
                $sub->select(DB::raw(1))
                    ->from('property_availabilities')
                    ->whereColumn('property_availabilities.property_id', 'properties.id')
                    ->where('property_availabilities.status', 'blocked')
                    ->where('property_availabilities.start_date', '<=', $endDate)
                    ->where('property_availabilities.end_date', '>=', $startDate);
            });
        }

        // 5. Recherche textuelle globale (nom, titre, ville, type, alias Tanja/Tanger)
        $search = $request->input('search', $request->input('q'));
        if (!empty($search)) {
            $s = trim($search);
            $sTanger = preg_replace('/\btanja\b/i', 'Tanger', $s);
            $sTanja = preg_replace('/\btanger\b/i', 'Tanja', $s);
            $query->where(function ($q) use ($s, $sTanger, $sTanja) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('title', 'like', "%{$s}%")
                  ->orWhere('city', 'like', "%{$s}%")
                  ->orWhere('city', 'like', "%{$sTanger}%")
                  ->orWhere('city', 'like', "%{$sTanja}%")
                  ->orWhere('type', 'like', "%{$s}%");
            });
        }

        // 6. Tri
        if ($request->sortBy === '1' || $request->sort_by === 'price_asc') {
            $query->orderBy('price', 'asc');
        } elseif ($request->sortBy === '2' || $request->sort_by === 'rating_desc') {
            $query->orderBy('rating', 'desc');
        } else {
            $query->orderBy('created_at', 'desc')->orderBy('id', 'desc');
        }

        $properties = $query->get()->map(function (Property $property) {
            $resolved = GeoCoordinateService::resolveForProperty($property);
            $property->latitude = $resolved['latitude'];
            $property->longitude = $resolved['longitude'];
            $property->setAttribute('coordinates_source', $resolved['source']);
            if (!empty($resolved['neighborhood'])) {
                $property->setAttribute('neighborhood', $resolved['neighborhood']);
                $property->setAttribute('quartier', $resolved['neighborhood']);
            }
            return $property;
        });

        $properties = GeoCoordinateService::deduplicateCoordinates($properties);

        if ($request->boolean('with_map_meta') || $request->boolean('include_map_meta')) {
            $bounds = GeoCoordinateService::computeMapBounds($properties);
            return response()->json([
                'properties' => $properties->values(),
                'center' => $bounds['center'],
                'map_bounds' => $bounds['map_bounds'],
            ]);
        }

        // Renvoyer directement le tableau pour matcher l'interface React Axios
        return response()->json($properties);
    }

    /**
     * Détails d'un hébergement par son ID
     * GET /api/properties/{id}
     */
    public function show($id): JsonResponse
    {
        $property = Property::with([
            'host:id,name,email,avatar,company_name,created_at',
            'reviews',
            'priceRule',
        ])
        ->withAvg('reviews', 'rating')
        ->withCount('reviews')
        ->find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable avec l'identifiant {$id}", 404);
        }

        if ($property->reviews_count > 0 && $property->reviews_avg_rating) {
            $property->rating = round((float) $property->reviews_avg_rating, 2);
            $property->reviewsCount = $property->reviews_count;
        }

        $resolved = GeoCoordinateService::resolveForProperty($property);
        $property->latitude = $resolved['latitude'];
        $property->longitude = $resolved['longitude'];
        $property->setAttribute('coordinates_source', $resolved['source']);
        if (!empty($resolved['neighborhood'])) {
            $property->setAttribute('neighborhood', $resolved['neighborhood']);
            $property->setAttribute('quartier', $resolved['neighborhood']);
        }

        return response()->json($property);
    }

    /**
     * Liste des hébergements appartenant à l'hôte connecté
     * GET /api/immo/my-properties
     */
    public function myProperties(Request $request): JsonResponse
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && $request->header('X-User-Id')) {
            $user = \App\Models\User::find($request->header('X-User-Id'));
        }
        if (!$user && $request->header('X-User-Email')) {
            $user = \App\Models\User::where('email', strtolower(trim($request->header('X-User-Email'))))->first();
        }

        if (!$user) {
            return response()->json([], 401);
        }

        $properties = Property::with([
            'host:id,name,email,avatar,company_name,created_at',
            'reviews',
        ])
        ->withAvg('reviews', 'rating')
        ->withCount('reviews')
        ->where(function ($q) use ($user) {
            $q->where('host_id', $user->id)->orWhere('user_id', $user->id);
        })
        ->orderBy('id', 'desc')
        ->get();

        $properties = $properties->map(function ($p) {
            if ($p->reviews_count > 0 && $p->reviews_avg_rating) {
                $p->rating = round((float) $p->reviews_avg_rating, 2);
                $p->reviewsCount = $p->reviews_count;
            }
            return $p;
        });

        return response()->json($properties);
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

        $reviews = Review::where('property_id', $property->id)
            ->orWhere(function ($q) use ($property) {
                $q->where('reviewable_type', 'property')
                  ->where('reviewable_id', $property->id);
            })
            ->with('user:id,name,avatar')
            ->orderBy('id', 'desc')
            ->get();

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

        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && $request->header('X-User-Id')) {
            $user = \App\Models\User::find($request->header('X-User-Id'));
        }
        if (!$user && $request->header('X-User-Email')) {
            $user = \App\Models\User::where('email', strtolower(trim($request->header('X-User-Email'))))->first();
        }
        if (!$user) {
            return $this->error("Non authentifié : veuillez vous connecter pour publier un bien.", 401);
        }
        $hostId = $user->id;

        $property = Property::create([
            'name' => $name,
            'title' => $name,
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
            'status' => 'pending',
            'moderation_status' => 'pending',
            'is_online' => false,
            'image' => $image,
            'gallery' => $gallery,
            'latitude' => $latitude,
            'longitude' => $longitude,
            'host_id' => $hostId,
            'user_id' => $hostId,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Hébergement créé avec succès et soumis à la modération Tiki',
            'data' => $property,
        ], 201);
    }

    /**
     * Mettre à jour un hébergement
     * PUT /api/properties/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && $request->header('X-User-Id')) {
            $user = \App\Models\User::find($request->header('X-User-Id'));
        }
        if (!$user) {
            return $this->error("Non authentifié.", 401);
        }

        $property = Property::find($id) ?? Property::where('name', $id)->first();

        if (!$property) {
            return $this->error("Hébergement introuvable", 404);
        }

        if ($property->host_id != $user->id && $property->user_id != $user->id && !in_array($user->role, ['admin', 'super_admin', 'superadmin'])) {
            return $this->error("Accès refusé : vous n'êtes pas le propriétaire de ce bien.", 403);
        }

        $data = $request->all();
        if ($request->has('title') || $request->has('name')) {
            $val = trim($request->input('title') ?: $request->input('name'));
            $data['name'] = $val;
            $data['title'] = $val;
        }
        if ($request->has('price')) {
            $data['price'] = (float)$request->input('price');
        } elseif ($request->has('price_per_night')) {
            $data['price'] = (float)$request->input('price_per_night');
        }

        $property->update($data);

        if (isset($data['price'])) {
            \Illuminate\Support\Facades\DB::table('property_price_rules')->where('property_id', $property->id)->update([
                'base_price' => $data['price'],
                'updated_at' => \Illuminate\Support\Carbon::now(),
            ]);
            if (\Illuminate\Support\Facades\Schema::hasTable('price_rules')) {
                \Illuminate\Support\Facades\DB::table('price_rules')->where('property_id', $property->id)->update([
                    'base_price' => $data['price'],
                    'updated_at' => \Illuminate\Support\Carbon::now(),
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Hébergement mis à jour avec succès',
            'data' => $property,
            'property' => $property,
        ]);
    }

    /**
     * Supprimer un hébergement
     * DELETE /api/properties/{id}
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && $request->header('X-User-Id')) {
            $user = \App\Models\User::find($request->header('X-User-Id'));
        }
        if (!$user) {
            return $this->error("Non authentifié.", 401);
        }

        $property = Property::find($id);

        if (!$property) {
            return $this->error("Hébergement introuvable", 404);
        }

        if ($property->host_id != $user->id && $property->user_id != $user->id && !in_array($user->role, ['admin', 'super_admin', 'superadmin'])) {
            return $this->error("Accès refusé : vous n'êtes pas le propriétaire de ce bien.", 403);
        }

        $property->delete();

        return response()->json([
            'success' => true,
            'message' => 'Hébergement supprimé avec succès',
        ]);
    }

    /**
     * Nombre réel de logements par ville depuis MySQL
     * GET /api/properties/cities-count
     */
    public function citiesCount(): JsonResponse
    {
        $counts = Property::groupBy('city')
            ->whereNotNull('city')
            ->selectRaw('city, count(*) as count')
            ->pluck('count', 'city');

        return response()->json($counts);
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
