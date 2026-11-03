<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\DriverMessage;

class DriverMessageSeeder extends Seeder
{
    public function run(): void
    {
        DriverMessage::truncate();

        $now = now();

        $messages = [
            // Conversation 1: Hamid B. (Booking 1)
            [
                'booking_id' => 1,
                'driver_name' => 'Hamid B.',
                'message' => 'Salam, je suis bien positionné au Terminal 1 pour le vol AT 620.',
                'sender_type' => 'driver',
                'is_read' => true,
                'created_at' => $now->copy()->subMinutes(35),
            ],
            [
                'booking_id' => 1,
                'driver_name' => 'Hamid B.',
                'message' => 'Parfait Hamid, le client M. Diaz vient d’atterrir. Pancarte prête ?',
                'sender_type' => 'admin',
                'is_read' => true,
                'created_at' => $now->copy()->subMinutes(30),
            ],
            [
                'booking_id' => 1,
                'driver_name' => 'Hamid B.',
                'message' => 'Oui, pancarte Tiki en main et bouteilles d’eau fraîches à bord.',
                'sender_type' => 'driver',
                'is_read' => false,
                'created_at' => $now->copy()->subMinutes(25),
            ],

            // Conversation 2: Rachid T. (Booking 2)
            [
                'booking_id' => 2,
                'driver_name' => 'Rachid T.',
                'message' => 'Bonjour, transfert RAK Menara terminé pour Mme Martin vers Riad Anour.',
                'sender_type' => 'driver',
                'is_read' => false,
                'created_at' => $now->copy()->subHours(2),
            ],
            [
                'booking_id' => 2,
                'driver_name' => 'Rachid T.',
                'message' => 'Bien reçu Rachid, recharge la Tesla pour la mission de 20h.',
                'sender_type' => 'admin',
                'is_read' => true,
                'created_at' => $now->copy()->subHours(1)->subMinutes(45),
            ],

            // Conversation 3: Amine K. (Booking 3)
            [
                'booking_id' => 3,
                'driver_name' => 'Amine K.',
                'message' => 'Inspection du Cayenne effectuée après restitution. Véhicule impeccable.',
                'sender_type' => 'driver',
                'is_read' => false,
                'created_at' => $now->copy()->subHours(3),
            ],
            [
                'booking_id' => 3,
                'driver_name' => 'Amine K.',
                'message' => 'Merci Amine, bon travail !',
                'sender_type' => 'admin',
                'is_read' => true,
                'created_at' => $now->copy()->subHours(2)->subMinutes(50),
            ],

            // Conversation 4: Karim E. (Booking 4)
            [
                'booking_id' => 4,
                'driver_name' => 'Karim E.',
                'message' => 'Client bien pris en charge à Casablanca CMN, en route vers Fès en toute sécurité.',
                'sender_type' => 'driver',
                'is_read' => true,
                'created_at' => $now->copy()->subHours(5),
            ],
        ];

        foreach ($messages as $msg) {
            DriverMessage::create($msg);
        }
    }
}
