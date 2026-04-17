<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\ActivityLog;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        // Log activity
        $user = $request->user();
        $changes = [];
        if ($request->user()->wasChanged('name')) {
            $changes[] = 'nama';
        }
        if ($request->user()->wasChanged('email')) {
            $changes[] = 'email';
        }
        $changeDescription = ! empty($changes) ? ' ('.implode(', ', $changes).')' : '';
        \App\Models\ActivityLog::log(
            'Update Profile',
            'user',
            "Mengupdate profil: {$user->username}{$changeDescription}",
            'success',
            ['changed_fields' => $changes]
        );

        return to_route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        ActivityLog::log(
            action: 'Hapus Akun',
            type: 'user',
            description: "Menghapus akun: {$user->username}",
            status: 'warning',
            metadata: [
                'user_id' => $user->id,
                'username' => $user->username,
            ]
        );

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
