<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Property;

class PropertySeeder extends Seeder
{
    public function run(): void
    {
        $properties = [
            [
                'id' => 1,
                'name' => 'Riad Anour — Patio et fontaine',
                'type' => 'Riad',
                'city' => 'Marrakech',
                'price' => 1200,
                'rating' => 4.97,
                'bedrooms' => 4,
                'bathrooms' => 3,
                'guests' => 8,
                'amenities' => ['Climatisation', 'Wifi inclus', 'Terrasse', 'Hammam'],
                'tag' => 'Top Riad',
                'reviewsCount' => 184,
                'image' => 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
                'gallery' => [
                    'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=1200&q=80',
                    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80',
                ],
                'latitude' => 31.6295,
                'longitude' => -7.9811,
            ],
            [
                'id' => 2,
                'name' => 'Villa Palmeraie — Vue océan',
                'type' => 'Villa',
                'city' => 'Agadir',
                'price' => 2800,
                'rating' => 4.95,
                'bedrooms' => 5,
                'bathrooms' => 4,
                'guests' => 12,
                'amenities' => ['Piscine privée', 'Climatisation', 'Wifi inclus', 'Parking sécurisé', 'Terrasse'],
                'tag' => 'Piscine',
                'reviewsCount' => 97,
                'image' => 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
                'gallery' => [
                    'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
                ],
                'latitude' => 30.4278,
                'longitude' => -9.5981,
            ],
            [
                'id' => 3,
                'name' => 'Penthouse Lusail — Terrasse 360°',
                'type' => 'Appartement',
                'city' => 'Casablanca',
                'price' => 950,
                'rating' => 4.82,
                'bedrooms' => 3,
                'bathrooms' => 2,
                'guests' => 6,
                'amenities' => ['Climatisation', 'Wifi inclus', 'Parking sécurisé', 'Terrasse'],
                'tag' => 'Nouveau',
                'reviewsCount' => 62,
                'image' => 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
                'gallery' => [
                    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
                ],
                'latitude' => 33.5731,
                'longitude' => -7.5898,
            ],
            [
                'id' => 4,
                'name' => 'Dar Moucha — Jardin d’orangers',
                'type' => 'Riad',
                'city' => 'Fès',
                'price' => 850,
                'rating' => 4.91,
                'bedrooms' => 3,
                'bathrooms' => 3,
                'guests' => 6,
                'amenities' => ['Climatisation', 'Wifi inclus', 'Terrasse'],
                'tag' => 'Top Riad',
                'reviewsCount' => 124,
                'image' => 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
                'gallery' => [
                    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
                ],
                'latitude' => 34.0181,
                'longitude' => -5.0078,
            ],
            [
                'id' => 5,
                'name' => 'Villa Mogador — Face à l’Atlantique',
                'type' => 'Villa',
                'city' => 'Essaouira',
                'price' => 1950,
                'rating' => 4.88,
                'bedrooms' => 4,
                'bathrooms' => 3,
                'guests' => 8,
                'amenities' => ['Piscine privée', 'Wifi inclus', 'Terrasse', 'Parking sécurisé'],
                'tag' => 'Piscine',
                'reviewsCount' => 85,
                'image' => 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=800&q=80',
                'gallery' => [
                    'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
                ],
                'latitude' => 31.5085,
                'longitude' => -9.7595,
            ],
            [
                'id' => 6,
                'name' => 'Appartement Malabata — Vue Détroit',
                'type' => 'Appartement',
                'city' => 'Tanger',
                'price' => 800,
                'rating' => 4.79,
                'bedrooms' => 2,
                'bathrooms' => 1,
                'guests' => 4,
                'amenities' => ['Climatisation', 'Wifi inclus', 'Terrasse'],
                'tag' => 'Nouveau',
                'reviewsCount' => 41,
                'image' => 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
                'gallery' => [
                    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
                ],
                'latitude' => 35.7595,
                'longitude' => -5.8340,
            ],
        ];

        foreach ($properties as $prop) {
            Property::updateOrCreate(['id' => $prop['id']], $prop);
        }
    }
}
