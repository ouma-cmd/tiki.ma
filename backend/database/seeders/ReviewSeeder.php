<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Review;
use App\Models\Car;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        // Récupérer les voitures existantes pour associer reviewable_id
        $mercedes = Car::where('brand', 'like', '%Mercedes%')->first();
        $tesla = Car::where('brand', 'like', '%Tesla%')->first();
        $duster = Car::where('brand', 'like', '%Duster%')->orWhere('model', 'like', '%Duster%')->first();
        $porsche = Car::where('brand', 'like', '%Porsche%')->first();
        $defender = Car::where('brand', 'like', '%Defender%')->orWhere('model', 'like', '%Defender%')->first();

        // Vider pour avoir des données nettes et dédupliquées
        Review::truncate();

        $reviews = [
            [
                'reviewable_type' => 'car',
                'reviewable_id' => $mercedes ? $mercedes->id : 2,
                'author' => 'Carlos Diaz',
                'avatar' => 'CD',
                'date' => 'Il y a 2 jours',
                'rating' => 5.0,
                'comment' => 'Service irréprochable. Hamid m’attendait à la sortie avec une pancarte et la Mercedes était d’une propreté éclatante. Voyage en toute sérénité.',
                'label' => 'Mercedes S500 · Aéroport Casablanca CMN',
                'score' => 100,
            ],
            [
                'reviewable_type' => 'car',
                'reviewable_id' => $tesla ? $tesla->id : 3,
                'author' => 'Sophie Martin',
                'avatar' => 'SM',
                'date' => 'Il y a 4 jours',
                'rating' => 5.0,
                'comment' => 'La Tesla était prête à l’aéroport de Marrakech, chargée à 100%. Rachid nous a accompagnés jusqu’aux portes du Riad. Merci Tiki !',
                'label' => 'Tesla Model Y · Aéroport Marrakech RAK',
                'score' => 100,
            ],
            [
                'reviewable_type' => 'car',
                'reviewable_id' => $duster ? $duster->id : 1,
                'author' => 'Ahmed Berrada',
                'avatar' => 'AB',
                'date' => 'Il y a 1 semaine',
                'rating' => 4.9,
                'comment' => 'Véhicule livré directement à la sortie de l’aéroport Menara sans aucune attente. Très propre et confortable. Je recommande à 100%.',
                'label' => 'Dacia Duster 4×4 · Aéroport Marrakech Menara',
                'score' => 98,
            ],
            [
                'reviewable_type' => 'car',
                'reviewable_id' => $porsche ? $porsche->id : 4,
                'author' => 'Marc Lefebvre',
                'avatar' => 'ML',
                'date' => 'Il y a 2 semaines',
                'rating' => 4.8,
                'comment' => 'Confort exceptionnel et transfert express depuis l’aéroport de Tanger vers Casablanca. Chauffeur ponctuel et conduite très fluide.',
                'label' => 'Porsche Cayenne GTS · Aéroport Tanger TNG',
                'score' => 96,
            ],
            [
                'reviewable_type' => 'car',
                'reviewable_id' => $defender ? $defender->id : 6,
                'author' => 'Karim Alami',
                'avatar' => 'KA',
                'date' => 'Il y a 3 semaines',
                'rating' => 5.0,
                'comment' => 'Transfert VIP parfait entre Casablanca et Fès. Véhicule spacieux, climatisé et chauffeur très serviable.',
                'label' => 'Land Rover Defender · Aéroport Casablanca CMN',
                'score' => 100,
            ],
            [
                'reviewable_type' => 'car',
                'reviewable_id' => $mercedes ? $mercedes->id : 2,
                'author' => 'Sarah Jenkins',
                'avatar' => 'SJ',
                'date' => 'Il y a 1 mois',
                'rating' => 5.0,
                'comment' => 'First class service from landing to hotel check-in. The Mercedes S-Class was immaculate and the driver was extremely polite.',
                'label' => 'Mercedes S500 · Aéroport Casablanca CMN',
                'score' => 100,
            ],
            [
                'reviewable_type' => 'property',
                'reviewable_id' => 1,
                'author' => 'Élodie Fontaine',
                'avatar' => 'EF',
                'date' => 'Octobre 2026',
                'rating' => 5.0,
                'comment' => 'Séjour inoubliable ! Le riad est encore plus beau en vrai que sur les photos. Service aux petits soins et conciergerie ultra réactive.',
                'label' => 'Riad & Villa',
                'score' => 100,
            ],
        ];

        foreach ($reviews as $rev) {
            Review::create($rev);
        }
    }
}
