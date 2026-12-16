<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_signup_sends_a_signed_link_and_requires_verification_for_applications(): void
    {
        Notification::fake();

        $this->postJson('/signup', [
            'name' => 'Developer',
            'email' => 'developer@example.test',
            'phone_number' => '9841234567',
            'password' => 'test-password',
            'password_confirmation' => 'test-password',
        ])->assertCreated()->assertJsonPath('verification_email_sent', true);

        $user = User::where('email', 'developer@example.test')->firstOrFail();
        $this->assertFalse($user->hasVerifiedEmail());
        $this->getJson('/applications')->assertForbidden();

        Notification::assertSentTo($user, VerifyEmail::class);
        $notification = Notification::sent($user, VerifyEmail::class)->first();
        $url = $notification->toMail($user)->actionUrl;
        $this->assertSame('/verify-email', parse_url($url, PHP_URL_PATH));
        parse_str(parse_url($url, PHP_URL_QUERY), $query);
        $link = $query['link'];

        $this->getJson($link.'&changed=1')->assertForbidden();
        $this->actingAs(User::factory()->unverified()->create())
            ->getJson($link)->assertForbidden();
        $this->actingAs($user)->getJson($link)->assertOk();
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $this->getJson('/applications')->assertOk();
    }

    public function test_unverified_users_can_resend_the_verification_email(): void
    {
        Notification::fake();
        $user = User::factory()->unverified()->create();

        $this->postJson('/email/verification-notification')->assertUnauthorized();
        $this->actingAs($user)->postJson('/email/verification-notification')->assertOk();
        Notification::assertSentTo($user, VerifyEmail::class);
    }
}
