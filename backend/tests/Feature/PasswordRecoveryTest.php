<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordRecoveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_password_reset_link_works_once(): void
    {
        Notification::fake();
        $user = User::factory()->create(['remember_token' => 'old-token']);

        $this->postJson('/forgot-password', ['email' => $user->email])->assertOk()
            ->assertJsonPath('message', 'We’ve emailed you a password reset link.');
        $this->postJson('/forgot-password', ['email' => 'unknown@example.com'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
        Notification::assertSentTo($user, ResetPassword::class);
        $notification = Notification::sent($user, ResetPassword::class)->sole();

        $this->get($notification->toMail($user)->actionUrl)->assertRedirect(
            rtrim(config('app.frontend_url'), '/').'/reset-password?'.http_build_query([
                'token' => $notification->token,
                'email' => $user->email,
            ]),
        );

        $payload = [
            'email' => $user->email,
            'token' => $notification->token,
            'password' => 'UpdatedPassword123!',
            'password_confirmation' => 'UpdatedPassword123!',
        ];
        $this->postJson('/reset-password', $payload)->assertOk();
        $this->assertTrue(Hash::check($payload['password'], $user->refresh()->password));
        $this->assertNotSame('old-token', $user->getRememberToken());
        $this->postJson('/reset-password', $payload)->assertUnprocessable();
    }
}
