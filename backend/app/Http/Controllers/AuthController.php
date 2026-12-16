<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\SignupRequest;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Response;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $credentials = [
            'email' => $validated['email'],
            'password' => $validated['password'],
        ];

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            return response()->json(['message' => 'Invalid email or password.'], 401);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Logged in successfully.',
            'role' => $request->user()->role,
            'email_verified' => $request->user()->hasVerifiedEmail(),
        ]);
    }

    public function signup(SignupRequest $request): JsonResponse
{
    $validated = $request->validated();

    $phoneNumber = $validated['phone_number'];

    if (! str_starts_with($phoneNumber, '+977')) {
        $phoneNumber = '+977' . $phoneNumber;
    }

    $user =User::create([
        'name' => $validated['name'],
        'email' => $validated['email'],
        'password' => Hash::make($validated['password']),
        'phone_number' => $phoneNumber,
    ]);
    Auth::login($user);
    $request->session()->regenerate();

    $verificationEmailSent = true;

    try {
        event(new Registered($user));
    } catch (TransportExceptionInterface $exception) {
        report($exception);
        $verificationEmailSent = false;
    }

    return response()->json([
        'message' => 'Account created',
        'verification_email_sent' => $verificationEmailSent,
    ], 201);
}

    public function logout(Request $request): Response
{
    Auth::logout();

    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return response()->noContent();
}
}