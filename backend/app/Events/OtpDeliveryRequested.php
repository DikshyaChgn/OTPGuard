<?php

namespace App\Events;

class OtpDeliveryRequested
{
    public function __construct(
        public readonly string $challengeId,
        public readonly string $recipient,
        public readonly string $code,
    ) {}
}