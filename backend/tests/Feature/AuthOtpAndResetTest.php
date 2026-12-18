<?php

namespace Tests\Feature;

use App\Mail\OtpVerificationMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AuthOtpAndResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_otp_is_sent_by_mail_and_not_exposed_in_json(): void
    {
        Mail::fake();

        $res = $this->postJson('/api/auth/send-otp', [
            'email' => 'newuser@tiki.ma',
        ]);

        $res->assertOk()->assertJson([
            'success' => true,
        ]);

        $this->assertArrayNotHasKey('dev_otp', $res->json());
        $this->assertArrayNotHasKey('otp', $res->json());

        Mail::assertSent(OtpVerificationMail::class, function (OtpVerificationMail $mail) {
            return $mail->hasTo('newuser@tiki.ma')
                && $mail->purpose === 'registration'
                && preg_match('/^\d{6}$/', $mail->code) === 1;
        });

        $cachedCode = Cache::get('tiki_reg_otp_newuser@tiki.ma');
        $this->assertNotNull($cachedCode);

        $badReg = $this->postJson('/api/auth/register', [
            'email' => 'newuser@tiki.ma',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
            'otp_code' => '000000',
            'role' => 'mixte',
        ]);
        $badReg->assertStatus(422);

        $goodReg = $this->postJson('/api/auth/register', [
            'email' => 'newuser@tiki.ma',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
            'otp_code' => $cachedCode,
            'role' => 'mixte',
        ]);
        $goodReg->assertStatus(201)->assertJsonPath('user.role', 'mixte');
    }

    public function test_forgot_and_reset_password_flow_is_secure_and_updates_password(): void
    {
        Mail::fake();

        $user = User::create([
            'name' => 'Reset User',
            'email' => 'reset@tiki.ma',
            'password' => Hash::make('OldPass123!'),
            'role' => 'traveler',
            'roles' => ['traveler'],
            'active_role' => 'traveler',
        ]);

        // Unknown email still returns generic 200 and sends no email
        $unknown = $this->postJson('/api/auth/forgot-password', [
            'email' => 'unknown@tiki.ma',
        ]);
        $unknown->assertOk()->assertJson(['success' => true]);
        Mail::assertNothingSent();

        // Known email sends reset OTP without exposing it in JSON
        $known = $this->postJson('/api/auth/forgot-password', [
            'email' => 'reset@tiki.ma',
        ]);
        $known->assertOk()->assertJson(['success' => true]);
        $this->assertArrayNotHasKey('dev_otp', $known->json());

        Mail::assertSent(OtpVerificationMail::class, function (OtpVerificationMail $mail) {
            return $mail->hasTo('reset@tiki.ma')
                && $mail->purpose === 'password_reset';
        });

        $resetCode = Cache::get('tiki_pwd_reset_otp_reset@tiki.ma');
        $this->assertNotNull($resetCode);

        // Wrong OTP fails
        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@tiki.ma',
            'otp_code' => '999999',
            'password' => 'NewPass123!',
            'password_confirmation' => 'NewPass123!',
        ])->assertStatus(422);

        // Valid OTP resets password
        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@tiki.ma',
            'otp_code' => $resetCode,
            'password' => 'NewPass123!',
            'password_confirmation' => 'NewPass123!',
        ])->assertOk()->assertJson(['success' => true]);

        $user->refresh();
        $this->assertTrue(Hash::check('NewPass123!', $user->password));
    }

    public function test_google_oauth_blocks_host_when_account_is_already_traveler(): void
    {
        $googleUser = new \Laravel\Socialite\Two\User();
        $googleUser->map([
            'id' => 'google-uid-12345',
            'name' => 'Oumaima Test',
            'email' => 'samegmail@gmail.com',
            'avatar' => 'https://example.com/avatar.jpg',
        ]);
        $googleUser->user = ['email_verified' => true];

        $provider = \Mockery::mock(\Laravel\Socialite\Contracts\Provider::class);
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($googleUser);
        \Laravel\Socialite\Facades\Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

        // 1. Connexion Google en mode voyageur -> crée 1 utilisateur traveler
        $stateVoyageur = base64_encode(json_encode(['role' => 'voyageur']));
        $this->get('/auth/google/callback?state=' . urlencode($stateVoyageur))->assertRedirect();

        $this->assertSame(1, User::where('email', 'samegmail@gmail.com')->count());
        $user = User::where('email', 'samegmail@gmail.com')->first();
        $this->assertSame('traveler', $user->effective_role);

        // Déconnexion de la session courante avant tentative hôte
        auth()->logout();

        // 2. Tentative Google avec le même Gmail en mode immo (hôte) -> BLOQUÉE avec message clair
        $stateImmo = base64_encode(json_encode(['role' => 'immo']));
        $blocked = $this->get('/auth/google/callback?state=' . urlencode($stateImmo));
        $blocked->assertRedirect();
        $location = (string) $blocked->headers->get('Location');
        $this->assertStringContainsString('/auth/callback', $location);
        $this->assertStringContainsString('error=role_conflict', $location);
        $this->assertStringContainsString(urlencode('Ce compte existe déjà en tant que voyageur'), $location);

        // Toujours 1 seul compte, non connecté en host, et sans rôle host ajouté
        $this->assertGuest();
        $this->assertSame(1, User::whereRaw('LOWER(email) = ?', ['samegmail@gmail.com'])->count());
        $user->refresh();
        $this->assertSame('traveler', $user->effective_role);
        $this->assertNotContains('host', $user->all_roles);
    }

    public function test_classic_duplicate_registration_and_classic_then_google_never_create_two_users(): void
    {
        // 1. Inscription classique
        $this->postJson('/api/register', [
            'name' => 'Premier Compte',
            'email' => 'unique@tiki.ma',
            'password' => 'Secret1234!',
            'password_confirmation' => 'Secret1234!',
            'role' => 'traveler',
        ])->assertStatus(201);

        // 2. Deuxième inscription classique avec même e-mail (casse différente) -> 422
        $dup = $this->postJson('/api/register', [
            'name' => 'Doublon',
            'email' => '  UNIQUE@tiki.ma ',
            'password' => 'Secret1234!',
            'password_confirmation' => 'Secret1234!',
            'role' => 'host',
        ]);
        $dup->assertStatus(422)->assertJsonValidationErrors(['email']);
        $this->assertSame(1, User::whereRaw('LOWER(email) = ?', ['unique@tiki.ma'])->count());

        // 3. Connexion Google ultérieure en mode voyageur avec le même e-mail -> associe google_id sur le même compte
        $googleUser = new \Laravel\Socialite\Two\User();
        $googleUser->map([
            'id' => 'google-unique-999',
            'name' => 'Premier Compte',
            'email' => 'Unique@tiki.ma',
        ]);
        $googleUser->user = ['email_verified' => true];

        $provider = \Mockery::mock(\Laravel\Socialite\Contracts\Provider::class);
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($googleUser);
        \Laravel\Socialite\Facades\Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

        $stateVoyageur = base64_encode(json_encode(['role' => 'voyageur']));
        $this->get('/auth/google/callback?state=' . urlencode($stateVoyageur))->assertRedirect();

        $this->assertSame(1, User::whereRaw('LOWER(email) = ?', ['unique@tiki.ma'])->count());
        $user = User::where('email', 'unique@tiki.ma')->first();
        $this->assertSame('google-unique-999', $user->google_id);
        $this->assertSame('traveler', $user->effective_role);
    }

    public function test_logout_works_for_both_sanctum_spa_session_and_bearer_token(): void
    {
        $user = User::create([
            'name' => 'Logout User',
            'email' => 'logout@tiki.ma',
            'password' => Hash::make('Secret1234!'),
            'role' => 'traveler',
            'roles' => ['traveler'],
            'active_role' => 'traveler',
        ]);

        // 1. Session SPA (TransientToken, comme après Google OAuth)
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJson(['success' => true]);

        // 2. Token Bearer Sanctum (PersonalAccessToken)
        auth()->forgetGuards();
        $plainTextToken = $user->createToken('test-device')->plainTextToken;
        $this->withHeader('Authorization', 'Bearer ' . $plainTextToken)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJson(['success' => true]);

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_google_oauth_creates_mixte_and_auto_accounts_without_falling_back_to_traveler(): void
    {
        $googleUserMixte = new \Laravel\Socialite\Two\User();
        $googleUserMixte->map([
            'id' => 'google-mixte-111',
            'name' => 'Mixte Google',
            'email' => 'mixtegoogle@gmail.com',
        ]);
        $googleUserMixte->user = ['email_verified' => true];

        $provider = \Mockery::mock(\Laravel\Socialite\Contracts\Provider::class);
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($googleUserMixte);
        \Laravel\Socialite\Facades\Socialite::shouldReceive('driver')->with('google')->andReturn($provider);

        $stateMixte = base64_encode(json_encode(['role' => 'mixte']));
        $this->get('/auth/google/callback?state=' . urlencode($stateMixte))->assertRedirect();

        $mixteUser = User::where('email', 'mixtegoogle@gmail.com')->firstOrFail();
        $this->assertSame('mixte', $mixteUser->role);
        $this->assertSame('mixte', $mixteUser->effective_role);
        $this->assertContains('host', $mixteUser->all_roles);
        $this->assertContains('auto', $mixteUser->all_roles);
        $this->assertContains('traveler', $mixteUser->all_roles);

        // Vérifier /api/me conserve mixte
        $this->actingAs($mixteUser, 'sanctum')
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.role', 'mixte')
            ->assertJsonPath('user.active_role', 'mixte');
    }
}
