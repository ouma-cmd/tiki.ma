<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Service;

class ServiceSeeder extends Seeder
{
    public function run(): void
    {
        $services = [
            [
                'id' => 'airport',
                'icon' => 'plane',
                'title' => 'Transfert aéroport',
                'description' => 'Chauffeur privé avec panneau nominatif, eau fraîche et wifi embarqué. Suivi vol en temps réel.',
                'price' => '400 MAD aller simple',
            ],
            [
                'id' => 'chauffeur',
                'icon' => 'user',
                'title' => 'Location avec chauffeur',
                'description' => 'Votre chauffeur personnel pour explorer la région à votre rythme, à la demi-journée ou à la journée.',
                'price' => '800 MAD / demi-journée',
            ],
            [
                'id' => 'tour',
                'icon' => 'map',
                'title' => 'Circuit touristique VIP',
                'description' => 'Guide-chauffeur bilingue. Itinéraires personnalisés sur les sites incontournables du Maroc.',
                'price' => '1 200 MAD / journée',
            ],
            [
                'id' => 'self-drive',
                'icon' => 'key',
                'title' => 'Self-drive',
                'description' => 'Conduisez librement avec GPS intégré, assistance téléphonique 24h et couverture totale incluses.',
                'price' => 'À partir de 350 MAD / jour',
            ],
            [
                'id' => 'desert',
                'icon' => 'sun',
                'title' => 'Excursion 4×4 désert',
                'description' => 'Traversée du Sahara avec guide local expérimenté. Bivouac sous les étoiles en option.',
                'price' => '2 800 MAD / personne',
            ],
            [
                'id' => 'events',
                'icon' => 'star',
                'title' => 'Événements et mariages',
                'description' => 'Flotte premium pour vos événements. Cortège nuptial, séminaires, soirées prestige sur devis.',
                'price' => 'Sur devis',
            ],
        ];

        foreach ($services as $svc) {
            Service::updateOrCreate(['id' => $svc['id']], $svc);
        }
    }
}
