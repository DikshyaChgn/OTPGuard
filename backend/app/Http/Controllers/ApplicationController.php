<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreApplicationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApplicationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $applications = $request->user()->applications()->latest()->get();

        return response()->json($applications);
    }

    public function store(StoreApplicationRequest $request): JsonResponse
{
    $application = $request->user()->applications()->create($request->validated());

    return response()->json($application, 201);
}

    public function show(Request $request, string $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

        return response()->json($application);
    }
}