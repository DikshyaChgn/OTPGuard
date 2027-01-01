<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreApplicationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ApplicationController extends Controller
{
    // Retrieve applications with total and active API key counts
    public function index(Request $request): JsonResponse
    {
        $applications = $request->user()->applications()
            ->select('applications.*')
            ->addSelect([
                'api_keys_count' => DB::table('application_api_keys')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn(
                        'application_api_keys.application_id',
                        'applications.id'
                    ),
                'active_api_keys_count' => DB::table('application_api_keys')
                    ->selectRaw('COUNT(*)')
                    ->whereColumn(
                        'application_api_keys.application_id',
                        'applications.id'
                    )
                    ->whereNull('revoked_at'),
            ])
            ->latest()
            ->get();

        return response()->json($applications);
    }

    // Create an application
    public function store(StoreApplicationRequest $request): JsonResponse
    {
        $application = $request->user()->applications()
            ->create($request->validated() + ['environment' => 'sandbox']);

        return response()->json($application->refresh(), 201);
    }

    // Retrieve an individual application
    public function show(Request $request, string $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

        return response()->json($application);
    }

    // Edit application details or status
    public function update(Request $request, string $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

       $validated = $request->validate([
    'name' => ['sometimes', 'required', 'string', 'max:255'],
    'description' => ['sometimes', 'nullable', 'string', 'max:1000'],
    'environment' => ['sometimes', 'required', 'in:sandbox,production'],
    'status' => ['sometimes', 'required', 'in:active,inactive'],
]);

        $application->update($validated);

        return response()->json($application);
    }

    // Safely delete an application
    public function destroy(Request $request, string $id): JsonResponse
    {
        return DB::transaction(function () use ($request, $id) {
            $application = $request->user()->applications()
                ->lockForUpdate()
                ->findOrFail($id);

            $hasOtpLogs = DB::table('otp_challenges')
                ->where('application_id', $application->id)
                ->exists();

            if ($hasOtpLogs) {
                return response()->json([
                    'message' => 'This application has OTP history and cannot be deleted. Keep it inactive instead.',
                ], 409);
            }

            $application->delete();

            return response()->json([
                'message' => 'Application deleted successfully.',
            ]);
        });
    }
}