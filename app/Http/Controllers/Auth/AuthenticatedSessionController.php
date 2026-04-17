<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Show the login page.
     */
    public function create(Request $request): Response
    {
        return Inertia::render('auth/login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();
        if (! session()->has('active_role')) {
            session(['active_role' => 'Guest']);
        }

        // Log successful login
        /** @var User $user */
        $user = Auth::user();
        ActivityLog::log(
            'Login',
            'auth',
            "Login berhasil: {$user->username} ({$user->name})",
            'success',
            ['username' => $user->username, 'email' => $user->email]
        );

        // Flash flag so the frontend knows this is a fresh login (not a refresh)
        $request->session()->flash('just_logged_in', true);

        // Jika user adalah admin dan aplikasi dalam maintenance, auto set bypass cookie
        $hasAdminRole = $user->roles()->where('role_id', 4)->exists();
        if ($hasAdminRole && app()->isDownForMaintenance()) {
            // Set cookie laravel_maintenance untuk bypass
            $response = redirect()->intended(route('dashboard', absolute: false));

            // Get secret from down file
            $downPayload = json_decode(file_get_contents(storage_path('framework/down')), true);
            $secret = $downPayload['secret'] ?? null;

            if ($secret) {
                return $response->cookie('laravel_maintenance', $secret, 60 * 24 * 30); // 30 hari
            }

            return $response;
        }

        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        // Log before logout
        $user = Auth::user();
        ActivityLog::log(
            'Logout',
            'auth',
            "Logout: {$user->username} ({$user->name})",
            'success',
            ['username' => $user->username]
        );

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
