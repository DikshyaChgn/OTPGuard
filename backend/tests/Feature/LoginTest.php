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
        ])->assertOk();

        $this->assertAuthenticatedAs($user);
    }
}