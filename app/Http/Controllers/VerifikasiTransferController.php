<?php

namespace App\Http\Controllers;

use App\Http\Requests\VerifyTransferRequest;
use App\Models\ActivityLog;
use App\Models\TransferStok;
use App\Notifications\TransferStokDitolak;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class VerifikasiTransferController extends Controller
{
    public function index(): Response
    {
        $transfers = TransferStok::query()
            ->with(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items'])
            ->where('status', 'pending')
            ->whereNotNull('submitted_at')
            ->latest()
            ->paginate(10);

        return Inertia::render('Verifikasi/Index', [
            'transfers' => $transfers,
        ]);
    }

    public function show(TransferStok $transfer): Response
    {
        if ($transfer->submitted_at === null || ! in_array($transfer->status, ['pending', 'verified', 'rejected'], true)) {
            abort(403, 'Transfer tidak dalam status verifikasi');
        }

        $transfer->load(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items.persediaan']);

        return Inertia::render('Verifikasi/Review', [
            'transfer' => $transfer,
            'canVerify' => $transfer->status === 'pending',
        ]);
    }

    public function verify(VerifyTransferRequest $request, TransferStok $transfer)
    {
        if ($transfer->status !== 'pending' || $transfer->submitted_at === null) {
            return back()->with('error', 'Transfer tidak dalam status verifikasi');
        }

        if ($request->action === 'approve') {
            $transfer->verify(Auth::user(), $request->catatan_verifikator);
            $message = 'Transfer berhasil diverifikasi dan stok telah diperbarui';

            ActivityLog::log(
                'Verifikasi Transfer Stok Disetujui',
                'transfer_stok',
                "Transfer stok #{$transfer->id} diverifikasi dan stok persediaan diperbarui",
                'success',
                [
                    'transfer_stok_id' => $transfer->id,
                    'catatan' => $request->catatan_verifikator,
                    'jumlah_item' => $transfer->items->count(),
                ]
            );
        } else {
            $transfer->reject(Auth::user(), $request->catatan_verifikator);
            $message = 'Transfer ditolak, silakan perbaiki dan ajukan kembali';

            ActivityLog::log(
                'Verifikasi Transfer Stok Ditolak',
                'transfer_stok',
                "Transfer stok #{$transfer->id} ditolak oleh verifikator",
                'warning',
                [
                    'transfer_stok_id' => $transfer->id,
                    'catatan' => $request->catatan_verifikator,
                ]
            );

            // Notify the Operator who submitted the transfer
            $transfer->load(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items']);
            if ($transfer->creator) {
                $transfer->creator->notify(new TransferStokDitolak($transfer));
            }
        }

        return redirect()->route('verifikasi.transfer.index')
            ->with('success', $message);
    }

    public function rekap(): Response
    {
        $transfers = TransferStok::query()
            ->with(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'verifier', 'items'])
            ->whereIn('status', ['verified', 'rejected'])
            ->latest('verified_at')
            ->paginate(20);

        return Inertia::render('Verifikasi/Rekap', [
            'transfers' => $transfers,
        ]);
    }
}
