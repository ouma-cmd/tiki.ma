<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Message;
use App\Models\Booking;
use App\Models\Property;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class MessageSeeder extends Seeder
{
    public function run(): void
    {
        // Hôte principal
        $host = User::where('role', 'host')->first() ?? User::where('email', 'immo@tiki.ma')->first();
        if (!$host) {
            $host = User::create([
                'name' => 'Youssef Benkirane',
                'email' => 'immo@tiki.ma',
                'password' => Hash::make('password123'),
                'role' => 'host',
                'phone' => '+212 662 33 44 55',
            ]);
        }

        // Propriété par défaut
        $prop = Property::first();

        // 1. Voyageur: Sophie Martin
        $sophie = User::firstOrCreate(
            ['email' => 'sophie.martin@example.fr'],
            [
                'name' => 'Sophie Martin',
                'password' => Hash::make('password123'),
                'role' => 'traveler',
                'phone' => '+33 6 12 34 56 78',
            ]
        );
        $sophieBooking = Booking::where('email', 'sophie.martin@example.fr')->first();

        // 2. Voyageur: Ahmed Berrada
        $ahmed = User::firstOrCreate(
            ['email' => 'ahmed.berrada@example.com'],
            [
                'name' => 'Ahmed Berrada',
                'password' => Hash::make('password123'),
                'role' => 'traveler',
                'phone' => '+212 661 22 33 44',
            ]
        );

        // 3. Voyageur: Marc Dubois
        $marc = User::firstOrCreate(
            ['email' => 'marc.dubois@finance.fr'],
            [
                'name' => 'Marc Dubois',
                'password' => Hash::make('password123'),
                'role' => 'traveler',
                'phone' => '+33 6 98 76 54 32',
            ]
        );
        $marcBooking = Booking::where('email', 'marc.dubois@finance.fr')->first();

        // 4. Voyageur Démo : Sara Mansouri (user@tiki.ma)
        $sara = User::firstOrCreate(
            ['email' => 'user@tiki.ma'],
            [
                'name' => 'Sara Mansouri',
                'password' => Hash::make('password'),
                'role' => 'traveler',
                'phone' => '+212 661 00 11 22',
            ]
        );
        $saraBooking = Booking::where('email', 'user@tiki.ma')->first();
        if (!$saraBooking) {
            $saraBooking = Booking::create([
                'reference' => 'TK-PROP-201',
                'user_id' => $sara->id,
                'property_id' => $prop?->id ?? 11,
                'property_name' => $prop?->name ?? 'Riad Traditionnel & Patio',
                'first_name' => 'Sara',
                'last_name' => 'Mansouri',
                'email' => 'user@tiki.ma',
                'phone' => '+212 661 00 11 22',
                'arrival_date' => Carbon::now()->addDays(2),
                'departure_date' => Carbon::now()->addDays(7),
                'guests_count' => 2,
                'nights' => 5,
                'total_price' => 9000,
                'status' => 'confirmed',
            ]);
        }

        // Messages Sophie Martin
        Message::firstOrCreate([
            'sender_id' => $sophie->id,
            'receiver_id' => $host->id,
            'content' => 'Bonjour, à quelle heure pouvons-nous arriver au riad vendredi ?',
        ], [
            'booking_id' => $sophieBooking?->id,
            'property_id' => $sophieBooking?->property_id ?? $prop?->id,
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(14)->setMinute(20),
            'updated_at' => Carbon::yesterday()->setHour(14)->setMinute(20),
        ]);

        Message::firstOrCreate([
            'sender_id' => $host->id,
            'receiver_id' => $sophie->id,
            'content' => 'Bonjour Sophie ! Le check-in est à partir de 15h, mais vous pouvez déposer vos bagages dès midi si vous le souhaitez.',
        ], [
            'booking_id' => $sophieBooking?->id,
            'property_id' => $sophieBooking?->property_id ?? $prop?->id,
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(15)->setMinute(2),
            'updated_at' => Carbon::yesterday()->setHour(15)->setMinute(2),
        ]);

        Message::firstOrCreate([
            'sender_id' => $sophie->id,
            'receiver_id' => $host->id,
            'content' => 'Parfait merci ! Est-il possible de préparer un thé de bienvenue à la menthe à notre arrivée ?',
        ], [
            'booking_id' => $sophieBooking?->id,
            'property_id' => $sophieBooking?->property_id ?? $prop?->id,
            'is_read' => false,
            'created_at' => Carbon::today()->setHour(10)->setMinute(15),
            'updated_at' => Carbon::today()->setHour(10)->setMinute(15),
        ]);

        // Messages Sara Mansouri (user@tiki.ma)
        Message::firstOrCreate([
            'sender_id' => $host->id,
            'receiver_id' => $sara->id,
            'content' => 'Bonjour Sara ! Bienvenue chez Tiki. Votre séjour au Riad Traditionnel & Patio est confirmé. Si vous avez la moindre question, n\'hésitez pas !',
        ], [
            'booking_id' => $saraBooking?->id,
            'property_id' => $saraBooking?->property_id ?? $prop?->id,
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(11)->setMinute(15),
            'updated_at' => Carbon::yesterday()->setHour(11)->setMinute(15),
        ]);

        Message::firstOrCreate([
            'sender_id' => $sara->id,
            'receiver_id' => $host->id,
            'content' => 'Bonjour Youssef, merci beaucoup ! À quelle heure le check-in est-il possible vendredi ?',
        ], [
            'booking_id' => $saraBooking?->id,
            'property_id' => $saraBooking?->property_id ?? $prop?->id,
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(12)->setMinute(30),
            'updated_at' => Carbon::yesterday()->setHour(12)->setMinute(30),
        ]);

        Message::firstOrCreate([
            'sender_id' => $host->id,
            'receiver_id' => $sara->id,
            'content' => 'Le check-in est à partir de 15h, mais vous pouvez déposer vos bagages dès midi si vous le souhaitez. Nous vous préparerons un thé de bienvenue !',
        ], [
            'booking_id' => $saraBooking?->id,
            'property_id' => $saraBooking?->property_id ?? $prop?->id,
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(13)->setMinute(45),
            'updated_at' => Carbon::yesterday()->setHour(13)->setMinute(45),
        ]);

        // Messages Ahmed Berrada
        Message::create([
            'sender_id' => $ahmed->id,
            'receiver_id' => $host->id,
            'property_id' => $prop?->id,
            'content' => 'Salam, la piscine sera-t-elle bien chauffée à notre arrivée samedi ?',
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(18)->setMinute(30),
            'updated_at' => Carbon::yesterday()->setHour(18)->setMinute(30),
        ]);

        Message::create([
            'sender_id' => $host->id,
            'receiver_id' => $ahmed->id,
            'property_id' => $prop?->id,
            'content' => 'Salam Ahmed ! Oui absolument, le chauffage est programmé à 29°C 24h à l’avance pour votre confort.',
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(19)->setMinute(10),
            'updated_at' => Carbon::yesterday()->setHour(19)->setMinute(10),
        ]);

        // Messages Marc Dubois
        Message::create([
            'sender_id' => $marc->id,
            'receiver_id' => $host->id,
            'booking_id' => $marcBooking?->id,
            'property_id' => $marcBooking?->property_id ?? $prop?->id,
            'content' => 'Bonjour, nous serons 2 personnes. Pourriez-vous nous organiser le transfert aéroport ?',
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(9)->setMinute(30),
            'updated_at' => Carbon::yesterday()->setHour(9)->setMinute(30),
        ]);

        Message::create([
            'sender_id' => $host->id,
            'receiver_id' => $marc->id,
            'booking_id' => $marcBooking?->id,
            'property_id' => $marcBooking?->property_id ?? $prop?->id,
            'content' => 'Bonjour Marc, avec plaisir ! Notre chauffeur vous accueillera dès votre arrivée à Marrakech Menara.',
            'is_read' => true,
            'created_at' => Carbon::yesterday()->setHour(10)->setMinute(15),
            'updated_at' => Carbon::yesterday()->setHour(10)->setMinute(15),
        ]);

        Message::create([
            'sender_id' => $marc->id,
            'receiver_id' => $host->id,
            'booking_id' => $marcBooking?->id,
            'property_id' => $marcBooking?->property_id ?? $prop?->id,
            'content' => 'Superbe ! Notre vol arrive à 14h20. Merci pour votre réactivité !',
            'is_read' => false,
            'created_at' => Carbon::today()->setHour(8)->setMinute(45),
            'updated_at' => Carbon::today()->setHour(8)->setMinute(45),
        ]);
    }
}
