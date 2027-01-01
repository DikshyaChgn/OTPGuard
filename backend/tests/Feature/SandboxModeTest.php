<?php

namespace Tests\Feature;

use App\Models\User;
use App\Events\OtpDeliveryRequested;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class SandboxModeTest extends TestCase
{
    use RefreshDatabase;

    public function test_sandbox_otp_can_be_verified_without_sending_sms(): void
    {
        Event::fake([OtpDeliveryRequested::class]);

        $owner = User::factory()->create();

        $application = $owner->applications()->create([
            'name' => 'Sandbox Test',
            'environment' => 'sandbox',
        ]);

        $key = $this->actingAs($owner)
            ->postJson('/applications/'.$application->id.'/keys')
            ->assertCreated()
            ->json('secret');

        $headers = [
            'Authorization' => 'Bearer '.$key,
        ];

        $challengeId = $this->postJson('/api/otp/send', [
            'recipient' => '+12025550123',
        ], $headers)
            ->assertCreated()
            ->assertJsonPath('environment', 'sandbox')
            ->json('challenge_id');

        Event::assertNotDispatched(OtpDeliveryRequested::class);

        $this->assertDatabaseHas('otp_challenges', [
            'id' => $challengeId,
            'environment' => 'sandbox',
            'delivery_status' => 'simulated',
        ]);

        $this->postJson('/api/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => '123456',
        ], $headers)
            ->assertOk()
            ->assertJsonPath('verified', true);

        // OTP cannot be reused
        $this->postJson('/api/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => '123456',
        ], $headers)
            ->assertUnprocessable()
            ->assertJsonPath('verified', false);
    }

    private function createSandboxChallenge(): array
{
    Event::fake([OtpDeliveryRequested::class]);

    $owner = User::factory()->create();

    $application = $owner->applications()->create([
        'name' => 'Sandbox Test',
        'environment' => 'sandbox',
    ]);

    $key = $this->actingAs($owner)
        ->postJson('/applications/'.$application->id.'/keys')
        ->assertCreated()
        ->json('secret');

    $headers = [
        'Authorization' => 'Bearer '.$key,
    ];

    $challengeId = $this->postJson('/api/otp/send', [
        'recipient' => '+12025550123',
    ], $headers)
        ->assertCreated()
        ->json('challenge_id');

    return [$application, $headers, $challengeId];
}

public function test_sandbox_otp_expires(): void
{
    [, $headers, $challengeId] = $this->createSandboxChallenge();

    $this->travel(5)->minutes();

    $this->postJson('/api/otp/verify', [
        'challenge_id' => $challengeId,
        'code' => '123456',
    ], $headers)
        ->assertUnprocessable()
        ->assertJsonPath('verified', false);

    $this->travelBack();
}

public function test_sandbox_otp_is_blocked_after_five_failed_attempts(): void
{
    [, $headers, $challengeId] = $this->createSandboxChallenge();

    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => '999999',
        ], $headers)
            ->assertUnprocessable()
            ->assertJsonPath('verified', false);
    }

    $this->assertDatabaseHas('otp_challenges', [
        'id' => $challengeId,
        'failed_attempts' => 5,
        'consumed_at' => null,
    ]);

    // Even the correct OTP must now be rejected
    $this->postJson('/api/otp/verify', [
        'challenge_id' => $challengeId,
        'code' => '123456',
    ], $headers)
        ->assertUnprocessable()
        ->assertJsonPath('verified', false);
}

public function test_sandbox_otp_cannot_be_verified_in_production(): void
{
    [$application, $headers, $challengeId] =
        $this->createSandboxChallenge();

    $application->update([
        'environment' => 'production',
    ]);

    $this->postJson('/api/otp/verify', [
        'challenge_id' => $challengeId,
        'code' => '123456',
    ], $headers)
        ->assertUnprocessable()
        ->assertJsonPath('verified', false);
}

public function test_sandbox_activity_is_excluded_from_delivery_statistics(): void
{
    [, , $challengeId] = $this->createSandboxChallenge();

    $this->getJson('/otp-logs')
        ->assertOk()
        ->assertJsonPath('summary.total_requests', 1)
        ->assertJsonPath('summary.simulated', 1)
        ->assertJsonPath('summary.sent', 0)
        ->assertJsonPath('today.sent', 0)
        ->assertJsonPath('today.failed', 0)
        ->assertJsonPath('weekly_activity.6.sent', 0);

    $this->getJson('/otp-logs?environment=sandbox')
        ->assertOk()
        ->assertJsonPath('logs.total', 1)
        ->assertJsonPath('logs.data.0.challenge_id', $challengeId);

    $this->getJson('/otp-logs?environment=production')
        ->assertOk()
        ->assertJsonPath('logs.total', 0);
}

}