<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApplicationTest extends TestCase
{
    use RefreshDatabase;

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
    $this->getJson($keysUrl)->assertOk()->assertJsonCount(0);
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

    $this->getJson('/_test/application-key')->assertUnauthorized();

    $key = $this->actingAs($owner)->postJson($keysUrl)
        ->assertCreated()
        ->json();

    $headers = ['Authorization' => 'Bearer '.$key['secret']];

    $this->getJson('/_test/application-key', $headers)
        ->assertOk()
        ->assertJsonPath('application_id', $application->id);

    $this->deleteJson($keysUrl.'/'.$key['id'])->assertNoContent();

    $this->getJson('/_test/application-key', $headers)->assertUnauthorized();
}
}
