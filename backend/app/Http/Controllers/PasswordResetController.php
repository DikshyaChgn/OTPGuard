<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PasswordResetController extends Controller
{
    //
    public function sendResetLink(Request $request): JsonResponse
{
    $validated = $request->validate([
        'email' => ['required', 'email', 'max:255'],
    ]);

    $status = Password::sendResetLink($validated);

    if ($status !== Password::RESET_LINK_SENT) {
        throw ValidationException::withMessages([
            'email' => __($status),
        ]);
    }

    return response()->json([
        'message' => 'We’ve emailed you a password reset link.',
    ]);
}

public function redirectToResetForm(Request $request, string $token): RedirectResponse
{
    $query = http_build_query([
        'token' => $token,
        'email' => $request->query('email'),
    ]);

    $frontendUrl = rtrim(config('app.frontend_url'), '/');

    return redirect()->away($frontendUrl . '/reset-password?' . $query);
}

public function reset(Request $request): JsonResponse
{
    $validated = $request->validate([
        'email' => ['required', 'email', 'max:255'],
        'token' => ['required', 'string'],
        'password' => ['required', 'string', 'min:8', 'confirmed'],
    ]);

    $status = Password::reset($validated, function (User $user, string $password) {
        $user->forceFill(['password' => $password]);
        $user->setRememberToken(Str::random(60));
        $user->save();

        event(new PasswordReset($user));
    });

    if ($status !== Password::PASSWORD_RESET) {
        return response()->json([
            'message' => 'This reset link is invalid or expired. Request a new one.',
        ], 422);
    }

    return response()->json([
        'message' => 'Password updated. You can now log in.',
    ]);
}
}
