<?php

namespace App\Http\Controllers\Api;

use App\Models\Property;
use App\Models\Car;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Schema;

class HomeController extends BaseApiController
{
    /**
     * Statistiques globales de la plateforme Tiki
     * GET /api/public/platform-stats
     */
    public function getPlatformStats(): JsonResponse
    {
        // 1. Nombre réel de logements actifs
        $propertiesCount = Property::count();

        // 2. Nombre réel de véhicules dans la flotte
        $carsCount = Car::count();

        // 3. Nombre de villes uniques couvertes (union des villes dans properties et cars)
        $propertyCities = Property::whereNotNull('city')->pluck('city');

        $carCities = collect();
        if (Schema::hasColumn('cars', 'city')) {
            $carCities = Car::whereNotNull('city')->pluck('city');
        } else {
            // Extraire les villes des agences de retrait de la flotte
            $cars = Car::select('agencies')->get();
            foreach ($cars as $car) {
                if (is_array($car->agencies)) {
                    foreach ($car->agencies as $agency) {
                        foreach (['Marrakech', 'Casablanca', 'Tanger', 'Agadir', 'Rabat', 'Fès', 'Essaouira'] as $cityName) {
                            if (stripos($agency, $cityName) !== false) {
                                $carCities->push($cityName);
                            }
                        }
                    }
                }
            }
        }

        $citiesCount = $propertyCities->merge($carCities)->unique()->count();

        // 4. Note moyenne globale calculée depuis la table reviews
        $avgRating = Review::avg('rating');
        $formattedRating = $avgRating ? number_format($avgRating, 1, ',', '') : '4,9';

        return response()->json([
            'success' => true,
            'data' => [
                'properties_count' => $propertiesCount,
                'cars_count' => $carsCount,
                'cities_count' => max($citiesCount, 1),
                'average_rating' => $formattedRating,
            ],
        ]);
    }
}
