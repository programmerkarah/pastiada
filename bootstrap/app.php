<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Support\Facades\Route;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/health',
        then: function () {
            // Load maintenance routes with custom middleware
            Route::middleware([
                \Illuminate\Cookie\Middleware\EncryptCookies::class,
                \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
                \Illuminate\Session\Middleware\StartSession::class,
                \Illuminate\View\Middleware\ShareErrorsFromSession::class,
                \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
                \App\Http\Middleware\PreventMaintenanceModeRequests::class,
                \App\Http\Middleware\HandleAppearance::class,
                \App\Http\Middleware\HandleInertiaRequests::class,
                \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
            ])->group(base_path('routes/maintenance.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->validateCsrfTokens(except: [
            'persediaan/upload-foto',
        ]);

        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        // Remove global maintenance middlewares first
        $middleware->remove([
            \Illuminate\Foundation\Http\Middleware\CheckForMaintenanceMode::class,
            \Illuminate\Foundation\Http\Middleware\PreventRequestsDuringMaintenance::class,
        ]);

        // Append custom middleware AFTER all default web middlewares (including StartSession)
        $middleware->web(append: [
            \App\Http\Middleware\PreventMaintenanceModeRequests::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'role' => \App\Http\Middleware\RoleMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->stopIgnoring(\Illuminate\Session\TokenMismatchException::class);

        $exceptions->reportable(function (\Illuminate\Session\TokenMismatchException $e) {
            \App\Models\ActivityLog::log(
                action: 'Kesalahan CSRF',
                type: 'security',
                description: 'Permintaan ditolak karena token CSRF tidak valid atau sesi kadaluarsa.',
                status: 'warning',
                metadata: [
                    'message' => $e->getMessage(),
                    'url' => app()->runningInConsole() ? null : request()->fullUrl(),
                    'method' => app()->runningInConsole() ? null : request()->method(),
                    'ip' => app()->runningInConsole() ? null : request()->ip(),
                ]
            );
        });

        // Auto-redirect on 419 Page Expired (CSRF token expired)
        $exceptions->renderable(function (\Illuminate\Session\TokenMismatchException $e, $request) {
            // Regenerate token for next request (if session exists)
            if ($request->hasSession()) {
                $request->session()->regenerateToken();
            }

            // For Inertia requests - use Inertia::location to force full page reload
            // This will refresh CSRF token and allow user to retry
            if ($request->header('X-Inertia')) {
                // Use referer header, or current URL, or login as fallback
                $redirectUrl = $request->header('referer')
                    ?: url()->current()
                    ?: route('login');

                return \Inertia\Inertia::location($redirectUrl);
            }

            // For AJAX requests - return 419 JSON
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'message' => 'Sesi Anda telah berakhir.',
                ], 419);
            }

            // For regular form requests, redirect back with error
            return redirect()
                ->back()
                ->withInput($request->except(['password', 'password_confirmation']))
                ->withErrors(['session' => 'Sesi Anda telah berakhir. Silakan coba lagi.']);
        });

        // Log database errors to activity log for admin review
        $exceptions->reportable(function (\Illuminate\Database\QueryException $e) {
            $errorMessage = $e->getMessage();

            // Simplify common database errors for non-technical admins
            $description = 'Terjadi kesalahan pada database';

            if (str_contains($errorMessage, 'Duplicate entry')) {
                // Extract field name if possible
                preg_match("/for key '(.+?)'/", $errorMessage, $matches);
                $field = $matches[1] ?? 'data';
                $description = "Data yang dimasukkan sudah ada (duplikat pada: {$field})";
            } elseif (str_contains($errorMessage, "doesn't have a default value")) {
                // Extract field name
                preg_match("/Field '(.+?)' doesn't/", $errorMessage, $matches);
                $field = $matches[1] ?? 'kolom';
                $description = "Kolom '{$field}' tidak boleh kosong - harap periksa data yang diinput";
            } elseif (str_contains($errorMessage, 'foreign key constraint')) {
                $description = 'Data tidak dapat dihapus karena masih digunakan oleh data lain';
            } elseif (str_contains($errorMessage, "doesn't exist") || str_contains($errorMessage, 'not found')) {
                preg_match("/Table '(.+?)' doesn't/", $errorMessage, $matches);
                $table = $matches[1] ?? 'data';
                $description = "Tabel '{$table}' tidak ditemukan di database";
            } elseif (str_contains($errorMessage, 'Data too long')) {
                preg_match("/column '(.+?)'/", $errorMessage, $matches);
                $field = $matches[1] ?? 'kolom';
                $description = "Data pada '{$field}' terlalu panjang - kurangi jumlah karakter";
            } elseif (str_contains($errorMessage, 'cannot be null')) {
                preg_match("/Column '(.+?)'/", $errorMessage, $matches);
                $field = $matches[1] ?? 'kolom';
                $description = "Kolom '{$field}' wajib diisi dan tidak boleh kosong";
            } else {
                $description = 'Terjadi kesalahan saat menyimpan data ke database';
            }

            \App\Models\ActivityLog::log(
                action: 'Kesalahan Database',
                type: 'database',
                description: $description,
                status: 'error',
                metadata: [
                    'sql' => $e->getSql(),
                    'bindings' => $e->getBindings(),
                    'code' => $e->getCode(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                    'original_message' => $errorMessage,
                ]
            );
        });

        // Log other critical exceptions
        $exceptions->reportable(function (\Throwable $e) {
            if ($e instanceof \Illuminate\Database\QueryException) {
                return;
            }

            $statusCode = $e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface
                ? $e->getStatusCode()
                : 500;

            if ($statusCode >= 500) {
                \App\Models\ActivityLog::log(
                    action: 'Kesalahan Sistem',
                    type: 'error',
                    description: 'Terjadi kesalahan pada sistem (Kode: '.$statusCode.')',
                    status: 'error',
                    metadata: [
                        'status_code' => $statusCode,
                        'message' => $e->getMessage(),
                        'exception' => get_class($e),
                        'file' => $e->getFile(),
                        'line' => $e->getLine(),
                        'url' => app()->runningInConsole() ? null : request()->fullUrl(),
                        'method' => app()->runningInConsole() ? null : request()->method(),
                    ]
                );
            }
        });
    })->create();
