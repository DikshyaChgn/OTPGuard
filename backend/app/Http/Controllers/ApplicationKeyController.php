<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class ApplicationKeyController extends Controller
{
    // Retrieve all API keys
    public function index(Request $request, string $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

        $keys = DB::table('application_api_keys')
            ->where('application_id', $application->id)
            ->latest('id')
            ->get([
                'id',
                'name',
                'prefix',
                'created_at',
                'last_used_at',
                'revoked_at',
            ]);

        return response()->json($keys)
            ->header('Cache-Control', 'no-store');
    }

    // Create an API key
    public function store(Request $request, string $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

        $validated = $request->validate([
            'name' => ['nullable', 'string', 'max:100'],
        ]);

        $secret = 'otpg_' . bin2hex(random_bytes(32));

        $key = [
            'name' => $validated['name'] ?? null,
            'prefix' => substr($secret, 0, 16),
            'created_at' => now(),
            'last_used_at' => null,
            'revoked_at' => null,
        ];

        $key['id'] = DB::table('application_api_keys')->insertGetId([
            ...$key,
            'application_id' => $application->id,
            'secret_hash' => hash('sha256', $secret),
        ]);

        return response()->json([
            ...$key,
            'secret' => $secret,
        ], 201)->header('Cache-Control', 'no-store');
    }

    // Rename an active API key
    public function update(
        Request $request,
        string $id,
        string $keyId
    ): JsonResponse {
        $application = $request->user()->applications()->findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $query = DB::table('application_api_keys')
            ->where('application_id', $application->id)
            ->where('id', $keyId)
            ->whereNull('revoked_at');

        abort_if(!$query->exists(), 404);

        $query->update([
            'name' => $validated['name'],
        ]);

        return response()->json([
            'message' => 'API key renamed successfully.',
        ]);
    }

    // Revoke an API key
    public function destroy(
        Request $request,
        string $id,
        string $keyId
    ): Response {
        $application = $request->user()->applications()->findOrFail($id);

        $revoked = DB::table('application_api_keys')
            ->where('application_id', $application->id)
            ->where('id', $keyId)
            ->whereNull('revoked_at')
            ->update([
                'revoked_at' => now(),
            ]);

        abort_if($revoked === 0, 404);

        return response()->noContent();
    }
}