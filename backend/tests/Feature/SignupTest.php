<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SignupTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_sign_up_with_valid_details(): void
    {
        $password = 'SignupTest123!';

        $this->postJson('/signup', [
            'name' => 'Signup Test',
            'email' => 'signup-test@example.com',
            'phone_number' => '9841234567',
            'password' => $password,
            'password_confirmation' => $password,
        ])->assertCreated();

        $user = User::where('email', 'signup-test@example.com')->firstOrFail();
        $this->assertSame('Signup Test', $user->name);
        $this->assertSame('+9779841234567', $user->phone_number);
        $this->assertTrue(Hash::check($password, $user->password));
    }

    public function test_user_cannot_sign_up_with_an_existing_email(): void
{
    $existingUser = User::factory()->create();

    $this->postJson('/signup', [
        'name' => 'Another User',
        'email' => $existingUser->email,
        'phone_number' => '9841234567',
        'password' => 'SignupTest123!',
        'password_confirmation' => 'SignupTest123!',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    $this->assertDatabaseCount('users', 1);
}
}