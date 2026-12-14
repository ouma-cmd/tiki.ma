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
}
