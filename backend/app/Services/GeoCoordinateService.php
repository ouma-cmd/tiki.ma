<?php

namespace App\Services;

use App\Models\Property;
use Illuminate\Support\Collection;

class GeoCoordinateService
{
    public const CITY_COORDS = [
        'marrakech' => ['lat' => 31.6295, 'lng' => -7.9811, 'oceanDir' => 'none'],
        'casablanca' => ['lat' => 33.5731, 'lng' => -7.5898, 'oceanDir' => 'nw'],
        'fes' => ['lat' => 34.0181, 'lng' => -5.0078, 'oceanDir' => 'none'],
        'agadir' => ['lat' => 30.4278, 'lng' => -9.5981, 'oceanDir' => 'w'],
        'essaouira' => ['lat' => 31.5085, 'lng' => -9.7595, 'oceanDir' => 'w'],
        'chefchaouen' => ['lat' => 35.1688, 'lng' => -5.2636, 'oceanDir' => 'none'],
        'tanger' => ['lat' => 35.7673, 'lng' => -5.8034, 'oceanDir' => 'n'],
        'rabat' => ['lat' => 34.0209, 'lng' => -6.8416, 'oceanDir' => 'nw'],
        'taghazout' => ['lat' => 30.5426, 'lng' => -9.7088, 'oceanDir' => 'w'],
        'ouarzazate' => ['lat' => 30.9189, 'lng' => -6.8934, 'oceanDir' => 'none'],
        'dakhla' => ['lat' => 23.7136, 'lng' => -15.9355, 'oceanDir' => 'w'],
    ];

    public const NEIGHBORHOOD_COORDS = [
        ['keywords' => ['tanja el balia', 'tanja balia', 'tanger balia', 'baliya', 'balia'], 'neighborhood' => 'Tanja el Balia', 'lat' => 35.7585, 'lng' => -5.7745],
        ['keywords' => ['malabata'], 'neighborhood' => 'Malabata', 'lat' => 35.7755, 'lng' => -5.7615],
        ['keywords' => ['cap spartel', 'spartel'], 'neighborhood' => 'Cap Spartel', 'lat' => 35.7892, 'lng' => -5.9218],
        ['keywords' => ['kasbah'], 'city' => 'tanger', 'neighborhood' => 'Kasbah', 'lat' => 35.7878, 'lng' => -5.8126],
        ['keywords' => ['gueliz'], 'neighborhood' => 'Guéliz', 'lat' => 31.6347, 'lng' => -8.0105],
        ['keywords' => ['palmeraie'], 'neighborhood' => 'Palmeraie', 'lat' => 31.6765, 'lng' => -7.9592],
        ['keywords' => ['hivernage'], 'neighborhood' => 'Hivernage', 'lat' => 31.6215, 'lng' => -8.0068],
        ['keywords' => ['corniche', 'ain diab'], 'neighborhood' => 'Corniche', 'lat' => 33.5975, 'lng' => -7.6685],
    ];

    public static function normalizeText(?string $value): string
    {
        if (!$value) {
            return '';
        }

        $str = mb_strtolower(trim($value), 'UTF-8');
        $ascii = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $str);
        if ($ascii !== false) {
            $str = $ascii;
        }
        $str = preg_replace('/\btanja\b/', 'tanger', $str);
        $str = preg_replace('/\btangier\b/', 'tanger', $str);
        $str = preg_replace('/\bmarrakesh\b/', 'marrakech', $str);
        $str = preg_replace('/\bcasa\b/', 'casablanca', $str);
        $str = preg_replace('/[-_]+/', ' ', $str);
        $str = preg_replace('/\s+/', ' ', $str);

