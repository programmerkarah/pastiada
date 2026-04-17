<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $activeRole = session('active_role');
        if (Auth::check()) {
            /** @var \App\Models\User $user */
            $user = Auth::user();

            if (in_array($activeRole, $roles, true)) {
                return $next($request);
            }

            // Don't auto-switch if user has explicitly set a default role (including Guest)
            // This respects user's choice to stay in a specific role
            if ($user->default_role && $activeRole === $user->default_role) {
                // User explicitly chose this role, don't auto-switch even if they lack privilege
                if ($request->expectsJson() || $request->wantsJson()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Anda tidak memiliki akses ke halaman ini dengan role '.$activeRole.'.',
                    ], 403);
                }

                return redirect()->route('dashboard')->with('error', 'Anda tidak memiliki akses ke halaman ini dengan role '.$activeRole.'. Silakan ganti role untuk melanjutkan.');
            }

            // Auto-switch to the first allowed role the user has when current active role is not allowed
            // and user hasn't explicitly chosen their current role
            foreach ($roles as $role) {
                if ($user->hasRole($role)) {
                    session(['active_role' => $role]);

                    return $next($request);
                }
            }
        }

        if ($request->expectsJson() || $request->wantsJson()) {
            return response()->json([
                'success' => false,
                'message' => 'Anda tidak memiliki akses ke halaman ini.',
            ], Auth::check() ? 403 : 401);
        }

        return redirect()->route('dashboard')->with('error', 'Anda tidak memiliki akses ke halaman ini.');
    }
}
