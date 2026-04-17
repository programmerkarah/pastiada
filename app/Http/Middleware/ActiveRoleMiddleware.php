<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ActiveRoleMiddleware
{
    public function handle(Request $request, Closure $next, string $requiredRole): Response
    {
        $activeRole = session('active_role');

        if ($activeRole !== $requiredRole) {
            abort(403, 'Akses ditolak: Anda bukan '.$requiredRole);
        }

        return $next($request);
    }
}
