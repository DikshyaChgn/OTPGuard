<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class OtpLogTest extends TestCase
{
    use RefreshDatabase;

    public function test_developer_can_search_filter_and_paginate_otp_logs(): void
    {
        $developer = User::factory()->create();
        $otherDeveloper = User::factory()->create();

        $application = $developer->applications()->create([
            'name' => 'Test Application',
        ]);

        $otherApplication = $otherDeveloper->applications()->create([
            'name' => 'Other Application',
        ]);

        // Create 12 OTP records for the developer
        for ($i = 0; $i < 12; $i++) {
            DB::table('otp_challenges')->insert([
                'id' => (string) Str::uuid(),
                'application_id' => $application->id,
                'recipient' => '+97798000000' . str_pad(
                    (string) $i, 2, '0', STR_PAD_LEFT
                ),
                'code_hash' => hash('sha256', 'test-code'),
                'delivery_status' => 'sent',
                'expires_at' => now()->addMinutes(5),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Create one OTP belonging to another developer
        DB::table('otp_challenges')->insert([
            'id' => (string) Str::uuid(),
            'application_id' => $otherApplication->id,
            'recipient' => '+9779811111111',
            'code_hash' => hash('sha256', 'test-code'),
            'delivery_status' => 'sent',
            'expires_at' => now()->addMinutes(5),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Guest cannot access OTP logs
        $this->getJson('/otp-logs')->assertUnauthorized();

        $this->actingAs($developer);

        // Test ownership and pagination
        $this->getJson('/otp-logs')
            ->assertOk()
            ->assertJsonPath('summary.total_requests', 12)
            ->assertJsonPath('summary.sent', 12)
            ->assertJsonPath('logs.total', 12)
            ->assertJsonPath('logs.last_page', 2)
            ->assertJsonCount(10, 'logs.data')
            ->assertJsonMissingPath('logs.data.0.code_hash');

        // Test second page
        $this->getJson('/otp-logs?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'logs.data');

        // Test phone number search
        $this->getJson('/otp-logs?search=9800000001')
            ->assertOk()
            ->assertJsonPath('logs.total', 1);

        // Test status filtering
        $this->getJson('/otp-logs?status=sent')
            ->assertOk()
            ->assertJsonPath('logs.total', 12);

        $this->getJson('/otp-logs?status=verified')
            ->assertOk()
            ->assertJsonPath('logs.total', 0);

        // Test application filtering
        $this->getJson('/otp-logs?application_id='.$application->id)
            ->assertOk()
            ->assertJsonPath('logs.total', 12);

        // Test that another developer's logs cannot be accessed
        $this->getJson('/otp-logs?application_id='.$otherApplication->id)
            ->assertOk()
            ->assertJsonPath('logs.total', 0);
    }
}