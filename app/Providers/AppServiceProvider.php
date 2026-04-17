<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\ServiceProvider;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Inertia::share([
            'appName' => config('app.name', 'Manajemen Persediaan'),
        ]);

        Inertia::share('unreadNotificationsCount', function () {
            $user = Auth::user();

            return $user instanceof User ? $user->unreadNotifications()->count() : 0;
        });

        Inertia::share('latestUnreadNotificationId', function () {
            $user = Auth::user();

            if (! $user instanceof User) {
                return null;
            }

            return $user->unreadNotifications()->latest()->value('id');
        });

        // Override isDownForMaintenance check untuk path tertentu
        $this->app->bind('isDownForMaintenance', function ($app) {
            $originalCheck = fn () => file_exists(storage_path('framework/down'));

            return function () use ($originalCheck) {
                $request = request();
                $path = trim($request->getPathInfo(), '/');
                $allowedPaths = ['bypass', 'up', 'mt'];

                // Allow specific paths
                if (in_array($path, $allowedPaths, true)) {
                    return false;
                }

                // Check session bypass
                if ($request->hasSession() && $request->session()->get('maintenance_bypass') === true) {
                    return false;
                }

                // Check admin role
                if ($request->user()) {
                    $hasAdminRole = $request->user()->roles()
                        ->where('role_id', 4)
                        ->exists();

                    if ($hasAdminRole) {
                        return false;
                    }
                }

                return $originalCheck();
            };
        });
    }
}
