<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/csrf-token', function (Request $request) {
    return response()->json([
        'token' => $request->session()->token(),
    ])->header('Cache-Control', 'no-store');
});

Route::post('/login', function (Request $request) {
    $credentials = $request->validate([
        'email' => ['required', 'string', 'email'],
        'password' => ['required', 'string'],
    ]);

    if (! Auth::attempt($credentials)) {
        return response()->json(['message' => 'Invalid email or password.'], 401);
    }

    $request->session()->regenerate();

    return response()->json(['message' => 'Logged in successfully.']);
})->middleware('throttle:5,1');