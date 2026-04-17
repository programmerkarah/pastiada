<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(): Response
    {
        $user = Auth::user();

        if (! $user instanceof User) {
            abort(403);
        }

        $type = request()->string('type')->toString();

        $query = $user->notifications()->latest();

        if ($type) {
            $query->whereJsonContains('data->type', $type);
        }

        $notifications = $query
            ->paginate(20)
            ->through(fn ($n) => [
                'id' => $n->id,
                'title' => $n->data['title'] ?? 'Notifikasi',
                'message' => $n->data['message'] ?? '',
                'url' => $n->data['url'] ?? null,
                'type' => $n->data['type'] ?? 'general',
                'read_at' => $n->read_at?->toISOString(),
                'created_at' => $n->created_at->toISOString(),
            ]);

        return Inertia::render('notifications/index', [
            'notifications' => $notifications,
        ]);
    }

    public function markRead(string $id): RedirectResponse
    {
        $user = Auth::user();

        if (! $user instanceof User) {
            abort(403);
        }

        $notification = $user->notifications()->findOrFail($id);
        $notification->markAsRead();

        $url = $this->normalizeNotificationUrl($notification->data['url'] ?? null);
        $targetRole = $this->resolveTargetRole($user, $notification->data, $url);

        if ($targetRole !== null) {
            $previousRole = session('active_role'); // null means no explicit session role
            session([
                'active_role' => $targetRole,
                'role_before_notification' => $previousRole,
                'notification_temp_role_path' => parse_url((string) ($url ?? ''), PHP_URL_PATH),
            ]);
        }

        if (($notification->data['type'] ?? null) === 'barang_verifikasi' && isset($notification->data['reason'])) {
            session()->flash('notification_rejected_reason', $notification->data['reason']);
        }

        if ($url) {
            return redirect($url);
        }

        return back();
    }

    protected function normalizeNotificationUrl(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $parts = parse_url($url);
        if ($parts === false) {
            return $url;
        }

        $path = $parts['path'] ?? $url;
        $query = [];

        if (isset($parts['query'])) {
            parse_str($parts['query'], $query);
            unset($query['switch_role']);
        }

        if (preg_match('#^/permintaan/(\d+)$#', $path, $matches) === 1) {
            $encodedId = base64_encode(json_encode(['id' => (int) $matches[1]]));
            $path = '/permintaan/'.$encodedId;
        }

        if (preg_match('#^/permintaan/(\d+)/print$#', $path, $matches) === 1) {
            $encodedId = base64_encode(json_encode(['id' => (int) $matches[1]]));
            $path = '/permintaan/'.$encodedId.'/print';
        }

        if ($query === []) {
            return $path;
        }

        return $path.'?'.http_build_query($query);
    }

    protected function resolveTargetRole(User $user, array $data, ?string $url): ?string
    {
        $type = isset($data['type']) ? (string) $data['type'] : '';
        $path = parse_url((string) $url, PHP_URL_PATH);
        $path = is_string($path) ? $path : '';

        $candidateRole = match ($type) {
            'form_permintaan' => 'Operator',
            'barang_baru', 'barang_metadata_edit' => 'Verifikator',
            'barang_verifikasi', 'stok_verifikasi' => 'Operator',
            'usulan_pengadaan' => 'PPK',
            'transfer_stok' => str_starts_with($path, '/verifikasi-transfer') ? 'Verifikator' : 'Operator',
            'perencanaan_pengadaan' => str_starts_with($path, '/ppk/') ? 'PPK' : 'Pejabat Pengadaan',
            default => null,
        };

        if ($candidateRole && $user->hasRole($candidateRole)) {
            return $candidateRole;
        }

        return null;
    }

    public function markAllRead(): RedirectResponse
    {
        $user = Auth::user();

        if (! $user instanceof User) {
            abort(403);
        }

        $user->unreadNotifications->markAsRead();

        return back()->with('success', 'Semua notifikasi telah ditandai sudah dibaca');
    }

    public function unreadCount(): JsonResponse
    {
        $user = Auth::user();

        $latestUnreadNotificationId = $user instanceof User
            ? $user->unreadNotifications()->latest()->value('id')
            : null;

        return response()->json([
            'count' => $user instanceof User ? $user->unreadNotifications()->count() : 0,
            'latest_unread_notification_id' => $latestUnreadNotificationId,
        ], 200, [
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    public function recent(int $limit = 5): JsonResponse
    {
        $user = Auth::user();

        if (! $user instanceof User) {
            return response()->json([
                'notifications' => [],
            ], 200, [
                'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
                'Pragma' => 'no-cache',
                'Expires' => '0',
            ]);
        }

        $notifications = $user->notifications()
            ->latest()
            ->limit($limit)
            ->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'title' => $n->data['title'] ?? 'Notifikasi',
                'message' => $n->data['message'] ?? '',
                'url' => $n->data['url'] ?? null,
                'type' => $n->data['type'] ?? 'general',
                'read_at' => $n->read_at?->toISOString(),
                'created_at' => $n->created_at->toISOString(),
            ]);

        return response()->json([
            'notifications' => $notifications,
        ], 200, [
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }
}
