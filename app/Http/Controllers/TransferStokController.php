<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTransferStokRequest;
use App\Http\Requests\UpdateTransferStokRequest;
use App\Models\ActivityLog;
use App\Models\PelaksanaanPengadaan;
use App\Models\Persediaan;
use App\Models\TransferStok;
use App\Models\User;
use App\Notifications\TransferStokDiajukan;
use App\Notifications\TransferStokDibuat;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class TransferStokController extends Controller
{
    public function index(): Response
    {
        $user = Auth::user();
        $userRole = $user->role;

        $availablePelaksanaan = PelaksanaanPengadaan::query()
            ->with(['perencanaanPengadaan', 'items.perencanaanPengadaanItem'])
            ->where('status', 'completed')
            ->whereDoesntHave('transferStok')
            ->latest()
            ->get();

        $transfers = TransferStok::query()
            ->with(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items', 'verifier'])
            ->latest()
            ->paginate(10);

        return Inertia::render('Transfer/Index', [
            'availablePelaksanaan' => $availablePelaksanaan,
            'transfers' => $transfers,
            'canInitiate' => in_array($userRole, ['Admin', 'Pejabat Pengadaan']),
            'canProcess' => in_array($userRole, ['Admin']),
        ]);
    }

    public function create(Request $request): Response
    {
        $availablePelaksanaan = PelaksanaanPengadaan::query()
            ->with(['perencanaanPengadaan', 'items.perencanaanPengadaanItem'])
            ->where('status', 'completed')
            ->whereDoesntHave('transferStok')
            ->get();

        $preselectedPelaksanaanId = null;
        if ($request->filled('pelaksanaan_id')) {
            $requestedId = (int) $request->input('pelaksanaan_id');
            $preselectedPelaksanaanId = $availablePelaksanaan->contains('id', $requestedId) ? $requestedId : null;
        }

        return Inertia::render('Transfer/Create', [
            'availablePelaksanaan' => $availablePelaksanaan,
            'preselectedPelaksanaanId' => $preselectedPelaksanaanId,
        ]);
    }

    public function store(StoreTransferStokRequest $request): RedirectResponse
    {
        if (! in_array(Auth::user()->role, ['Admin', 'Pejabat Pengadaan'])) {
            return back()->with('error', 'Hanya Admin atau Pejabat Pengadaan yang dapat membuat usulan transfer');
        }

        $pelaksanaan = PelaksanaanPengadaan::query()
            ->with(['items.perencanaanPengadaanItem'])
            ->where('status', 'completed')
            ->findOrFail($request->pelaksanaan_pengadaan_id);

        if ($pelaksanaan->transferStok()->exists()) {
            return back()->with('error', 'Pengadaan tersebut sudah memiliki usulan transfer stok');
        }

        /** @var TransferStok|null $transfer */
        $transfer = null;
        DB::transaction(function () use ($request, $pelaksanaan, &$transfer) {
            $transfer = TransferStok::create([
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
                'created_by' => Auth::id(),
                'keterangan' => $request->keterangan,
                'status' => 'pending',
                'submitted_at' => null,
                'is_auto_verified' => false,
            ]);

            foreach ($pelaksanaan->items as $item) {
                $transfer->items()->create([
                    'pelaksanaan_pengadaan_item_id' => $item->id,
                    'persediaan_id' => null,
                    'nama_barang' => $item->perencanaanPengadaanItem?->nama_barang ?? 'Barang',
                    'merk' => null,
                    'jenis' => null,
                    'qty' => $item->qty_received > 0 ? $item->qty_received : $item->qty,
                    'unit' => $item->perencanaanPengadaanItem?->unit ?? '-',
                    'keterangan' => $item->perencanaanPengadaanItem?->spesifikasi,
                ]);
            }
        });

        if (! $transfer instanceof TransferStok) {
            return back()->with('error', 'Gagal membuat usulan transfer stok');
        }

        ActivityLog::log(
            'Create Transfer Stok',
            'transfer_stok',
            "Usulan transfer stok #{$transfer->id} berhasil dibuat dari pengadaan #{$pelaksanaan->id}",
            'success',
            ['transfer_stok_id' => $transfer->id, 'pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'jumlah_item' => $pelaksanaan->items->count()]
        );

        // Notify all Operators about the new transfer stok
        $transfer->load(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items']);
        $operators = User::whereHas('roles', fn ($q) => $q->where('name', 'Operator'))->get();
        Notification::send($operators, new TransferStokDibuat($transfer));

        return redirect()->route('transfer.stok.index')
            ->with('success', 'Usulan transfer stok berhasil dibuat. Operator dapat melanjutkan proses mapping.');
    }

    public function show(TransferStok $transfer): Response
    {
        $user = Auth::user();
        $userRole = $user->role;

        $transfer->load(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items.persediaan', 'verifier']);

        $existingPersediaan = Persediaan::query()
            ->where('flag_active', 1)
            ->orderBy('nama_barang')
            ->get(['id_barang', 'nama_barang', 'merk', 'kategori', 'satuan', 'stok_tersedia']);

        $isSubmittedToVerifier = $transfer->submitted_at !== null && $transfer->status === 'pending';
        $isEditable = in_array($transfer->status, ['pending', 'rejected']) && ! $isSubmittedToVerifier;

        $canProcess = in_array($userRole, ['Admin', 'Operator']) && $isEditable;
        $canInitiate = in_array($userRole, ['Admin', 'Pejabat Pengadaan']);

        // Mapping only by operator/admin.
        $canMap = $canProcess && $isEditable;

        return Inertia::render('Transfer/Show', [
            'transfer' => $transfer,
            'existingPersediaan' => $existingPersediaan,
            'canMap' => $canMap,
            'canInitiate' => $canInitiate,
            'canProcess' => $canProcess,
            'isSubmittedToVerifier' => $isSubmittedToVerifier,
        ]);
    }

    public function update(UpdateTransferStokRequest $request, TransferStok $transfer): RedirectResponse
    {
        if (! in_array(Auth::user()->role, ['Admin', 'Operator'])) {
            return back()->with('error', 'Hanya operator persediaan yang dapat memproses transfer stok');
        }

        if ($transfer->status === 'verified') {
            return back()->with('error', 'Transfer stok yang sudah diverifikasi tidak dapat diubah');
        }

        $isSubmit = (bool) $request->boolean('submit_for_verification');

        DB::transaction(function () use ($request, $transfer) {
            $transfer->update([
                'keterangan' => $request->keterangan,
                'status' => 'pending',
                'submitted_at' => $request->boolean('submit_for_verification') ? now() : null,
                'verified_by' => null,
                'verified_at' => null,
                'catatan_verifikator' => null,
                'is_auto_verified' => false,
            ]);

            $transfer->items()->delete();
            foreach ($request->items as $item) {
                $transfer->items()->create($item);
            }
        });

        if ($isSubmit) {
            ActivityLog::log(
                'Submit Transfer Stok',
                'transfer_stok',
                "Transfer stok #{$transfer->id} dikirim ke verifikator",
                'success',
                ['transfer_stok_id' => $transfer->id, 'jumlah_item' => count($request->items)]
            );

            // Notify all Verifikators
            $transfer->load(['pelaksanaanPengadaan.perencanaanPengadaan', 'creator', 'items']);
            $verifikators = User::whereHas('roles', fn ($q) => $q->where('name', 'Verifikator'))->get();
            Notification::send($verifikators, new TransferStokDiajukan($transfer));
        } else {
            ActivityLog::log(
                'Update Transfer Stok',
                'transfer_stok',
                "Mapping transfer stok #{$transfer->id} disimpan sebagai draft",
                'success',
                ['transfer_stok_id' => $transfer->id, 'jumlah_item' => count($request->items)]
            );
        }

        return redirect()->route('transfer.stok.index')
            ->with('success', $isSubmit
                ? 'Usulan transfer berhasil dikirim ke verifikator'
                : 'Mapping transfer stok berhasil disimpan sebagai draft');
    }
}
