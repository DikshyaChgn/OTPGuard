<?php

namespace App\Listeners;

use App\Events\OtpDeliveryRequested;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SendOtpSms
{
    public function handle(OtpDeliveryRequested $event): void
    {
        $token = config('services.sociair.token');

        if (!is_string($token) || $token === '') {
            $this->updateStatus($event->challengeId, 'failed');

            throw new RuntimeException('Sociair API token is missing.');
        }

        if (!preg_match('/^\+977(\d{10})$/D', $event->recipient, $matches)) {
            $this->updateStatus($event->challengeId, 'failed');

            throw new RuntimeException('Sociair delivery requires a Nepal mobile number.');
        }

        try {
            $response = Http::withToken($token)
                ->acceptJson()
                ->timeout(10)
                ->post(config('services.sociair.url'), [
                    'mobile' => $matches[1],
                    'message' => "Your OTPGuard verification code is {$event->code}.",
                ]);
        } catch (ConnectionException $exception) {
            $this->updateStatus($event->challengeId, 'unknown');

            throw new RuntimeException('Could not confirm SMS sending status.');
        }

        if (!$response->successful() || $response->json('status') !== 0) {
            $this->updateStatus($event->challengeId, 'failed');

            throw new RuntimeException('Sociair did not confirm SMS acceptance.');
        }

        $this->updateStatus($event->challengeId, 'sent');
    }

    private function updateStatus(string $challengeId, string $status): void
    {
        DB::table('otp_challenges')
            ->where('id', $challengeId)
            ->update([
                'delivery_status' => $status,
            ]);
    }
}