<?php

namespace Tests\Feature;

use App\Models\Car;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BookingAndPermissionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_requests_to_protected_dashboards_return_401(): void
    {
        $this->getJson('/api/host/properties')->assertStatus(401);
        $this->getJson('/api/fleet/crm/summary')->assertStatus(401);
        $this->getJson('/api/client/dashboard')->assertStatus(401);
    }

    public function test_car_booking_blocks_unapproved_cars_and_invalid_dates(): void
    {
        $autoHost = User::create([
            'name' => 'Auto Partner',
            'email' => 'partner@tiki.ma',
            'password' => Hash::make('password123'),
            'role' => 'auto',
        ]);

        $traveler = User::create([
            'name' => 'Voyageur Test',
            'email' => 'voyageur@tiki.ma',
            'password' => Hash::make('password123'),
            'role' => 'traveler',
        ]);

        $pendingCar = Car::create([
            'user_id' => $autoHost->id,
            'brand' => 'Hyundai',
            'model' => 'Tucson',
            'plate' => '58219-A-26',
            'pricePerDay' => 500,
            'status' => 'En attente de validation',
        ]);

        // 1. Réservation bloquée si véhicule en attente de validation
        $resPending = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $pendingCar->id,
            'arrival_date' => '2026-12-20',
            'departure_date' => '2026-12-23',
            'first_name' => 'Voyageur',
            'last_name' => 'Test',
            'email' => 'voyageur@tiki.ma',
            'phone' => '+212600000000',
        ]);
        $resPending->assertStatus(422);

        // 2. Passage en ligne + test dates invalides (départ < arrivée)
        $pendingCar->status = 'approved';
        $pendingCar->save();

        $resBadDates = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $pendingCar->id,
            'arrival_date' => '2026-12-25',
            'departure_date' => '2026-12-20',
            'first_name' => 'Voyageur',
            'last_name' => 'Test',
            'email' => 'voyageur@tiki.ma',
            'phone' => '+212600000000',
        ]);
        $resBadDates->assertStatus(422);

        // 3. Réservation valide -> calcul automatique du total si omis (3j * 500 = 1500 + 8% + 10% = 1782)
        $resOk = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $pendingCar->id,
            'arrival_date' => '2026-12-20',
            'departure_date' => '2026-12-23',
            'nights' => 3,
            'first_name' => 'Voyageur',
            'last_name' => 'Test',
            'email' => 'voyageur@tiki.ma',
            'phone' => '+212600000000',
        ]);
        $resOk->assertStatus(201);
        $this->assertEquals(1782, (float) $resOk->json('booking.total_price'));
    }
}
