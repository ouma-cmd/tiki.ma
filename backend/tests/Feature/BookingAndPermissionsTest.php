<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Car;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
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

        $futureStart = now()->addDays(5)->toDateString();
        $futureEnd = now()->addDays(8)->toDateString();
        $pastStart = now()->subDays(5)->toDateString();
        $pastEnd = now()->subDays(2)->toDateString();

        // 1. Réservation bloquée si véhicule en attente de validation
        $resPending = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $pendingCar->id,
            'arrival_date' => $futureStart,
            'departure_date' => $futureEnd,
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
            'arrival_date' => $futureEnd,
            'departure_date' => $futureStart,
            'first_name' => 'Voyageur',
            'last_name' => 'Test',
            'email' => 'voyageur@tiki.ma',
            'phone' => '+212600000000',
        ]);
        $resBadDates->assertStatus(422);

        // 2b. Test blocage date passée
        $resPastDates = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $pendingCar->id,
            'arrival_date' => $pastStart,
            'departure_date' => $pastEnd,
            'first_name' => 'Voyageur',
            'last_name' => 'Test',
            'email' => 'voyageur@tiki.ma',
            'phone' => '+212600000000',
        ]);
        $resPastDates->assertStatus(422);

        // 3. Réservation valide -> calcul automatique du total si omis (3j * 500 = 1500 + 8% + 10% = 1782)
        $resOk = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $pendingCar->id,
            'arrival_date' => $futureStart,
            'departure_date' => $futureEnd,
            'nights' => 3,
            'first_name' => 'Voyageur',
            'last_name' => 'Test',
            'email' => 'voyageur@tiki.ma',
            'phone' => '+212600000000',
        ]);
        $resOk->assertStatus(201);
        $this->assertEquals(1782, (float) $resOk->json('booking.total_price'));

        // 4. Gestion des cartes bancaires voyageur (0 par défaut -> ajout -> liste -> suppression)
        $this->actingAs($traveler, 'sanctum')
            ->getJson('/api/client/payment-cards')
            ->assertStatus(200)
            ->assertJsonCount(0, 'cards');

        $cardRes = $this->actingAs($traveler, 'sanctum')->postJson('/api/client/payment-cards', [
            'card_holder' => 'Voyageur Test',
            'card_number' => '4111111111111234',
            'expiry' => '12/28',
        ]);
        $cardRes->assertStatus(201)
            ->assertJsonPath('card.brand', 'Visa')
            ->assertJsonPath('card.last4', '1234');

        $cardId = $cardRes->json('card.id');
        $this->actingAs($traveler, 'sanctum')
            ->deleteJson("/api/client/payment-cards/{$cardId}")
            ->assertStatus(200);
    }

    public function test_paypal_sandbox_order_create_and_idempotent_capture(): void
    {
        config([
            'services.paypal.mode' => 'sandbox',
            'services.paypal.client_id' => 'sb-id',
            'services.paypal.client_secret' => 'sb-secret',
            'services.paypal.currency' => 'EUR',
            'services.paypal.mad_to_eur_rate' => 0.092,
        ]);

        $autoHost = User::create([
            'name' => 'Auto Partner PayPal',
            'email' => 'partner-pp@tiki.ma',
            'password' => Hash::make('password123'),
            'role' => 'auto',
        ]);

        $traveler = User::create([
            'name' => 'Voyageur PayPal',
            'email' => 'voyageur-pp@tiki.ma',
            'password' => Hash::make('password123'),
            'role' => 'traveler',
        ]);

        $car = Car::create([
            'user_id' => $autoHost->id,
            'brand' => 'Dacia',
            'model' => 'Duster',
            'plate' => '58219-A-27',
            'pricePerDay' => 500,
            'status' => 'approved',
        ]);

        $futureStart = now()->addDays(12)->format('Y-m-d');
        $futureEnd = now()->addDays(15)->format('Y-m-d');

        $bookingRes = $this->actingAs($traveler, 'sanctum')->postJson('/api/car-bookings', [
            'type' => 'car',
            'car_id' => $car->id,
            'arrival_date' => $futureStart,
            'departure_date' => $futureEnd,
            'nights' => 3,
            'first_name' => 'Voyageur',
            'last_name' => 'PayPal',
            'email' => 'voyageur-pp@tiki.ma',
            'phone' => '+212600000001',
        ]);
        $bookingRes->assertStatus(201);

        $reference = $bookingRes->json('booking.reference');
        $booking = Booking::where('reference', $reference)->firstOrFail();
        $totalMad = (float) ($booking->gross_amount ?: $booking->total_price);
        $depositMad = (float) ($booking->deposit_amount ?: round($totalMad * 0.30, 2));
        $expectedEur = number_format(max(0.01, round($depositMad * 0.092, 2)), 2, '.', '');

        Http::fake([
            'https://api-m.sandbox.paypal.com/v1/oauth2/token' => Http::response([
                'access_token' => 'fake-paypal-token',
            ], 200),
            'https://api-m.sandbox.paypal.com/v2/checkout/orders' => Http::response([
                'id' => 'PAYPAL-ORD-123',
                'status' => 'CREATED',
                'links' => [
                    ['rel' => 'approve', 'href' => 'https://www.sandbox.paypal.com/checkoutnow?token=PAYPAL-ORD-123'],
                ],
            ], 201),
            'https://api-m.sandbox.paypal.com/v2/checkout/orders/PAYPAL-ORD-MISMATCH/capture' => Http::response([
                'id' => 'PAYPAL-ORD-MISMATCH',
                'status' => 'COMPLETED',
                'purchase_units' => [[
                    'payments' => [
                        'captures' => [[
                            'id' => 'CAP-BAD',
                            'status' => 'COMPLETED',
                            'amount' => ['currency_code' => 'EUR', 'value' => '1.00'],
                        ]],
                    ],
                ]],
            ], 201),
            'https://api-m.sandbox.paypal.com/v2/checkout/orders/PAYPAL-ORD-123/capture' => Http::response([
                'id' => 'PAYPAL-ORD-123',
                'status' => 'COMPLETED',
                'purchase_units' => [[
                    'payments' => [
                        'captures' => [[
                            'id' => 'CAP-OK-1',
                            'status' => 'COMPLETED',
                            'amount' => ['currency_code' => 'EUR', 'value' => $expectedEur],
                        ]],
                    ],
                ]],
            ], 201),
        ]);

        // 1. Création de commande PayPal Sandbox
        $createRes = $this->actingAs($traveler, 'sanctum')
            ->postJson("/api/bookings/{$reference}/paypal/create-order", [
                'return_url' => 'http://localhost:5173/booking?paypal_status=success&ref=' . $reference,
                'cancel_url' => 'http://localhost:5173/booking?paypal_status=cancel&ref=' . $reference,
            ]);
        $createRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('order_id', 'PAYPAL-ORD-123')
            ->assertJsonPath('amount_paypal', $expectedEur);

        // 2. Rejet si le montant capturé ne correspond pas au montant attendu côté serveur
        $this->actingAs($traveler, 'sanctum')
            ->postJson("/api/bookings/{$reference}/paypal/capture-order", [
                'order_id' => 'PAYPAL-ORD-MISMATCH',
            ])
            ->assertStatus(422);

        // 3. Capture valide + mise à jour idempotente
        $captureRes = $this->actingAs($traveler, 'sanctum')
            ->postJson("/api/bookings/{$reference}/paypal/capture-order", [
                'order_id' => 'PAYPAL-ORD-123',
            ]);
        $captureRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('booking.status', Booking::STATUS_CONFIRMED);

        $this->assertEquals(1, Payment::where('booking_id', $booking->id)->count());
        $this->assertEquals('PayPal Sandbox', Payment::where('booking_id', $booking->id)->first()->payment_method);

        // 4. Deuxième appel idempotent : pas de doublon Payment
        $idempotentRes = $this->actingAs($traveler, 'sanctum')
            ->postJson("/api/bookings/{$reference}/paypal/capture-order", [
                'order_id' => 'PAYPAL-ORD-123',
            ]);
        $idempotentRes->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('idempotent', true);

        $this->assertEquals(1, Payment::where('booking_id', $booking->id)->count());
    }
}
