<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_cannot_log_in_with_wrong_password(): void
{
    $user = User::factory()->create([
        'password' => Hash::make('test-password'),
    ]);

    $this->postJson('/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ])->assertUnauthorized();

    $this->assertGuest();
}

    public function test_user_can_log_in_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('test-password'),
        ]);

        $this->postJson('/login', [
            'email' => $user->email,
            'password' => 'test-password',
        ])->assertOk()
            ->assertJsonPath('role', 'user')
            ->assertCookieMissing(auth()->guard()->getRecallerName());

        $this->assertAuthenticatedAs($user);
    }

    public function test_logout_ends_the_session_and_rotates_the_remember_token(): void
    {
        $user = User::factory()->create(['remember_token' => 'old-token']);

        $this->actingAs($user)->postJson('/logout')->assertNoContent();

        $this->assertGuest();
        $this->assertNotSame('old-token', $user->refresh()->getRememberToken());
        $this->getJson('/applications')->assertUnauthorized();
    }

    public function test_user_can_choose_to_be_remembered(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('test-password'),
        ]);

        $this->postJson('/login', [
            'email' => $user->email,
            'password' => 'test-password',
            'remember' => true,
        ])->assertOk()
            ->assertCookie(auth()->guard()->getRecallerName());

        $this->assertAuthenticatedAs($user);
        $this->assertNotEmpty($user->refresh()->getRememberToken());
    }

    public function test_admin_login_returns_role_and_allows_admin_access(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'password' => Hash::make('test-admin-password'),
        ]);

        $this->postJson('/login', [
            'email' => $admin->email,
            'password' => 'test-admin-password',
        ])->assertOk()->assertJsonPath('role', 'admin');

        $this->getJson('/account')->assertOk()->assertJsonPath('role', 'admin');
        $this->getJson('/admin/check')->assertOk();
    }

    public function test_admin_route_requires_an_admin_session(): void
    {
        $this->getJson('/admin/check')->assertUnauthorized();

        $this->actingAs(User::factory()->create())
            ->getJson('/admin/check')
            ->assertForbidden();
    }
}
