<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        // Auto-revert temporary notification role when user navigates away from the notification page
        if ($request->session()->has('notification_temp_role_path')) {
            $tempPath = $request->session()->get('notification_temp_role_path', '');
            $currentPath = '/'.ltrim($request->path(), '/');

            if ($currentPath !== $tempPath) {
                $previousRole = $request->session()->get('role_before_notification');
                if ($previousRole) {
                    $request->session()->put('active_role', $previousRole);
                } else {
                    $request->session()->forget('active_role');
                }

                $request->session()->forget(['notification_temp_role_path', 'role_before_notification']);
            }
        }

        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => Auth::user() ? [
                    'id' => Auth::id(),
                    'name' => Auth::user()->name,
                    'avatar' => Auth::user()->avatar,
                    'role' => session('active_role', Auth::user()->role ?? null),
                    'roles' => Auth::user()->roles, // array of role names
                    'email_verified_at' => Auth::user()->email_verified_at,
                    'email' => Auth::user()->email,
                ] : null,
            ],
            'error' => fn () => $request->session()->get('error'),
            'success' => fn () => $request->session()->get('success'),
            'justLoggedIn' => fn () => (bool) $request->session()->get('just_logged_in', false),
            'ziggy' => fn (): array => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
