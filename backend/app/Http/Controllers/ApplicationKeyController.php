<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class ApplicationKeyController extends Controller
{
    public function index(Request $request, string $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

        $keys = DB::table('application_api_keys')
            ->where('application_id', $application->id)
            ->latest('id')
            ->get(['id', 'name', 'prefix', 'created_at']);

        return response()->json($keys);
    }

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
        ];

        $key['id'] = DB::table('application_api_keys')->insertGetId([
            ...$key,
            'application_id' => $application->id,
            'secret_hash' => hash('sha256', $secret),
        ]);

        return response()->json([...$key, 'secret' => $secret], 201)
            ->header('Cache-Control', 'no-store');
    }

    public function destroy(Request $request, string $id, string $keyId): Response
    {
        $application = $request->user()->applications()->findOrFail($id);

        $deleted = DB::table('application_api_keys')
            ->where('application_id', $application->id)
            ->where('id', $keyId)
            ->delete();

        abort_if($deleted === 0, 404);

        return response()->noContent();
    }
}

