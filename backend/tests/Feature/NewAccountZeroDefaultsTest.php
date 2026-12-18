<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class NewAccountZeroDefaultsTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_mixte_user_receives_zero_kpis_and_empty_agenda(): void
    {
        $user = User::create([
            'name' => 'Nouveau Mixte',
            'email' => 'newmixte@tiki.ma',
            'password' => Hash::make('Secret1234!'),
            'role' => 'mixte',
            'roles' => ['host', 'auto', 'traveler'],
            'active_role' => 'mixte',
        ]);

        $res = $this->actingAs($user, 'sanctum')->getJson('/api/consolidated/overview');

        $res->assertOk()
            ->assertJsonPath('kpis.consolidated_net_raw', 0)
            ->assertJsonPath('kpis.properties_count', 0)
            ->assertJsonPath('kpis.vehicles_count', 0)
            ->assertJsonPath('kpis.immo_operations', 0)
            ->assertJsonPath('kpis.auto_operations', 0)
            ->assertJsonPath('kpis.cmi_deposits_raw', 0)
            ->assertJsonPath('agenda.total_events', 0)
            ->assertJsonPath('agenda.agenda', []);
    }

    public function test_new_traveler_receives_zero_stats_and_empty_lists(): void
    {
        $user = User::create([
            'name' => 'Nouveau Voyageur',
            'email' => 'newtraveler@tiki.ma',
            'password' => Hash::make('Secret1234!'),
            'role' => 'traveler',
            'roles' => ['traveler'],
            'active_role' => 'traveler',
        ]);

        $res = $this->actingAs($user, 'sanctum')->getJson('/api/client/dashboard');

        $res->assertOk()
            ->assertJsonPath('stats.upcoming_stays', 0)
            ->assertJsonPath('stats.upcoming_cars', 0)
            ->assertJsonPath('stats.raw_total_spent', 0)
            ->assertJsonPath('stats.favorites', 0)
            ->assertJsonPath('stays', [])
            ->assertJsonPath('car_rentals', [])
            ->assertJsonPath('recent_activity', []);
    }

    public function test_check_identifier_detects_existing_and_new_email_or_phone(): void
    {
        User::create([
            'name' => 'Existing User',
            'email' => 'existing@tiki.ma',
            'phone' => '+212612345678',
            'password' => Hash::make('Secret1234!'),
            'role' => 'traveler',
            'roles' => ['traveler'],
            'active_role' => 'traveler',
        ]);

        $this->postJson('/api/auth/check-identifier', ['identifier' => 'existing@tiki.ma'])
            ->assertOk()
            ->assertJson(['success' => true, 'exists' => true, 'type' => 'email']);

        $this->postJson('/api/auth/check-identifier', ['identifier' => '+212 6 12 34 56 78'])
            ->assertOk()
            ->assertJson(['success' => true, 'exists' => true, 'type' => 'phone']);

        $this->postJson('/api/auth/check-identifier', ['identifier' => 'brandnew@tiki.ma'])
            ->assertOk()
            ->assertJson(['success' => true, 'exists' => false, 'type' => 'email']);
    }

    public function test_favorites_endpoints_require_authentication(): void
    {
        $this->getJson('/api/favorites')->assertStatus(401);
        $this->getJson('/api/favorites/check')->assertStatus(401);
        $this->postJson('/api/favorites/toggle', ['type' => 'property', 'id' => 1])->assertStatus(401);
        $this->getJson('/api/client/favorites')->assertStatus(401);
        $this->postJson('/api/client/favorites/toggle', ['type' => 'property', 'id' => 1])->assertStatus(401);
    }
}
