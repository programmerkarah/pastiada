<?php

namespace App\Http\Controllers\PPK;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\PerencanaanPengadaan;
use App\Notifications\PerencanaanDitindaklanjuti;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class PPKPerencanaanController extends Controller
{
    public function index(): Response
    {
        $perencanaan = PerencanaanPengadaan::with(['creator', 'items.usulanPengadaanItem.usulanPengadaan', 'items.sourceUsulanItems'])
            ->where('status', 'submitted')
            ->latest()
            ->paginate(10);

        return Inertia::render('PPK/Perencanaan/Index', [
            'perencanaan' => $perencanaan,
        ]);
    }

    public function show(PerencanaanPengadaan $perencanaan): Response
    {
        if ($perencanaan->status !== 'submitted') {
            abort(403, 'Perencanaan tidak dalam status review');
        }

        $perencanaan->load(['creator', 'items.usulanPengadaanItem.usulanPengadaan', 'items.sourceUsulanItems']);

        return Inertia::render('PPK/Perencanaan/Review', [
            'perencanaan' => $perencanaan,
        ]);
    }

    public function approve(Request $request, PerencanaanPengadaan $perencanaan)
    {
        if ($perencanaan->status !== 'submitted') {
            return back()->with('error', 'Perencanaan tidak dalam status review');
        }

        $catatan = $request->input('catatan');
        $perencanaan->approve(Auth::user(), $catatan);

        ActivityLog::log('Approve Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" disetujui oleh PPK", 'success', [
            'perencanaan_id' => $perencanaan->id,
        ]);

        // Notify the creator (Pejabat Pengadaan)
        if ($perencanaan->creator) {
            $perencanaan->creator->notify(new PerencanaanDitindaklanjuti($perencanaan, 'approved'));
        }

        return redirect()->route('ppk.perencanaan.index')
            ->with('success', 'Perencanaan berhasil disetujui');
    }

    public function reject(Request $request, PerencanaanPengadaan $perencanaan)
    {
        if ($perencanaan->status !== 'submitted') {
            return back()->with('error', 'Perencanaan tidak dalam status review');
        }

        $request->validate([
            'catatan' => 'required|string|min:10',
        ], [
            'catatan.required' => 'Catatan penolakan harus diisi',
            'catatan.min' => 'Catatan penolakan minimal 10 karakter',
        ]);

        $perencanaan->reject(Auth::user(), $request->input('catatan'));

        ActivityLog::log('Reject Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" ditolak oleh PPK", 'warning', [
            'perencanaan_id' => $perencanaan->id,
            'reason' => $request->input('catatan'),
        ]);

        // Notify the creator (Pejabat Pengadaan)
        if ($perencanaan->creator) {
            $perencanaan->creator->notify(new PerencanaanDitindaklanjuti($perencanaan, 'rejected'));
        }

        return redirect()->route('ppk.perencanaan.index')
            ->with('success', 'Perencanaan ditolak');
    }

    public function rekap(): Response
    {
        $perencanaan = PerencanaanPengadaan::with(['creator', 'approver', 'items'])
            ->whereIn('status', ['approved', 'rejected'])
            ->latest('approved_at')
            ->paginate(20);

        return Inertia::render('PPK/Perencanaan/Rekap', [
            'perencanaan' => $perencanaan,
        ]);
    }
}
