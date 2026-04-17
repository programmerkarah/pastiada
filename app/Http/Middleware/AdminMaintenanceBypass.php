<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Foundation\Http\MaintenanceModeBypassCookie;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminMaintenanceBypass
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Jika aplikasi dalam maintenance mode dan user adalah Admin
        if (app()->isDownForMaintenance() && $request->user() && $request->user()->hasRole('Admin')) {
            $secret = config('app.maintenance_bypass_secret');

            // Jika belum ada bypass cookie, set cookie
            if ($secret && ! $this->hasValidBypassCookie($request, $secret)) {
                $cookie = MaintenanceModeBypassCookie::create($secret);

                // Redirect ke URL yang sama dengan bypass cookie
                return redirect($request->fullUrl())->withCookie($cookie);
            }
        }

        return $next($request);
    }

    /**
     * Check if request has valid bypass cookie.
     */
    protected function hasValidBypassCookie(Request $request, string $secret): bool
    {
        $cookie = $request->cookie('laravel_maintenance');

        if (! $cookie) {
            return false;
        }

        try {
            $payload = json_decode(base64_decode($cookie), true);

            return is_array($payload) &&
                   isset($payload['expires_at'], $payload['mac']) &&
                   hash_equals(hash_hmac('sha256', $payload['expires_at'], $secret), $payload['mac']) &&
                   $payload['expires_at'] > time();
        } catch (\Exception $e) {
            return false;
        }
    }
}
