<?php

namespace App\Listeners;

use App\Events\OtpDeliveryRequested;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SendOtpSms
{
    public function handle(OtpDeliveryRequested $event): void
    {
        $token = config('services.sociair.token');

        if (!is_string($token) || $token === '') {
            throw new RuntimeException('Sociair API token is missing.');
        }

        // OTPGuard receives +977 followed by the 10-digit Nepal mobile number.
        if (!preg_match('/^\+977(\d{10})$/D', $event->recipient, $matches)) {
            throw new RuntimeException('Sociair delivery requires a Nepal mobile number.');
        }

        $response = Http::withToken($token)
            ->acceptJson()
            ->timeout(10)
            ->post(config('services.sociair.url'), [
                'mobile' => $matches[1],
                'message' => "Your OTPGuard verification code is {$event->code}.",
            ]);

        if (!$response->successful() || $response->json('status') !== 0) {
            throw new RuntimeException('Sociair did not accept the SMS.');
        }
    }
}