<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApplicationKey
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = $request->bearerToken();

        // Validate API key format
        if (!is_string($secret) ||
            !preg_match('/\Aotpg_[a-f0-9]{64}\z/', $secret)) {
            return response()->json([
                'message' => 'Invalid API key.',
            ], 401);
        }

        // Match the full credential before reporting its status
        $key = DB::table('application_api_keys')
            ->join(
                'applications',
                'application_api_keys.application_id',
                '=',
                'applications.id'
            )
            ->where('application_api_keys.secret_hash', hash('sha256', $secret))
            ->select(
                    'application_api_keys.revoked_at',
                    'applications.status',
                    'applications.environment',
                    'application_api_keys.id as key_id',
                    'application_api_keys.application_id'
                )
            ->first();

        if ($key === null) {
            return response()->json([
                'message' => 'Invalid API key.',
            ], 401);
        }

        if ($key->revoked_at !== null) {
            return response()->json(['message' => 'API key has been revoked.'], 401);
        }

        if ($key->status !== 'active') {
            return response()->json([
                'message' => 'Application is disabled. Enable it to resume API access.',
            ], 403);
        }

        $now = now();

        // Update API key last-used timestamp
        DB::table('application_api_keys')
            ->where('id', $key->key_id)
            ->update([
                'last_used_at' => $now,
            ]);

        // Update application last-used timestamp
        DB::table('applications')
            ->where('id', $key->application_id)
            ->update([
                'last_used_at' => $now,
            ]);

        // Pass the authenticated IDs to the controller
        $request->attributes->set('application_id', $key->application_id);
        $request->attributes->set('api_key_id', $key->key_id);
        $request->attributes->set('environment', $key->environment);

        return $next($request);
    }
}