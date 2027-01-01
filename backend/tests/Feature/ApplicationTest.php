<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApplicationTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_disable_and_enable_access_with_the_same_key(): void
    {
        $owner = User::factory()->create();
        $app = $owner->applications()->create(['name' => 'Shop']);
        $url = '/applications/'.$app->id;
        $secret = $this->actingAs($owner)->postJson($url.'/keys', ['name' => 'Server'])
            ->assertCreated()->json('secret');
        $headers = ['Authorization' => 'Bearer '.$secret];
        $this->actingAs(User::factory()->create())->patchJson($url, ['status' => 'inactive'])->assertNotFound();
        $this->actingAs($owner)->patchJson($url, ['status' => 'inactive'])->assertOk();
        $this->postJson('/api/otp/send', [], $headers)->assertForbidden()
            ->assertJsonPath('message', 'Application is disabled. Enable it to resume API access.');
        $this->assertNull($app->fresh()->last_used_at);
        $this->assertDatabaseHas('application_api_keys', [
            'application_id' => $app->id, 'last_used_at' => null,
        ]);
        $this->actingAs($owner)->patchJson($url, ['name' => 'New shop', 'description' => 'Updated'])
            ->assertOk()->assertJsonPath('status', 'inactive')->assertJsonPath('name', 'New shop');
        $this->patchJson($url, ['status' => 'active'])->assertOk();
        // The key passes authentication and the empty payload reaches validation.
        $this->postJson('/api/otp/send', [], $headers)->assertUnprocessable();
    }

    public function test_last_used_includes_the_utc_offset(): void
    {
        $owner = User::factory()->create();
        $app = $owner->applications()->create(['name' => 'Clock']);
        $app->last_used_at = '2026-12-20 04:40:39';
        $app->save();
        $this->actingAs($owner)->getJson('/applications')->assertOk()
            ->assertJsonPath('0.last_used_at', '2026-12-20T04:40:39.000000Z');
    }

    public function test_application_settings_are_saved_and_validated(): void
    {
        $this->actingAs(User::factory()->create());
        $this->postJson('/applications', ['name' => 'Demo'])
            ->assertCreated()->assertJsonPath('environment', 'sandbox')->assertJsonPath('status', 'active');
        $settings = ['name' => 'Shop', 'environment' => 'production', 'status' => 'inactive'];
        $this->postJson('/applications', $settings)->assertCreated();
        $this->getJson('/applications')->assertOk()->assertJsonFragment($settings);
        $this->postJson('/applications', ['name' => 'Bad', 'environment' => 'other', 'status' => 'other'])
            ->assertJsonValidationErrors(['environment', 'status']);
    }

    public function test_only_the_owner_can_create_and_list_keys_and_the_secret_is_returned_once(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $application = $owner->applications()->create(['name' => 'My Shop']);
        $url = '/applications/'.$application->id.'/keys';

        $this->postJson($url)->assertUnauthorized();
        $this->actingAs($other)->postJson($url)->assertNotFound();
        $this->getJson($url)->assertNotFound();

        $key = $this->actingAs($owner)->postJson($url, ['name' => 'Server'])
            ->assertCreated()->assertJsonPath('name', 'Server')->json();

        $this->assertDatabaseHas('application_api_keys', [
            'id' => $key['id'],
            'application_id' => $application->id,
            'secret_hash' => hash('sha256', $key['secret']),
        ]);
        $this->getJson($url)->assertOk()->assertJsonCount(1)
            ->assertJsonPath('0.prefix', substr($key['secret'], 0, 16))
            ->assertJsonMissingPath('0.secret')
            ->assertJsonMissingPath('0.secret_hash');
    }

    public function test_application_details_are_only_available_to_the_owner(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $application = $owner->applications()->create(['name' => 'My Shop']);

        $this->getJson('/applications/'.$application->id)->assertUnauthorized();
        $this->actingAs($other)->getJson('/applications/'.$application->id)->assertNotFound();
        $this->actingAs($owner)->getJson('/applications/'.$application->id)
            ->assertOk()
            ->assertJsonPath('name', 'My Shop');
    }

    public function test_signed_in_developer_can_create_an_application(): void
    {
        $developer = User::factory()->create();

        $this->actingAs($developer)
            ->postJson('/applications', ['name' => 'My Shop'])
            ->assertCreated();

        $this->assertDatabaseHas('applications', [
            'name' => 'My Shop',
            'user_id' => $developer->id,
        ]);
    }

    public function test_guest_cannot_create_an_application(): void
    {
        $this->postJson('/applications', ['name' => 'My Shop'])
            ->assertUnauthorized();

        $this->assertDatabaseCount('applications', 0);
    }

    public function test_developer_can_only_list_their_own_applications(): void
{
    $developer = User::factory()->create();
    $otherDeveloper = User::factory()->create();

    $ownApp = $developer->applications()->create(['name' => 'My Shop']);
    $otherDeveloper->applications()->create(['name' => 'Other Shop']);

    $this->actingAs($developer)
        ->getJson('/applications')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $ownApp->id);
}

