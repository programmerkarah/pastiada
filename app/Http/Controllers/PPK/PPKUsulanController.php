<?php

namespace App\Http\Controllers\PPK;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReviewUsulanRequest;
use App\Models\ActivityLog;
use App\Models\UsulanPengadaan;
use App\Models\UsulanPengadaanItem;
use App\Notifications\UsulanPengadaanDitindaklanjuti;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PPKUsulanController extends Controller
{
    public function index(): Response
    {
        $usulan = UsulanPengadaan::with(['user', 'items', 'reviewer'])
            ->where('status', 'diajukan')
            ->latest()
            ->paginate(10);

        return Inertia::render('PPK/Usulan/Index', [
            'usulan' => $usulan,
        ]);
    }

    public function show(UsulanPengadaan $usulan): Response
    {
        if ($usulan->status !== 'diajukan') {
            abort(403, 'Usulan tidak dalam status review');
        }

        $usulan->load(['user', 'items', 'reviewer']);

        return Inertia::render('PPK/Usulan/Review', [
            'usulan' => $usulan,
        ]);
    }

    public function review(ReviewUsulanRequest $request, UsulanPengadaan $usulan)
    {
        if ($usulan->status !== 'diajukan') {
            return back()->with('error', 'Usulan tidak dalam status review');
        }

        DB::transaction(function () use ($request, $usulan) {
            $approvedCount = 0;
            $rejectedCount = 0;

            foreach ($request->items as $itemReview) {
                $item = UsulanPengadaanItem::find($itemReview['id']);

                if ($itemReview['action'] === 'approve') {
                    $item->approve(
                        $itemReview['qty_approved'],
                        $itemReview['catatan_ppk'] ?? null
                    );
                    $approvedCount++;
                } else {
                    $item->reject($itemReview['catatan_ppk']);
                    $rejectedCount++;
                }
            }

            $usulan->markAsReviewed(
                Auth::user(),
                $request->catatan_umum
            );

            ActivityLog::log('Review Usulan', 'usulan_pengadaan', "Review usulan \"{$usulan->judul}\" selesai ({$approvedCount} disetujui, {$rejectedCount} ditolak)", 'success', [
                'usulan_id' => $usulan->id,
                'approved_count' => $approvedCount,
                'rejected_count' => $rejectedCount,
            ]);
        });

        // Notify the user who submitted the usulan
        $usulan->refresh();
        if ($usulan->user) {
            $usulan->user->notify(new UsulanPengadaanDitindaklanjuti($usulan));
        }

        return redirect()->route('ppk.usulan.index')
            ->with('success', 'Review usulan berhasil disimpan');
    }

    public function rekap(): Response
    {
        $query = UsulanPengadaan::with(['user', 'items', 'reviewer'])
            ->whereIn('status', ['direview', 'ditolak', 'disetujui']);

        // Filter by status
        if (request()->has('status') && request('status')) {
            $query->where('status', request('status'));
        }

        // Search by judul or user name
        if (request()->has('search') && request('search')) {
            $search = request('search');
            $query->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%");
                    });
            });
        }

        $usulan = $query->latest('reviewed_at')->paginate(20);

        return Inertia::render('PPK/Usulan/Rekap', [
            'usulan' => $usulan,
        ]);
    }
}