        return trim($str);
    }

    public static function hasValidMoroccoCoords($lat, $lng): bool
    {
        if (!is_numeric($lat) || !is_numeric($lng)) {
            return false;
        }
        $fLat = (float) $lat;
        $fLng = (float) $lng;

        return $fLat >= 21.0
            && $fLat <= 35.9
            && $fLng >= -17.1
            && $fLng <= -1.0
            && !($fLat === 0.0 && $fLng === 0.0);
    }

    public static function isGenericCityDefault($lat, $lng): bool
    {
        if (!is_numeric($lat) || !is_numeric($lng)) {
            return true;
        }
        $fLat = (float) $lat;
        $fLng = (float) $lng;

        $genericDefaults = [
            [35.7595, -5.8340], // Ancien défaut Tanger
            [31.6300, -8.0000],
            [33.5700, -7.5900],
        ];
        foreach (self::CITY_COORDS as $c) {
            $genericDefaults[] = [$c['lat'], $c['lng']];
        }

        foreach ($genericDefaults as [$dLat, $dLng]) {
            if (abs($fLat - $dLat) < 0.0003 && abs($fLng - $dLng) < 0.0003) {
                return true;
            }
        }
        return false;
    }

    public static function resolveForProperty(Property $property): array
    {
        $cityNorm = self::normalizeText($property->city);
        $haystack = self::normalizeText(implode(' ', array_filter([
            $property->name,
            $property->title,
            $property->city,
        ])));

        $matchedNeighborhood = null;
        $neighborhoodName = null;
        foreach (self::NEIGHBORHOOD_COORDS as $entry) {
            if (!empty($entry['city']) && $cityNorm !== '' && !str_contains($cityNorm, $entry['city'])) {
                continue;
            }
            foreach ($entry['keywords'] as $kw) {
                if (str_contains($haystack, $kw)) {
                    $matchedNeighborhood = ['lat' => $entry['lat'], 'lng' => $entry['lng'], 'oceanDir' => 'none'];
                    $neighborhoodName = $entry['neighborhood'] ?? null;
                    break 2;
                }
            }
        }

        $hasDbCoords = self::hasValidMoroccoCoords($property->latitude, $property->longitude);
        $isGenericDb = $hasDbCoords && self::isGenericCityDefault($property->latitude, $property->longitude);

        if ($hasDbCoords && !($isGenericDb && $matchedNeighborhood !== null)) {
            return [
                'latitude' => round((float) $property->latitude, 6),
                'longitude' => round((float) $property->longitude, 6),
                'source' => 'database',
                'neighborhood' => $neighborhoodName,
            ];
        }

        $base = $matchedNeighborhood;
        $source = $matchedNeighborhood !== null ? 'neighborhood_fallback' : 'city_fallback';

        if ($base === null) {
            foreach (self::CITY_COORDS as $cityKey => $coords) {
                if ($cityNorm === $cityKey || str_contains($cityNorm, $cityKey)) {
                    $base = $coords;
                    break;
                }
            }
        }

        if ($base === null) {
            $base = ['lat' => 31.6295, 'lng' => -7.9811, 'oceanDir' => 'none'];
        }

        $idNum = (int) ($property->id ?? 1);
        $stepA = (($idNum * 17) % 11) * 0.0005;
        $stepB = ((($idNum * 23) % 11) - 5) * 0.0005;

        $latOffset = $stepB;
        $lngOffset = $stepB;
        if ($base['oceanDir'] === 'n') {
            $latOffset = -$stepA;
        } elseif ($base['oceanDir'] === 'w') {
            $lngOffset = $stepA;
        } elseif ($base['oceanDir'] === 'nw') {
            $latOffset = -$stepA * 0.7;
            $lngOffset = $stepA * 0.7;
        }

        return [
            'latitude' => round($base['lat'] + $latOffset, 6),
            'longitude' => round($base['lng'] + $lngOffset, 6),
            'source' => $source,
            'neighborhood' => $neighborhoodName,
        ];
    }

    /**
     * Évite la superposition exacte de deux marqueurs partageant les mêmes coordonnées.
     */
    public static function deduplicateCoordinates(Collection $properties): Collection
    {
        $seenCounts = [];

        return $properties->map(function (Property $property) use (&$seenCounts) {
            $key = number_format((float) $property->latitude, 4, '.', '') . ',' . number_format((float) $property->longitude, 4, '.', '');
            $count = $seenCounts[$key] ?? 0;
            $seenCounts[$key] = $count + 1;

            if ($count > 0) {
                $angle = ($count * 2.399963); // Angle d'or en radians
                $radius = 0.0014 * sqrt($count);
                $property->latitude = round((float) $property->latitude + $radius * sin($angle), 6);
                $property->longitude = round((float) $property->longitude + $radius * cos($angle), 6);
            }

            return $property;
        });
    }

    public static function computeMapBounds(Collection $properties): array
    {
        if ($properties->isEmpty()) {
            return [
                'center' => [31.7917, -7.0926],
                'map_bounds' => null,
            ];
        }

        $lats = $properties->pluck('latitude')->map(fn ($v) => (float) $v)->values();
        $lngs = $properties->pluck('longitude')->map(fn ($v) => (float) $v)->values();

        $south = $lats->min();
        $north = $lats->max();
        $west = $lngs->min();
        $east = $lngs->max();

        return [
            'center' => [
                round(($south + $north) / 2, 6),
                round(($west + $east) / 2, 6),
            ],
            'map_bounds' => [
                'north' => round($north, 6),
                'south' => round($south, 6),
                'east' => round($east, 6),
                'west' => round($west, 6),
            ],
        ];
    }
}
