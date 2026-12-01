<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/csrf-token', function (Request $request) {
    return response()->json([
        'token' => $request->session()->token(),
    ])->header('Cache-Control', 'no-store');
});

Route::post('/login', function (Request $request) {
    $validated = $request->validate([
        'email' => ['required', 'string', 'email'],
        'password' => ['required', 'string'],
        'remember' => ['sometimes', 'boolean'],
    ]);

    $credentials = [
        'email' => $validated['email'],
        'password' => $validated['password'],
    ];

    if (! Auth::attempt($credentials, $request->boolean('remember'))) {
        return response()->json(['message' => 'Invalid email or password.'], 401);
    }

    $request->session()->regenerate();

    return response()->json(['message' => 'Logged in successfully.']);
})->middleware('throttle:5,1');

Route::get('/account', function (Request $request) {
    return response()->json($request->user()->only(['name', 'email']))
        ->header('Cache-Control', 'no-store');
})->middleware('auth');

Route::post('/logout', function (Request $request) {
    Auth::logout();
    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return response()->noContent();
})->middleware('auth');

Route::post('/forgot-password', function (Request $request) {
    $validated = $request->validate(['email' => ['required', 'email', 'max:255']]);

    Password::sendResetLink($validated);

    return response()->json(['message' => 'If an account exists for that email, we’ll send a reset link.']);
})->middleware('throttle:5,1');

Route::get('/reset-password/{token}', function (Request $request, string $token) {
    $query = http_build_query(['token' => $token, 'email' => $request->query('email')]);

    return redirect()->away(rtrim(config('app.frontend_url'), '/').'/reset-password?'.$query);
})->name('password.reset');

Route::post('/reset-password', function (Request $request) {
    $validated = $request->validate([
        'email' => ['required', 'email', 'max:255'],
        'token' => ['required', 'string'],
        'password' => ['required', 'string', 'min:8', 'confirmed'],
    ]);

    $status = Password::reset($validated, function (User $user, string $password) {
        $user->forceFill(['password' => $password]);
        $user->setRememberToken(Str::random(60));
        $user->save();

        event(new \Illuminate\Auth\Events\PasswordReset($user));
    });

    if ($status !== Password::PASSWORD_RESET) {
        return response()->json(['message' => 'This reset link is invalid or expired. Request a new one.'], 422);
    }

    return response()->json(['message' => 'Password updated. You can now log in.']);
})->middleware('throttle:5,1');

Route::post('/signup', function (Request $request) {
    $validated = $request->validate([
        'name' => ['required', 'string', 'max:255'],
        'email' => ['required', 'email', 'max:255', 'unique:users,email'],
        'password' => ['required', 'string', 'min:8', 'confirmed'],
        'phone_number' => ['required', 'string', 'regex:/\A(?:\+977)?9[0-9]{9}\z/'],
    ]);

    $phoneNumber = $validated['phone_number'];

if (! str_starts_with($phoneNumber, '+977')) {
    $phoneNumber = '+977' . $phoneNumber;
}

    User::create([
        'name' => $validated['name'],
        'email' => $validated['email'],
        'password' => Hash::make($validated['password']),
        'phone_number' => $phoneNumber,
    ]);

    return response()->json(['message' => 'Account created. You can now log in.'], 201);
})->middleware('throttle:5,1');

Route::post('/applications', function (Request $request) {
    $validated = $request->validate([
        'name' => ['required', 'string', 'max:255'],
    ]);

    $application = $request->user()->applications()->create($validated);

    return response()->json($application, 201);
})->middleware('auth');

Route::get('/applications', function (Request $request) {
    $applications = $request->user()->applications()->latest()->get();

    return response()->json($applications);
})->middleware('auth');

Route::get('/applications/{id}', function (Request $request, string $id) {
    return response()->json($request->user()->applications()->findOrFail($id));
})->whereNumber('id')->middleware('auth');

Route::get('/applications/{id}/keys', function (Request $request, string $id) {
    $application = $request->user()->applications()->findOrFail($id);
    $keys = DB::table('application_api_keys')->where('application_id', $application->id)
        ->latest('id')->get(['id', 'name', 'prefix', 'created_at']);

    return response()->json($keys);
})->whereNumber('id')->middleware('auth');

Route::post('/applications/{id}/keys', function (Request $request, string $id) {
    $application = $request->user()->applications()->findOrFail($id);
    $validated = $request->validate(['name' => ['nullable', 'string', 'max:100']]);
    $secret = 'otpg_'.bin2hex(random_bytes(32));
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
})->whereNumber('id')->middleware(['auth', 'throttle:20,1']);

Route::delete('/applications/{id}/keys/{keyId}', function (
    Request $request,
    string $id,
    string $keyId
) {
    $application = $request->user()->applications()->findOrFail($id);

    $deleted = DB::table('application_api_keys')
        ->where('application_id', $application->id)
        ->where('id', $keyId)
        ->delete();

    abort_if($deleted === 0, 404);

    return response()->noContent();
})->whereNumber(['id', 'keyId'])->middleware('auth');
