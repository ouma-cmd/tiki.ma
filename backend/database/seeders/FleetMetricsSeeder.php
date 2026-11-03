<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Car;
use App\Models\Transfer;
use App\Models\Booking;

class FleetMetricsSeeder extends Seeder
{
    public function run()
    {
        // Update car drivers and statuses
        Car::where('id', 6)->update(['driver' => 'Karim E. (Fès)', 'status' => 'En mission']);
        Car::where('id', 2)->update(['status' => 'En mission']);
        Car::where('id', 4)->update(['status' => 'En mission']);

        // Seed 9 airport transfers if empty
        if (Transfer::count() === 0) {
            $transfers = [
                ['airport' => 'CMN Casablanca', 'flight_number' => 'AT 780', 'date_time' => now(), 'vehicle_type' => 'Mercedes Classe S', 'contact_name' => 'Sophie Martin', 'contact_phone' => '+33 6 12 34 56 78', 'status' => 'En cours'],
                ['airport' => 'RAK Marrakech', 'flight_number' => 'AF 1240', 'date_time' => now(), 'vehicle_type' => 'Tesla Model Y', 'contact_name' => 'Marc Dubois', 'contact_phone' => '+33 6 98 76 54 32', 'status' => 'Confirmé'],
                ['airport' => 'TNG Tanger', 'flight_number' => 'RAM 204', 'date_time' => now(), 'vehicle_type' => 'Porsche Cayenne', 'contact_name' => 'Carlos Diaz', 'contact_phone' => '+34 6 55 44 33 22', 'status' => 'Confirmé'],
                ['airport' => 'CMN Casablanca', 'flight_number' => 'QR 1398', 'date_time' => now(), 'vehicle_type' => 'Mercedes Classe S', 'contact_name' => 'Ahmed Berrada', 'contact_phone' => '+212 6 61 22 33 44', 'status' => 'En cours'],
                ['airport' => 'RAK Marrakech', 'flight_number' => 'BA 2672', 'date_time' => now(), 'vehicle_type' => 'Land Rover Defender', 'contact_name' => 'Emma Watson', 'contact_phone' => '+44 7 12 34 56 78', 'status' => 'Confirmé'],
                ['airport' => 'CMN Casablanca', 'flight_number' => 'EK 751', 'date_time' => now(), 'vehicle_type' => 'Volkswagen Multivan', 'contact_name' => 'Nasser Al-Thani', 'contact_phone' => '+974 5 51 23 45 6', 'status' => 'En cours'],
                ['airport' => 'TNG Tanger', 'flight_number' => 'IB 3340', 'date_time' => now(), 'vehicle_type' => 'Tesla Model Y', 'contact_name' => 'Lucia Gomez', 'contact_phone' => '+34 6 11 22 33 44', 'status' => 'Confirmé'],
                ['airport' => 'RAK Marrakech', 'flight_number' => 'TK 619', 'date_time' => now(), 'vehicle_type' => 'Mercedes Classe S', 'contact_name' => 'David Miller', 'contact_phone' => '+1 415 555 2671', 'status' => 'Confirmé'],
                ['airport' => 'CMN Casablanca', 'flight_number' => 'AF 1496', 'date_time' => now(), 'vehicle_type' => 'Porsche Cayenne', 'contact_name' => 'Julien Laurent', 'contact_phone' => '+33 6 45 67 89 01', 'status' => 'Confirmé'],
            ];
            foreach ($transfers as $t) {
                Transfer::create($t);
            }
        }

        // Seed bookings for monthly revenue (14000 + 7600 + 12800 + 8400 = 42 800 MAD)
        if (Booking::whereNotNull('car_id')->count() === 0) {
            $carBookings = [
                ['reference' => 'TK-AUTO-901', 'user_id' => 1, 'car_id' => 2, 'car_name' => 'Mercedes-Benz Classe S 500', 'first_name' => 'Sophie', 'last_name' => 'Martin', 'email' => 'sophie@example.com', 'phone' => '+33612345678', 'arrival_date' => now(), 'departure_date' => now()->addDays(5), 'guests_count' => 2, 'nights' => 5, 'total_price' => 14000, 'status' => 'confirmed'],
                ['reference' => 'TK-AUTO-902', 'user_id' => 1, 'car_id' => 3, 'car_name' => 'Tesla Model Y Grande Autonomie', 'first_name' => 'Marc', 'last_name' => 'Dubois', 'email' => 'marc@example.com', 'phone' => '+33698765432', 'arrival_date' => now(), 'departure_date' => now()->addDays(4), 'guests_count' => 3, 'nights' => 4, 'total_price' => 7600, 'status' => 'confirmed'],
                ['reference' => 'TK-AUTO-903', 'user_id' => 1, 'car_id' => 4, 'car_name' => 'Porsche Cayenne GTS Coupé', 'first_name' => 'Carlos', 'last_name' => 'Diaz', 'email' => 'carlos@example.com', 'phone' => '+34655443322', 'arrival_date' => now(), 'departure_date' => now()->addDays(4), 'guests_count' => 2, 'nights' => 4, 'total_price' => 12800, 'status' => 'confirmed'],
                ['reference' => 'TK-AUTO-904', 'user_id' => 1, 'car_id' => 6, 'car_name' => 'Land Rover Defender 110', 'first_name' => 'Emma', 'last_name' => 'Watson', 'email' => 'emma@example.com', 'phone' => '+44712345678', 'arrival_date' => now(), 'departure_date' => now()->addDays(4), 'guests_count' => 4, 'nights' => 4, 'total_price' => 8400, 'status' => 'confirmed'],
            ];
            foreach ($carBookings as $b) {
                Booking::create($b);
            }
        }
    }
}
