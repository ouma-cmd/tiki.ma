<?php

namespace App\Http\Controllers\Api;

use App\Models\Favorite;
use App\Models\Property;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class FavoriteController extends BaseApiController
{
    /**
     * Obtenir l'utilisateur connecté (via Sanctum, $request->user() ou en-tête d'identité)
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
     * Helper pour formater la liste unifiée des clés favoris pour le client
     */
    protected function formatFavoriteKeys(array $propertyIds, array $carIds): array
    {
        $keys = [];
        foreach ($propertyIds as $pid) {
            $keys[] = (int) $pid;
            $keys[] = (string) $pid;
            $keys[] = "prop-{$pid}";
            $keys[] = "property-{$pid}";
        }
        foreach ($carIds as $cid) {
            $keys[] = "car-{$cid}";
            $keys[] = "vehicle-{$cid}";
        }
        return array_values(array_unique($keys));
    }

    /**
     * Liste des favoris de l'utilisateur connecté avec relations complètes
     * GET /api/favorites OU GET /api/client/favorites
     */
    public function index(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json([
                'success' => true,
                'favorites' => [],
                'properties' => [],
                'cars' => [],
                'property_ids' => [],
                'car_ids' => [],
                'favorite_ids' => [],
                'total' => 0,
                'data' => [],
            ]);
        }

        $favorites = Favorite::where('user_id', $user->id)
            ->with([
                'property.host:id,name,avatar',
                'property.reviews',
                'car.user:id,name,avatar',
                'car.reviews',
            ])
            ->orderBy('id', 'desc')
            ->get();

        // Éliminer les enregistrements orphelins (biens ou voitures supprimés)
        $favorites = $favorites->filter(function ($fav) {
            return ($fav->property_id && $fav->property) || ($fav->car_id && $fav->car);
        })->values();

        $properties = $favorites->whereNotNull('property_id')->pluck('property')->filter()->values();
        $cars = $favorites->whereNotNull('car_id')->pluck('car')->filter()->values();

        $propertyIds = $favorites->whereNotNull('property_id')->pluck('property_id')->map(fn($id) => (int)$id)->values()->all();
        $carIds = $favorites->whereNotNull('car_id')->pluck('car_id')->map(fn($id) => (int)$id)->values()->all();

        $favoriteKeys = $this->formatFavoriteKeys($propertyIds, $carIds);

        return response()->json([
            'success' => true,
            'favorites' => $favorites,
            'properties' => $properties,
            'cars' => $cars,
            'property_ids' => $propertyIds,
            'car_ids' => $carIds,
            'favorite_ids' => $favoriteKeys,
            'total' => $favorites->count(),
            'data' => $favorites,
        ]);
    }

    /**
     * Ajouter ou retirer un favori (toggle)
     * POST /api/favorites/toggle OU POST /api/client/favorites/toggle
     * Prend : { type: 'property'|'car', id: 1 } OU { property_id: 1, car_id: null }
     */
    public function toggle(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Connexion requise : Veuillez vous connecter pour enregistrer dans vos favoris.',
            ], 401);
        }

        $type = $request->input('type');
        $id = $request->input('id');

        $propertyId = $request->input('property_id');
        $carId = $request->input('car_id');

        if ($type === 'property' || $type === 'prop') {
            $propertyId = $id;
        } elseif ($type === 'car' || $type === 'auto') {
            $carId = $id;
        }

        // Si string préfixée "car-1" ou "prop-2"
        if (is_string($id) && str_starts_with($id, 'car-')) {
            $carId = (int) substr($id, 4);
            $type = 'car';
        } elseif (is_string($id) && str_starts_with($id, 'prop-')) {
            $propertyId = (int) substr($id, 5);
            $type = 'property';
        }

        if (!$propertyId && !$carId) {
            return response()->json([
                'success' => false,
                'message' => 'Veuillez spécifier un type (property|car) et un identifiant valide.',
            ], 422);
        }

        $query = Favorite::where('user_id', $user->id);
        if ($propertyId) {
            $query->where(function ($q) use ($propertyId) {
                $q->where('property_id', $propertyId)
                  ->orWhere(function ($sub) use ($propertyId) {
                      $sub->where('favoritable_type', 'property')->where('favoritable_id', $propertyId);
                  });
            });
        }
        if ($carId) {
            $query->where(function ($q) use ($carId) {
                $q->where('car_id', $carId)
                  ->orWhere(function ($sub) use ($carId) {
                      $sub->where('favoritable_type', 'car')->where('favoritable_id', $carId);
                  });
            });
        }

        $existing = $query->first();

        if ($existing) {
            $existing->delete();
            $isFavorite = false;
            $message = 'Retiré de vos favoris';
        } else {
            Favorite::create([
                'user_id' => $user->id,
                'property_id' => $propertyId,
                'car_id' => $carId,
                'favoritable_type' => $propertyId ? 'property' : 'car',
                'favoritable_id' => $propertyId ?: $carId,
            ]);
            $isFavorite = true;
            $message = 'Enregistré dans vos favoris !';
        }

        // Récupérer la liste mise à jour des favoris de cet utilisateur
        $userFavorites = Favorite::where('user_id', $user->id)->get();
        $propertyIds = $userFavorites->pluck('property_id')->filter()->map(fn($v) => (int)$v)->values()->all();
        $carIds = $userFavorites->pluck('car_id')->filter()->map(fn($v) => (int)$v)->values()->all();
        $favoriteKeys = $this->formatFavoriteKeys($propertyIds, $carIds);

        return response()->json([
            'success' => true,
            'is_favorite' => $isFavorite,
            'message' => $message,
            'property_id' => $propertyId ? (int)$propertyId : null,
            'car_id' => $carId ? (int)$carId : null,
            'property_ids' => $propertyIds,
            'car_ids' => $carIds,
            'favorite_ids' => $favoriteKeys,
            'total' => $userFavorites->count(),
        ]);
    }

    /**
     * Vérifier si un bien ou véhicule est dans les favoris
     * GET /api/favorites/check
     */
    public function check(Request $request): JsonResponse
    {
        $user = $this->getAuthUser($request);
        if (!$user) {
            return response()->json([
                'success' => true,
                'is_favorite' => false,
            ]);
        }

        $propertyId = $request->query('property_id') ?: ($request->query('type') === 'property' ? $request->query('id') : null);
        $carId = $request->query('car_id') ?: ($request->query('type') === 'car' ? $request->query('id') : null);

        if (!$propertyId && !$carId) {
            return response()->json([
                'success' => true,
                'is_favorite' => false,
            ]);
        }

        $query = Favorite::where('user_id', $user->id);
        if ($propertyId) {
            $query->where('property_id', $propertyId);
        }
        if ($carId) {
            $query->where('car_id', $carId);
        }

        $isFavorite = $query->exists();

        return response()->json([
            'success' => true,
            'is_favorite' => $isFavorite,
            'property_id' => $propertyId ? (int) $propertyId : null,
            'car_id' => $carId ? (int) $carId : null,
        ]);
    }
}