public function test_only_the_application_owner_can_revoke_an_api_key(): void
{
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $application = $owner->applications()->create(['name' => 'My Shop']);
    $keysUrl = '/applications/'.$application->id.'/keys';

    $keyId = $this->actingAs($owner)
        ->postJson($keysUrl, ['name' => 'Test key'])
        ->assertCreated()
        ->json('id');

    $revokeUrl = $keysUrl.'/'.$keyId;

    $this->actingAs($otherUser)->deleteJson($revokeUrl)->assertNotFound();
    $this->assertDatabaseHas('application_api_keys', ['id' => $keyId]);

    $this->actingAs($owner)->deleteJson($revokeUrl)->assertNoContent();
    $this->getJson($keysUrl)->assertOk()->assertJsonCount(1)
        ->assertJsonPath('0.id', $keyId)
        ->assertJsonPath('0.revoked_at', fn ($date) => is_string($date) && $date !== '');
    $this->postJson($keysUrl, ['name' => 'Replacement'])->assertCreated();
    $this->getJson('/applications')->assertOk()
        ->assertJsonPath('0.api_keys_count', 2)
        ->assertJsonPath('0.active_api_keys_count', 1);
}

public function test_application_key_authentication_rejects_revoked_keys(): void
{
    \Illuminate\Support\Facades\Route::get(
        '/_test/application-key',
        fn (\Illuminate\Http\Request $request) => response()->json([
            'application_id' => $request->attributes->get('application_id'),
        ])
    )->middleware(\App\Http\Middleware\AuthenticateApplicationKey::class);

    $owner = User::factory()->create();
    $application = $owner->applications()->create(['name' => 'My Shop']);
    $keysUrl = '/applications/'.$application->id.'/keys';

    $this->getJson('/_test/application-key')->assertUnauthorized()
        ->assertJsonPath('message', 'Invalid API key.');
    $this->getJson('/_test/application-key', ['Authorization' => 'Bearer otpg_'.str_repeat('0', 64)])
        ->assertUnauthorized()->assertJsonPath('message', 'Invalid API key.');

    $key = $this->actingAs($owner)->postJson($keysUrl)
        ->assertCreated()
        ->json();

    $headers = ['Authorization' => 'Bearer '.$key['secret']];

    $this->getJson('/_test/application-key', $headers)
        ->assertOk()
        ->assertJsonPath('application_id', $application->id);

    $this->deleteJson($keysUrl.'/'.$key['id'])->assertNoContent();

    $this->getJson('/_test/application-key', $headers)->assertUnauthorized()
        ->assertJsonPath('message', 'API key has been revoked.');
    $application->update(['status' => 'inactive']);
    $this->getJson('/_test/application-key', $headers)->assertUnauthorized()
        ->assertJsonPath('message', 'API key has been revoked.');
}

public function test_otp_send_creates_a_challenge_for_the_authenticated_application(): void
{
    \Illuminate\Support\Facades\Event::fake([
    \App\Events\OtpDeliveryRequested::class,
    ]);

    $owner = User::factory()->create();
    $application = $owner->applications()->create([
        'name' => 'My Shop',
        'environment' => 'production',
    ]);
    $payload = ['recipient' => '+12025550123'];

    $this->postJson('/api/otp/send', $payload)->assertUnauthorized();
    $this->assertDatabaseCount('otp_challenges', 0);

    $key = $this->actingAs($owner)
        ->postJson('/applications/'.$application->id.'/keys')
        ->assertCreated()
        ->json('secret');

    $challenge = $this->postJson('/api/otp/send', $payload, [
        'Authorization' => 'Bearer '.$key,
    ])->assertCreated()->assertJsonStructure([
        'challenge_id',
        'expires_at',
    ])->assertJsonMissingPath('code')->json();

    $this->assertDatabaseHas('otp_challenges', [
        'id' => $challenge['challenge_id'],
        'application_id' => $application->id,
        'recipient' => $payload['recipient'],
    ]);

    \Illuminate\Support\Facades\Event::assertDispatched(
    \App\Events\OtpDeliveryRequested::class,
    fn ($event) => $event->challengeId === $challenge['challenge_id']
        && $event->recipient === $payload['recipient']
        && preg_match('/\A[0-9]{6}\z/', $event->code) === 1
);
}

