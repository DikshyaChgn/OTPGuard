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

        if (!is_string($secret) || !preg_match('/\Aotpg_[a-f0-9]{64}\z/', $secret)) {
            return response()->json(['message' => 'Invalid API key.'], 401);
        }

        $applicationId = DB::table('application_api_keys')
            ->where('secret_hash', hash('sha256', $secret))
            ->value('application_id');

        if ($applicationId === null) {
            return response()->json(['message' => 'Invalid API key.'], 401);
        }

        $request->attributes->set('application_id', $applicationId);

        return $next($request);
    }
}