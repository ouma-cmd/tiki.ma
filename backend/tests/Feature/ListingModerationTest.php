<?php

namespace Tests\Feature;

use App\Models\Car;
use App\Models\Property;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ListingModerationTest extends TestCase
{
    use RefreshDatabase;

    protected function createUser(string $role = 'host', string $email = 'host@tiki.ma'): User
    {
        return User::create([
            'name' => 'Test ' . ucfirst($role),
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    public function test_new_property_is_pending_and_hidden_from_public_catalog_until_admin_approves(): void
    {
        $host = $this->createUser('host', 'immo@tiki.ma');
        $admin = $this->createUser('admin', 'admin@tiki.ma');

        // 1. Création par le Hoster -> statut en attente par défaut
        $createRes = $this->actingAs($host, 'sanctum')->postJson('/api/host/properties', [
            'title' => 'Riad Essaouira Test',
            'city' => 'Essaouira',
            'type' => 'Riad',
            'price' => 1500,
        ]);

        $createRes->assertStatus(201);
        $propertyId = $createRes->json('property.id');
        $this->assertNotNull($propertyId);
        $this->assertEquals('pending', $createRes->json('property.moderation_status'));

        // 2. Invisible sur le catalogue public avant validation
        $publicBefore = $this->getJson('/api/properties');
        $publicBefore->assertStatus(200);
        $idsBefore = collect($publicBefore->json())->pluck('id')->all();
        $this->assertNotContains($propertyId, $idsBefore);

        // 3. Protection anti-doublon (même requête immédiate -> 409)
        $dupRes = $this->actingAs($host, 'sanctum')->postJson('/api/host/properties', [
            'title' => 'Riad Essaouira Test',
            'city' => 'Essaouira',
            'type' => 'Riad',
            'price' => 1500,
        ]);
        $dupRes->assertStatus(409);

        // 4. Validation par l'Admin -> visible publiquement
        $approveRes = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/moderation/listings/{$propertyId}/approve");
        $approveRes->assertStatus(200)
            ->assertJsonPath('status', 'approved');

        $publicAfter = $this->getJson('/api/properties');
        $publicAfter->assertStatus(200);
        $idsAfter = collect($publicAfter->json())->pluck('id')->all();
        $this->assertContains($propertyId, $idsAfter);

        // 5. Remise en attente par l'Admin -> retiré du catalogue public
        $pendingRes = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/moderation/listings/{$propertyId}/pending");
        $pendingRes->assertStatus(200)
            ->assertJsonPath('status', 'pending');

        $publicRehidden = $this->getJson('/api/properties');
        $idsRehidden = collect($publicRehidden->json())->pluck('id')->all();
        $this->assertNotContains($propertyId, $idsRehidden);
    }

    public function test_new_car_requires_moroccan_plate_and_stays_hidden_until_approved(): void
    {
        $autoHost = $this->createUser('auto', 'auto@tiki.ma');
        $admin = $this->createUser('admin', 'admin2@tiki.ma');

        // 1. Plaque invalide rejetée (422)
        $badPlate = $this->actingAs($autoHost, 'sanctum')->postJson('/api/host/auto/vehicles', [
            'title' => 'Dacia Duster',
            'plate' => 'INVALID',
            'pricePerDay' => 450,
        ]);
        $badPlate->assertStatus(422);

        // 2. Plaque marocaine valide -> statut En attente de validation
        $goodCar = $this->actingAs($autoHost, 'sanctum')->postJson('/api/host/auto/vehicles', [
            'title' => 'Dacia Duster',
            'plate' => '12345-A-67',
            'pricePerDay' => 450,
        ]);
        $goodCar->assertStatus(201)
            ->assertJsonPath('car.status', 'En attente de validation');
        $carId = $goodCar->json('car.id');

        // 3. Invisible sur GET /api/cars tant que non validé
        $carsBefore = $this->getJson('/api/cars');
        $carsBefore->assertStatus(200);
        $carIdsBefore = collect($carsBefore->json())->pluck('id')->all();
        $this->assertNotContains($carId, $carIdsBefore);

        // 4. Validation Admin -> visible sur GET /api/cars
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/moderation/listings/CAR-{$carId}/approve")
            ->assertStatus(200);

        $carsAfter = $this->getJson('/api/cars');
        $carIdsAfter = collect($carsAfter->json())->pluck('id')->all();
        $this->assertContains($carId, $carIdsAfter);
    }

    public function test_properties_search_resolves_neighborhood_coords_and_map_bounds(): void
    {
        $host = $this->createUser('host', 'host-geo@tiki.ma');

        $prop = \App\Models\Property::create([
            'user_id' => $host->id,
            'host_id' => $host->id,
            'name' => 'Studio baliya',
            'title' => 'Studio baliya',
            'type' => 'Studio',
            'city' => 'Tanger',
            'price' => 800,
            'status' => 'actif',
            'moderation_status' => 'approved',
            'is_online' => true,
            'latitude' => null,
            'longitude' => null,
        ]);

        $res = $this->getJson('/api/properties?q=Tanger&with_map_meta=1');
        $res->assertStatus(200)
            ->assertJsonStructure([
                'properties' => [
                    ['id', 'name', 'latitude', 'longitude', 'coordinates_source'],
                ],
                'center',
                'map_bounds' => ['north', 'south', 'east', 'west'],
            ]);

        $first = collect($res->json('properties'))->firstWhere('id', $prop->id);
        $this->assertNotNull($first);
        $this->assertEquals('neighborhood_fallback', $first['coordinates_source']);
        $this->assertEquals('Tanja el Balia', $first['neighborhood']);
        $this->assertEquals('Tanja el Balia', $first['quartier']);
        $this->assertEqualsWithDelta(35.7585, (float) $first['latitude'], 0.01);
        $this->assertEqualsWithDelta(-5.7745, (float) $first['longitude'], 0.01);
    }
}
