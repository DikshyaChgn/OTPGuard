<?php

use App\Http\Controllers\OtpController;
use App\Http\Middleware\AuthenticateApplicationKey;
use Illuminate\Support\Facades\Route;

Route::post('/otp/send', [OtpController::class, 'send'])
    ->middleware(['throttle:10,1', AuthenticateApplicationKey::class]);

Route::post('/otp/verify', [OtpController::class, 'verify'])
    ->middleware(['throttle:10,1', AuthenticateApplicationKey::class]);