public function test_otp_verify_accepts_a_code_only_once(): void
{
    $owner = User::factory()->create();
    $application = $owner->applications()->create([
        'name' => 'My Shop',
        'environment' => 'production',
    ]);

    $key = $this->actingAs($owner)
        ->postJson('/applications/'.$application->id.'/keys')
        ->assertCreated()
        ->json('secret');

    $challengeId = (string) \Illuminate\Support\Str::uuid();
    $code = '012345';

    \Illuminate\Support\Facades\DB::table('otp_challenges')->insert([
        'id' => $challengeId,
        'application_id' => $application->id,
        'recipient' => '+12025550123',
        'code_hash' => hash_hmac('sha256', $challengeId.':'.$code, config('app.key')),
        'expires_at' => now()->addMinutes(5),
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $payload = ['challenge_id' => $challengeId, 'code' => $code];
    $headers = ['Authorization' => 'Bearer '.$key];

    $this->postJson('/api/otp/verify', $payload, $headers)
        ->assertOk()
        ->assertJsonPath('verified', true);

    $this->postJson('/api/otp/verify', $payload, $headers)
        ->assertUnprocessable()
        ->assertJsonPath('verified', false);
}

public function test_otp_verify_rejects_expired_and_locked_challenges(): void
{
    $owner = User::factory()->create();
    $application = $owner->applications()->create([
    'name' => 'My Shop',
    'environment' => 'production',
]);
    $key = $this->actingAs($owner)
        ->postJson('/applications/'.$application->id.'/keys')
        ->assertCreated()
        ->json('secret');

    $headers = ['Authorization' => 'Bearer '.$key];
    $url = '/api/otp/verify';
    $correctCode = '012345';
    $now = now();

    $expiredId = (string) \Illuminate\Support\Str::uuid();
    $activeId = (string) \Illuminate\Support\Str::uuid();

    foreach ([
        $expiredId => $now->copy()->subSecond(),
        $activeId => $now->copy()->addMinutes(5),
    ] as $id => $expiresAt) {
        \Illuminate\Support\Facades\DB::table('otp_challenges')->insert([
            'id' => $id,
            'application_id' => $application->id,
            'recipient' => '+12025550123',
            'code_hash' => hash_hmac('sha256', $id.':'.$correctCode, config('app.key')),
            'expires_at' => $expiresAt,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }

    $this->postJson($url, ['challenge_id' => $expiredId, 'code' => $correctCode], $headers)
        ->assertUnprocessable()
        ->assertJsonPath('verified', false);

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $this->postJson($url, ['challenge_id' => $activeId, 'code' => '999999'], $headers)
            ->assertUnprocessable()
            ->assertJsonPath('verified', false);
    }

    $this->assertDatabaseHas('otp_challenges', [
        'id' => $activeId,
        'failed_attempts' => 5,
        'consumed_at' => null,
    ]);

    $this->postJson($url, ['challenge_id' => $activeId, 'code' => $correctCode], $headers)
        ->assertUnprocessable()
        ->assertJsonPath('verified', false);
}

public function test_generated_otp_can_be_verified_from_the_delivery_event(): void
{
    $events = \Illuminate\Support\Facades\Event::fake([
        \App\Events\OtpDeliveryRequested::class,
    ]);

    $owner = User::factory()->create();
    $application = $owner->applications()->create([
    'name' => 'My Shop',
    'environment' => 'production',
]);
    $key = $this->actingAs($owner)
        ->postJson('/applications/'.$application->id.'/keys')
        ->assertCreated()
        ->json('secret');

    $headers = ['Authorization' => 'Bearer '.$key];

    $challengeId = $this->postJson('/api/otp/send', [
        'recipient' => '+12025550123',
    ], $headers)->assertCreated()->json('challenge_id');

    $events->assertDispatchedTimes(\App\Events\OtpDeliveryRequested::class, 1);
    $delivery = $events->dispatched(\App\Events\OtpDeliveryRequested::class)->first()[0];

    $this->postJson('/api/otp/verify', [
        'challenge_id' => $challengeId,
        'code' => $delivery->code,
    ], $headers)->assertOk()->assertJsonPath('verified', true);
}
}
