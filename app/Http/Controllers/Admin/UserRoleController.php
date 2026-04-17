<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;

class UserRoleController extends Controller
{
    public function index()
    {
        $users = User::with('roles')->get()->map(function ($user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'email_verified_at' => $user->email_verified_at,
                'created_at' => $user->created_at,
                'updated_at' => $user->updated_at,
                'roles' => $user->roles->map(function ($role) {
                    return [
                        'id' => $role->id,
                        'name' => $role->name,
                    ];
                })->toArray(),
            ];
        })->toArray();

        $roles = Role::all()->map(function ($role) {
            return [
                'id' => $role->id,
                'name' => $role->name,
            ];
        })->toArray();

        $userData = base64_encode(json_encode($users));
        $roleData = base64_encode(json_encode($roles));

        return Inertia::render('admin/UserManagement', [
            'users' => $userData,
            'roles' => $roleData,
        ]);
    }

    public function updateUserProfile(User $user, Request $request)
    {
        try {
            $validated = $request->validate([
                'username' => 'sometimes|string|min:3|max:255|unique:users,username,'.$user->id,
                'email' => 'sometimes|email|unique:users,email,'.$user->id,
            ]);

            $changes = [];

            if (isset($validated['username']) && $validated['username'] !== $user->username) {
                $changes[] = "username dari '{$user->username}' menjadi '{$validated['username']}'";
                $user->username = $validated['username'];
            }

            if (isset($validated['email']) && $validated['email'] !== $user->email) {
                $changes[] = "email dari '{$user->email}' menjadi '{$validated['email']}'";
                // Set email_verified_at to null karena email berubah, perlu verifikasi ulang
                $user->email = $validated['email'];
                $user->email_verified_at = null;
            }

            if (! empty($changes)) {
                $user->save();

                ActivityLog::log(
                    action: 'Update Profil User',
                    type: 'user',
                    description: 'Admin mengubah profil user '.$user->username.': '.implode(', ', $changes),
                    status: 'success',
                    metadata: [
                        'target_user_id' => $user->id,
                        'target_username' => $user->username,
                        'changes' => $changes,
                    ]
                );

                return back()->with('success', 'Profil user berhasil diperbarui');
            }

            return back()->with('success', 'Tidak ada perubahan');
        } catch (\Exception $e) {
            ActivityLog::log(
                action: 'Update Profil User Gagal',
                type: 'user',
                description: 'Admin gagal mengubah profil user: '.$e->getMessage(),
                status: 'error',
                metadata: [
                    'target_user_id' => $user->id,
                    'error' => $e->getMessage(),
                ]
            );

            return back()->with('error', 'Gagal memperbarui profil user: '.$e->getMessage());
        }
    }

    public function resetPasswordEmail(User $user, Request $request)
    {
        try {
            $token = Str::random(64);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                [
                    'token' => Hash::make($token),
                    'created_at' => now(),
                ]
            );

            $resetUrl = url(route('password.reset', ['token' => $token, 'email' => $user->email], false));

            Mail::send('emails.reset-password', [
                'user' => $user,
                'resetUrl' => $resetUrl,
                'resetToken' => $token,
            ], function ($message) use ($user) {
                $message->to($user->email)
                    ->subject('Reset Password - Manajemen Persediaan');
            });

            ActivityLog::log(
                action: 'Kirim Email Reset Password',
                type: 'user',
                description: 'Admin mengirim email reset password ke user '.$user->username.' ('.$user->email.')',
                status: 'success',
                metadata: [
                    'target_user_id' => $user->id,
                    'target_email' => $user->email,
                ]
            );

            return back()->with('success', 'Email reset password berhasil dikirim ke '.$user->email);
        } catch (\Exception $e) {
            ActivityLog::log(
                action: 'Kirim Email Reset Password Gagal',
                type: 'user',
                description: 'Admin gagal mengirim email reset password: '.$e->getMessage(),
                status: 'error',
                metadata: [
                    'target_user_id' => $user->id,
                    'error' => $e->getMessage(),
                ]
            );

            return back()->with('error', 'Gagal mengirim email reset password: '.$e->getMessage());
        }
    }

    public function setActiveRole(Request $request)
    {
        $role = $request->input('role');
        $permanent = (bool) $request->input('permanent', false);
        $allowedRoles = ['Admin', 'User', 'Operator', 'Verifikator', 'Guest', 'PPK', 'Pejabat Pengadaan'];
        if (! in_array($role, $allowedRoles)) {
            ActivityLog::log(
                action: 'Ganti Role Aktif Ditolak',
                type: 'auth',
                description: 'Gagal mengganti role aktif karena role tidak valid.',
                status: 'warning',
                metadata: [
                    'requested_role' => $role,
                ]
            );

            abort(403, 'Anda tidak memiliki peran tersebut.');
        }

        $previousRole = session('active_role');
        session(['active_role' => $role]);

        // If permanent, persist to the users table so it survives re-login
        if ($permanent) {
            /** @var \App\Models\User $user */
            $user = $request->user();
            $user->update(['default_role' => $role]);
        }

        ActivityLog::log(
            action: 'Ganti Role Aktif',
            type: 'auth',
            description: "Mengganti role aktif dari {$previousRole} ke {$role}".($permanent ? ' (permanen)' : ' (sementara)'),
            status: 'success',
            metadata: [
                'from' => $previousRole,
                'to' => $role,
                'permanent' => $permanent,
            ]
        );

        // Clear any temporary notification-role state so it doesn't interfere
        $request->session()->forget(['notification_temp_role_path', 'role_before_notification']);

        return back()->with('success', 'Peran aktif diperbarui ke: '.$role);
    }
}
