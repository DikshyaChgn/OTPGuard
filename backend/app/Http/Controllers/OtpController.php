<?php

namespace App\Http\Controllers;
use App\Events\OtpDeliveryRequested;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OtpController extends Controller
{
    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'recipient' => ['required', 'string', 'regex:/^\+[1-9][0-9]{7,14}$/D'],
        ]);

        $environment = $request->attributes->get('environment');

if (!in_array($environment, ['sandbox', 'production'], true)) {
    return response()->json([
        'message' => 'Invalid application environment.',
    ], 403);
}

$challengeId = (string) Str::uuid();

$code = $environment === 'sandbox'
    ? '123456'
    : str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $createdAt = now();
        $expiresAt = $createdAt->copy()->addMinutes(5);

        DB::table('otp_challenges')->insert([
            'id' => $challengeId,
            'application_id' => $request->attributes->get('application_id'),
            'recipient' => $validated['recipient'],
            'environment' => $environment,
            'delivery_status' => $environment === 'sandbox'
                ? 'simulated'
                : 'pending',
            'code_hash' => hash_hmac('sha256', $challengeId.':'.$code, config('app.key')),
            'expires_at' => $expiresAt,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
        if ($environment === 'production') {
            event(new OtpDeliveryRequested(
                $challengeId,
                $validated['recipient'],
                $code
            ));
        }

        return response()->json([
            'challenge_id' => $challengeId,
            'environment' => $environment,
            'expires_at' => $expiresAt->copy()->setTimezone('Asia/Kathmandu')->toISOString(true),
            'expires_at_display' => $expiresAt->copy()
                ->setTimezone('Asia/Kathmandu')
                ->format('F j \a\t g:i:s A \i\n \N\e\p\a\l'),
        ], 201);
    }

    public function verify(Request $request): JsonResponse
{
    $validated = $request->validate([
        'challenge_id' => ['required', 'uuid'],
        'code' => ['required', 'string', 'regex:/\A[0-9]{6}\z/'],
    ]);

    $verified = DB::transaction(function () use ($request, $validated) {
       $query = DB::table('otp_challenges')
    ->where('id', $validated['challenge_id'])
    ->where('application_id', $request->attributes->get('application_id'))
    ->where('environment', $request->attributes->get('environment'));
    
        $challenge = $query->lockForUpdate()->first();
        $now = now();

        if (
            $challenge === null
            || $challenge->consumed_at !== null
            || $challenge->failed_attempts >= 5
            || $now->greaterThanOrEqualTo($challenge->expires_at)
        ) {
            return false;
        }

        $submittedHash = hash_hmac(
            'sha256',
            $challenge->id.':'.$validated['code'],
            config('app.key')
        );

        if (!hash_equals($challenge->code_hash, $submittedHash)) {
            $query->increment('failed_attempts', 1, ['updated_at' => $now]);

            return false;
        }

        $query->update(['consumed_at' => $now, 'updated_at' => $now]);

        return true;
    });

    return response()->json(['verified' => $verified], $verified ? 200 : 422);
}
}