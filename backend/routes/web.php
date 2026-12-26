<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\ApplicationKeyController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\EmailVerificationController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Controllers\OtpLogController;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/csrf-token', function (Request $request) {
    return response()->json([
        'token' => $request->session()->token(),
    ])->header('Cache-Control', 'no-store');
});

Route::middleware(['guest', 'throttle:5,1'])->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/signup', [AuthController::class, 'signup']);
});

Route::get('/account', function (Request $request) {
    $user = $request->user();

    return response()->json([
        ...$user->only(['name', 'email', 'role']),
        'email_verified' => $user->hasVerifiedEmail(),
    ])
        ->header('Cache-Control', 'no-store');
})->middleware('auth');

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth');

Route::post('/forgot-password', [PasswordResetController::class, 'sendResetLink'])
    ->middleware('throttle:5,1');

Route::get('/reset-password/{token}', [PasswordResetController::class, 'redirectToResetForm'])
    ->name('password.reset');

Route::post('/reset-password', [PasswordResetController::class, 'reset'])
    ->middleware('throttle:5,1');

Route::get('/email/verify', [EmailVerificationController::class, 'notice'])
    ->middleware('auth')->name('verification.notice');

Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->middleware(['auth', 'signed:relative', 'throttle:6,1'])->name('verification.verify');

Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
    ->middleware(['auth', 'throttle:6,1'])->name('verification.send');

Route::group([
    'middleware' => ['auth', 'verified'],
    'where' => ['id' => '[0-9]+'],
], function () {
    Route::apiResource('applications', ApplicationController::class)
    ->only(['index', 'store', 'show', 'update', 'destroy'])
    ->parameters(['applications' => 'id']);
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/applications/{id}/keys', [ApplicationKeyController::class, 'index'])
        ->whereNumber('id');

    Route::post('/applications/{id}/keys', [ApplicationKeyController::class, 'store'])
        ->whereNumber('id')
        ->middleware('throttle:20,1');

    Route::patch(
    '/applications/{id}/keys/{keyId}',
    [ApplicationKeyController::class, 'update']
)->whereNumber(['id', 'keyId']);

    Route::delete('/applications/{id}/keys/{keyId}', [ApplicationKeyController::class, 'destroy'])
        ->whereNumber(['id', 'keyId']);
});

Route::prefix('admin')
    ->middleware(['auth', EnsureUserIsAdmin::class])
    ->group(function () {
        Route::get('/check', function () {
            return response()->json(['message' => 'Admin access granted']);
        });
    });
    
Route::get('/otp-logs', [OtpLogController::class, 'index'])
    ->middleware(['auth', 'verified']);
