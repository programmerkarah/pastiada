<?php

namespace App\Http\Controllers;

use App\Http\Requests\EvaluasiPenawaranRequest;
use App\Http\Requests\InitPemilihanRequest;
use App\Http\Requests\SetHargaNegosiasiRequest;
use App\Http\Requests\StoreCalonPenyediaRequest;
use App\Http\Requests\StoreNegosiasiKompetitifRequest;
use App\Http\Requests\StorePelaksanaanPengadaanRequest;
use App\Http\Requests\StorePenawaranRequest;
use App\Http\Requests\TetapkanPenyediaRequest;
use App\Http\Requests\UpdateCalonPenyediaRequest;
use App\Http\Requests\VerifyHandoverRequest;
use App\Models\ActivityLog;
use App\Models\CalonPenyedia;
use App\Models\PelaksanaanPengadaan;
use App\Models\PelaksanaanPengadaanItem;
use App\Models\PenawaranPenyedia;
use App\Models\PerencanaanPengadaan;
use App\Models\User;
use App\Notifications\PelaksanaanMasukSerahTerima;
use App\Notifications\PelaksanaanSerahTerimaSelesai;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class PelaksanaanPengadaanController extends Controller
{
    public function index(): Response
    {
        $user = Auth::user();
        $userRole = $user->role;

        $pelaksanaan = PelaksanaanPengadaan::with(['perencanaanPengadaan.creator', 'creator', 'items.perencanaanPengadaanItem'])
            ->latest()
            ->paginate(10);

        return Inertia::render('Pelaksanaan/Index', [
            'pelaksanaan' => $pelaksanaan,
            'canCreate' => in_array($userRole, ['Admin', 'Pejabat Pengadaan']),
        ]);
    }

    public function create(Request $request): Response
    {
        $availablePerencanaan = PerencanaanPengadaan::with(['items'])
            ->where('status', 'approved')
            ->whereDoesntHave('pelaksanaan')
            ->get();

        $preselectedPerencanaanId = null;
        if ($request->filled('perencanaan_id')) {
            $requestedId = (int) $request->input('perencanaan_id');
            $preselectedPerencanaanId = $availablePerencanaan->contains('id', $requestedId) ? $requestedId : null;
        }

        return Inertia::render('Pelaksanaan/Create', [
            'availablePerencanaan' => $availablePerencanaan,
            'preselectedPerencanaanId' => $preselectedPerencanaanId,
        ]);
    }

    public function store(StorePelaksanaanPengadaanRequest $request): RedirectResponse
    {
        $pelaksanaan = DB::transaction(function () use ($request) {
            $pelaksanaan = PelaksanaanPengadaan::create([
                'perencanaan_pengadaan_id' => $request->perencanaan_pengadaan_id,
                'created_by' => Auth::id(),
                'status' => 'perencanaan',
                'keterangan' => $request->keterangan,
            ]);

            $perencanaan = PerencanaanPengadaan::with('items')->find($request->perencanaan_pengadaan_id);

            foreach ($perencanaan->items as $perencanaanItem) {
                $pelaksanaan->items()->create([
                    'perencanaan_pengadaan_item_id' => $perencanaanItem->id,
                    'qty' => $perencanaanItem->qty,
                    'unit_price' => $perencanaanItem->estimated_price,
                ]);
            }

            $pelaksanaan->calculateTotal();

            ActivityLog::log(
                'Create Pelaksanaan Pengadaan',
                'pelaksanaan_pengadaan',
                "Pelaksanaan pengadaan #{$pelaksanaan->id} berhasil dibuat dari perencanaan #{$request->perencanaan_pengadaan_id}",
                'success',
                ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'perencanaan_pengadaan_id' => $request->perencanaan_pengadaan_id]
            );

            return $pelaksanaan;
        });

        return redirect()->route('pelaksanaan.pengadaan.show', base64_encode(json_encode(['id' => $pelaksanaan->id])))
            ->with('success', 'Pelaksanaan pengadaan berhasil dibuat');
    }

    public function show(string $id): Response
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        $user = Auth::user();
        $userRole = $user->role;

        $pelaksanaan->load([
            'perencanaanPengadaan.creator',
            'creator',
            'approver',
            'items.perencanaanPengadaanItem',
            'calonPenyedia.penawaran',
        ]);

        $canManagePenyedia = in_array($userRole, ['Admin', 'Pejabat Pengadaan']);
        $canManageHandover = in_array($userRole, ['Admin', 'PPK']);
        $canEdit = in_array($userRole, ['Admin']);
        $canAdvanceStatus = in_array($userRole, ['Admin', 'Pejabat Pengadaan']);
        $canContinueToTransfer = $userRole === 'Pejabat Pengadaan';

        return Inertia::render('Pelaksanaan/Show', [
            'pelaksanaan' => $pelaksanaan,
            'canEdit' => $canEdit,
            'canAdvanceStatus' => $canAdvanceStatus,
            'canManagePenyedia' => $canManagePenyedia,
            'canManageHandover' => $canManageHandover,
            'canContinueToTransfer' => $canContinueToTransfer,
            'jenisBadanUsahaOptions' => CalonPenyedia::$jenisBadanUsahaOptions,
        ]);
    }

    // -------------------------------------------------------------------------
    // Pemilihan Penyedia: Initialize mode
    // -------------------------------------------------------------------------

    public function initPemilihan(InitPemilihanRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia()) {
            return back()->with('error', 'Tidak dapat menginisialisasi pemilihan pada tahap ini');
        }

        // Allow changing mode only while still at input_penyedia
        if ($pelaksanaan->mode_pemilihan && $pelaksanaan->tahap_pemilihan !== 'input_penyedia') {
            return back()->with('error', 'Metode pemilihan hanya dapat diubah sebelum melanjutkan ke tahap berikutnya');
        }

        // If changing mode, delete existing calon penyedia
        if ($pelaksanaan->mode_pemilihan && $pelaksanaan->mode_pemilihan !== $request->mode_pemilihan) {
            $pelaksanaan->calonPenyedia()->delete();
        }

        $pelaksanaan->update([
            'mode_pemilihan' => $request->mode_pemilihan,
            'tahap_pemilihan' => 'input_penyedia',
        ]);

        ActivityLog::log(
            'Init Pemilihan Penyedia',
            'pelaksanaan_pengadaan',
            "Mode pemilihan penyedia pelaksanaan #{$pelaksanaan->id} diset ke '{$request->mode_pemilihan}'",
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'mode_pemilihan' => $request->mode_pemilihan]
        );

        return back()->with('success', 'Mode pemilihan penyedia berhasil diperbarui');
    }

    // -------------------------------------------------------------------------
    // Calon Penyedia CRUD
    // -------------------------------------------------------------------------

    public function storeCalonPenyedia(StoreCalonPenyediaRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'input_penyedia') {
            return back()->with('error', 'Tidak dapat menambah calon penyedia pada tahap ini');
        }

        if ($pelaksanaan->mode_pemilihan === 'tunggal' && $pelaksanaan->calonPenyedia()->exists()) {
            return back()->with('error', 'Mode tunggal hanya mengizinkan 1 penyedia');
        }

        $pelaksanaan->calonPenyedia()->create($request->validated());

        ActivityLog::log(
            'Tambah Calon Penyedia',
            'pelaksanaan_pengadaan',
            "Calon penyedia '{$request->nama}' ditambahkan ke pelaksanaan #{$pelaksanaan->id}",
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'nama_penyedia' => $request->nama]
        );

        return back()->with('success', 'Calon penyedia berhasil ditambahkan');
    }

    public function updateCalonPenyedia(UpdateCalonPenyediaRequest $request, string $id, string $calonId): RedirectResponse
    {
        $pelaksanaanData = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($pelaksanaanData['id']);
        $calonData = json_decode(base64_decode($calonId), true);
        $calon = CalonPenyedia::where('pelaksanaan_pengadaan_id', $pelaksanaan->id)->findOrFail($calonData['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'input_penyedia') {
            return back()->with('error', 'Tidak dapat mengubah calon penyedia pada tahap ini');
        }

        $calon->update($request->validated());

        ActivityLog::log(
            'Update Calon Penyedia',
            'pelaksanaan_pengadaan',
            "Data calon penyedia '{$calon->nama}' diperbarui pada pelaksanaan #{$pelaksanaan->id}",
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'calon_penyedia_id' => $calon->id]
        );

        return back()->with('success', 'Data calon penyedia berhasil diperbarui');
    }

    public function destroyCalonPenyedia(string $id, string $calonId): RedirectResponse
    {
        $pelaksanaanData = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($pelaksanaanData['id']);
        $calonData = json_decode(base64_decode($calonId), true);
        $calon = CalonPenyedia::where('pelaksanaan_pengadaan_id', $pelaksanaan->id)->findOrFail($calonData['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'input_penyedia') {
            return back()->with('error', 'Tidak dapat menghapus calon penyedia pada tahap ini');
        }

        $namaPenyedia = $calon->nama;
        $calon->delete();

        ActivityLog::log(
            'Hapus Calon Penyedia',
            'pelaksanaan_pengadaan',
            "Calon penyedia '{$namaPenyedia}' dihapus dari pelaksanaan #{$pelaksanaan->id}",
            'warning',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'nama_penyedia' => $namaPenyedia]
        );

        return back()->with('success', 'Calon penyedia berhasil dihapus');
    }

    // -------------------------------------------------------------------------
    // Advance sub-step within pemilihan_penyedia
    // -------------------------------------------------------------------------

    public function advanceTahap(string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia()) {
            return back()->with('error', 'Status tidak sesuai');
        }

        $tahap = $pelaksanaan->tahap_pemilihan;

        if ($pelaksanaan->mode_pemilihan === 'tunggal') {
            $flow = ['input_penyedia' => 'input_harga'];
        } else {
            $flow = [
                'input_penyedia' => 'input_penawaran',
                'input_penawaran' => 'evaluasi',
                'evaluasi' => 'negosiasi_harga',
                'negosiasi_harga' => 'penetapan',
            ];
        }

        if (! isset($flow[$tahap])) {
            return back()->with('error', 'Tahap tidak dapat dilanjutkan');
        }

        if ($tahap === 'input_penyedia') {
            $minPenyedia = $pelaksanaan->mode_pemilihan === 'kompetitif' ? 2 : 1;

            if ($pelaksanaan->calonPenyedia()->count() < $minPenyedia) {
                $msg = $pelaksanaan->mode_pemilihan === 'kompetitif'
                    ? 'Minimal 2 calon penyedia harus ditambahkan untuk mode kompetitif'
                    : 'Data penyedia harus diisi';

                return back()->with('error', $msg);
            }
        }

        if ($tahap === 'input_penawaran') {
            $calonIds = $pelaksanaan->calonPenyedia()->pluck('id')->toArray();
            $itemIds = $pelaksanaan->items()->pluck('id')->toArray();
            $expectedCount = count($calonIds) * count($itemIds);
            $actualCount = PenawaranPenyedia::whereIn('calon_penyedia_id', $calonIds)
                ->whereIn('pelaksanaan_pengadaan_item_id', $itemIds)
                ->whereNotNull('harga_penawaran')
                ->count();

            if ($actualCount < $expectedCount) {
                return back()->with('error', 'Semua harga penawaran harus diisi sebelum melanjutkan');
            }
        }

        if ($tahap === 'evaluasi') {
            if (! $pelaksanaan->calonPenyedia()->where('status', 'negosiasi')->exists()) {
                return back()->with('error', 'Minimal 1 calon penyedia harus dipilih untuk negosiasi');
            }
        }

        if ($tahap === 'negosiasi_harga') {
            $negosiasiIds = $pelaksanaan->calonPenyedia()->where('status', 'negosiasi')->pluck('id')->toArray();
            $itemIds = $pelaksanaan->items()->pluck('id')->toArray();
            $expected = count($negosiasiIds) * count($itemIds);
            $actual = PenawaranPenyedia::whereIn('calon_penyedia_id', $negosiasiIds)
                ->whereIn('pelaksanaan_pengadaan_item_id', $itemIds)
                ->whereNotNull('harga_negosiasi')
                ->count();

            if ($actual < $expected) {
                return back()->with('error', 'Semua harga negosiasi harus diisi sebelum melanjutkan ke penetapan');
            }
        }

        $pelaksanaan->update(['tahap_pemilihan' => $flow[$tahap]]);

        ActivityLog::log(
            'Advance Tahap Pemilihan',
            'pelaksanaan_pengadaan',
            "Tahap pemilihan pelaksanaan #{$pelaksanaan->id} dilanjutkan dari '{$tahap}' ke '{$flow[$tahap]}'",
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'dari' => $tahap, 'ke' => $flow[$tahap]]
        );

        return back()->with('success', 'Tahap berhasil dilanjutkan');
    }

    // -------------------------------------------------------------------------
    // Penawaran Harga (kompetitif mode)
    // -------------------------------------------------------------------------

    public function storePenawaran(StorePenawaranRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'input_penawaran') {
            return back()->with('error', 'Tidak dapat menyimpan penawaran pada tahap ini');
        }

        DB::transaction(function () use ($request) {
            foreach ($request->penawaran as $item) {
                PenawaranPenyedia::updateOrCreate(
                    [
                        'calon_penyedia_id' => $item['calon_penyedia_id'],
                        'pelaksanaan_pengadaan_item_id' => $item['pelaksanaan_pengadaan_item_id'],
                    ],
                    ['harga_penawaran' => $item['harga_penawaran']]
                );
            }
        });

        ActivityLog::log(
            'Simpan Harga Penawaran',
            'pelaksanaan_pengadaan',
            "Harga penawaran pelaksanaan #{$pelaksanaan->id} berhasil disimpan (".count($request->penawaran).' item)',
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'jumlah_penawaran' => count($request->penawaran)]
        );

        return back()->with('success', 'Harga penawaran berhasil disimpan');
    }

    // -------------------------------------------------------------------------
    // Harga Negosiasi Kompetitif (after evaluasi)
    // -------------------------------------------------------------------------

    public function storeNegosiasiKompetitif(StoreNegosiasiKompetitifRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'negosiasi_harga') {
            return back()->with('error', 'Tidak dapat menyimpan harga negosiasi pada tahap ini');
        }

        $negosiasiCalonIds = $pelaksanaan->calonPenyedia()
            ->where('status', 'negosiasi')
            ->pluck('id')
            ->toArray();

        // Validate harga_negosiasi <= harga_penawaran for each item
        foreach ($request->penawaran as $item) {
            if (! in_array($item['calon_penyedia_id'], $negosiasiCalonIds)) {
                continue;
            }

            $existingPenawaran = PenawaranPenyedia::where('calon_penyedia_id', $item['calon_penyedia_id'])
                ->where('pelaksanaan_pengadaan_item_id', $item['pelaksanaan_pengadaan_item_id'])
                ->whereNotNull('harga_penawaran')
                ->first();

            if ($existingPenawaran && $item['harga_negosiasi'] > $existingPenawaran->harga_penawaran) {
                return back()->with('error', 'Harga negosiasi tidak boleh melebihi harga penawaran awal');
            }
        }

        DB::transaction(function () use ($request, $negosiasiCalonIds) {
            foreach ($request->penawaran as $item) {
                if (! in_array($item['calon_penyedia_id'], $negosiasiCalonIds)) {
                    continue;
                }

                PenawaranPenyedia::updateOrCreate(
                    [
                        'calon_penyedia_id' => $item['calon_penyedia_id'],
                        'pelaksanaan_pengadaan_item_id' => $item['pelaksanaan_pengadaan_item_id'],
                    ],
                    ['harga_negosiasi' => $item['harga_negosiasi']]
                );
            }
        });

        ActivityLog::log(
            'Simpan Harga Negosiasi Kompetitif',
            'pelaksanaan_pengadaan',
            "Harga negosiasi kompetitif pelaksanaan #{$pelaksanaan->id} berhasil disimpan",
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'jumlah_negosiasi' => count($negosiasiCalonIds)]
        );

        return back()->with('success', 'Harga negosiasi berhasil disimpan');
    }

    // -------------------------------------------------------------------------
    // Evaluasi Penawaran (kompetitif mode)
    // -------------------------------------------------------------------------

    public function evaluasiPenawaran(EvaluasiPenawaranRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'evaluasi') {
            return back()->with('error', 'Tidak dapat melakukan evaluasi pada tahap ini');
        }

        DB::transaction(function () use ($request, $pelaksanaan) {
            $pelaksanaan->calonPenyedia()->update(['status' => 'kandidat']);
            CalonPenyedia::whereIn('id', $request->negosiasi_ids)
                ->where('pelaksanaan_pengadaan_id', $pelaksanaan->id)
                ->update(['status' => 'negosiasi']);
        });

        ActivityLog::log(
            'Evaluasi Penawaran',
            'pelaksanaan_pengadaan',
            "Evaluasi penawaran pelaksanaan #{$pelaksanaan->id} selesai (".count($request->negosiasi_ids).' penyedia masuk negosiasi)',
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'negosiasi_count' => count($request->negosiasi_ids)]
        );

        return back()->with('success', 'Evaluasi penawaran berhasil disimpan');
    }

    // -------------------------------------------------------------------------
    // Penetapan Penyedia (kompetitif mode)
    // -------------------------------------------------------------------------

    public function tetapkanPenyedia(TetapkanPenyediaRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'penetapan') {
            return back()->with('error', 'Tidak dapat menetapkan penyedia pada tahap ini');
        }

        $calon = CalonPenyedia::where('pelaksanaan_pengadaan_id', $pelaksanaan->id)
            ->where('status', 'negosiasi')
            ->findOrFail($request->calon_penyedia_id);

        DB::transaction(function () use ($pelaksanaan, $calon, $request) {
            $pelaksanaan->calonPenyedia()->where('id', '!=', $calon->id)->update(['status' => 'kandidat']);
            $calon->update(['status' => 'terpilih']);

            foreach ($pelaksanaan->items as $item) {
                $penawaran = PenawaranPenyedia::where('calon_penyedia_id', $calon->id)
                    ->where('pelaksanaan_pengadaan_item_id', $item->id)
                    ->first();

                if ($penawaran) {
                    $item->update([
                        'unit_price' => $penawaran->harga_negosiasi ?? $penawaran->harga_penawaran,
                    ]);
                }
            }

            $pelaksanaan->update([
                'penyedia_name' => $calon->nama,
                'contract_number' => $request->contract_number,
                'contract_date' => $request->contract_date,
                'keterangan' => $request->keterangan,
                'tahap_pemilihan' => 'selesai',
            ]);

            $pelaksanaan->calculateTotal();
        });

        ActivityLog::log(
            'Tetapkan Penyedia',
            'pelaksanaan_pengadaan',
            "Penyedia '{$calon->nama}' ditetapkan untuk pelaksanaan #{$pelaksanaan->id} (kontrak: {$request->contract_number})",
            'success',
            [
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
                'calon_penyedia_id' => $calon->id,
                'nama_penyedia' => $calon->nama,
                'contract_number' => $request->contract_number,
            ]
        );

        return back()->with('success', 'Penyedia berhasil ditetapkan');
    }

    // -------------------------------------------------------------------------
    // Set Harga Negosiasi (tunggal mode)
    // -------------------------------------------------------------------------

    public function setHargaNegosiasi(SetHargaNegosiasiRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        if (! $pelaksanaan->isPemilihanPenyedia() || $pelaksanaan->tahap_pemilihan !== 'input_harga') {
            return back()->with('error', 'Tidak dapat menyimpan harga pada tahap ini');
        }

        $calon = $pelaksanaan->calonPenyedia()->first();

        if (! $calon) {
            return back()->with('error', 'Data penyedia belum diisi');
        }

        DB::transaction(function () use ($pelaksanaan, $calon, $request) {
            foreach ($request->harga as $item) {
                $pelaksanaanItem = PelaksanaanPengadaanItem::where('pelaksanaan_pengadaan_id', $pelaksanaan->id)
                    ->findOrFail($item['pelaksanaan_pengadaan_item_id']);

                PenawaranPenyedia::updateOrCreate(
                    [
                        'calon_penyedia_id' => $calon->id,
                        'pelaksanaan_pengadaan_item_id' => $pelaksanaanItem->id,
                    ],
                    ['harga_negosiasi' => $item['harga_negosiasi']]
                );

                $pelaksanaanItem->update(['unit_price' => $item['harga_negosiasi']]);
            }

            $calon->update(['status' => 'terpilih']);

            $pelaksanaan->update([
                'penyedia_name' => $calon->nama,
                'contract_number' => $request->contract_number,
                'contract_date' => $request->contract_date,
                'keterangan' => $request->keterangan,
                'tahap_pemilihan' => 'selesai',
            ]);

            $pelaksanaan->calculateTotal();
        });

        ActivityLog::log(
            'Set Harga Negosiasi Tunggal',
            'pelaksanaan_pengadaan',
            "Harga negosiasi dan kontrak pelaksanaan #{$pelaksanaan->id} berhasil disimpan (penyedia: {$calon->nama})",
            'success',
            [
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
                'nama_penyedia' => $calon->nama,
                'contract_number' => $request->contract_number,
            ]
        );

        return back()->with('success', 'Harga negosiasi dan data kontrak berhasil disimpan');
    }

    // -------------------------------------------------------------------------
    // Advance main status
    // -------------------------------------------------------------------------

    public function advanceStatus(string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);
        $userRole = Auth::user()->role;

        // Role-based check per transition
        if ($pelaksanaan->isPerencanaan() || $pelaksanaan->isPemilihanPenyedia()) {
            if (! in_array($userRole, ['Admin', 'Pejabat Pengadaan'])) {
                return back()->with('error', 'Tidak memiliki akses untuk melanjutkan tahap ini');
            }
        }

        if ($pelaksanaan->isSerahTerima()) {
            if (! in_array($userRole, ['Admin', 'PPK'])) {
                return back()->with('error', 'Tidak memiliki akses untuk menyelesaikan serah terima');
            }
        }

        if ($pelaksanaan->isPemilihanPenyedia()) {
            if ($pelaksanaan->tahap_pemilihan !== 'selesai') {
                return back()->with('error', 'Proses pemilihan penyedia belum selesai');
            }
        }

        if ($pelaksanaan->isSerahTerima() && ! $pelaksanaan->canCompleteVerification()) {
            return back()->with('error', 'Semua item harus diverifikasi sebelum menyelesaikan proses');
        }

        if (! $pelaksanaan->advanceStatus()) {
            return back()->with('error', 'Status tidak dapat diubah');
        }

        if ($pelaksanaan->isCompleted()) {
            $pelaksanaan->update([
                'verification_completed_at' => now(),
                'approved_by' => Auth::id(),
            ]);
        }

        $pelaksanaan->refresh();
        ActivityLog::log(
            'Advance Status Pelaksanaan',
            'pelaksanaan_pengadaan',
            "Status pelaksanaan pengadaan #{$pelaksanaan->id} diperbarui menjadi '{$pelaksanaan->status}'",
            'success',
            ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'status_baru' => $pelaksanaan->status]
        );

        // Send notifications based on new status
        if ($pelaksanaan->status === 'serah_terima') {
            // Notify all PPK users that serah terima phase has started
            $ppkUsers = User::whereHas('roles', fn ($q) => $q->where('name', 'PPK'))->get();
            Notification::send($ppkUsers, new PelaksanaanMasukSerahTerima($pelaksanaan->load('perencanaanPengadaan')));
        } elseif ($pelaksanaan->status === 'completed') {
            // Notify the creator (Pejabat Pengadaan) that serah terima is done
            if ($pelaksanaan->creator) {
                $pelaksanaan->creator->notify(new PelaksanaanSerahTerimaSelesai($pelaksanaan->load('perencanaanPengadaan')));
            }
        }

        return back()->with('success', 'Status berhasil diperbarui');
    }

    public function tallyItem(Request $request, PelaksanaanPengadaanItem $item): RedirectResponse
    {
        $action = $request->input('action'); // 'increment' or 'decrement'
        $quantity = max(1, (int) $request->input('quantity', 1));
        $pelaksanaan = $item->pelaksanaanPengadaan;

        if ($pelaksanaan->status !== 'serah_terima') {
            return back()->with('error', 'Tally hanya dapat dilakukan pada status Serah Terima');
        }

        if ($pelaksanaan->control_sheet_printed_at) {
            return back()->with('error', 'Tally tidak dapat diubah setelah lembar kontrol dicetak');
        }

        if ($action === 'increment') {
            if ($item->qty_tally_count >= $item->qty) {
                return back()->with('error', 'Jumlah tally tidak boleh melebihi jumlah barang ('.$item->qty.')');
            }
            $add = min($quantity, $item->qty - $item->qty_tally_count);
            $item->increment('qty_tally_count', $add);
        } elseif ($action === 'decrement' && $item->qty_tally_count > 0) {
            $sub = min($quantity, $item->qty_tally_count);
            $item->decrement('qty_tally_count', $sub);
        }

        $item->refresh();

        // Auto-verify if tally matches qty
        if ($item->qty_tally_count === $item->qty) {
            $item->update([
                'qty_received' => $item->qty_tally_count,
                'is_verified' => true,
            ]);
        } else {
            $item->update(['is_verified' => false]);
        }

        return back();
    }

    public function resetTally(PelaksanaanPengadaanItem $item): RedirectResponse
    {
        $pelaksanaan = $item->pelaksanaanPengadaan;

        if ($pelaksanaan->status !== 'serah_terima') {
            return back()->with('error', 'Reset tally hanya dapat dilakukan pada status Serah Terima');
        }

        if ($pelaksanaan->control_sheet_printed_at) {
            return back()->with('error', 'Tally tidak dapat diubah setelah lembar kontrol dicetak');
        }

        $item->update([
            'qty_tally_count' => 0,
            'is_verified' => false,
        ]);

        ActivityLog::log(
            'Reset Tally Item',
            'pelaksanaan_pengadaan',
            "Tally item #{$item->id} direset pada pelaksanaan #{$item->pelaksanaanPengadaan->id}",
            'warning',
            ['pelaksanaan_pengadaan_id' => $item->pelaksanaanPengadaan->id, 'item_id' => $item->id]
        );

        return back()->with('success', 'Tally berhasil direset');
    }

    public function verifyManual(VerifyHandoverRequest $request, string $id): RedirectResponse
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);
        if (! $pelaksanaan->isSerahTerima()) {
            return back()->with('error', 'Verifikasi manual hanya dapat dilakukan pada status Serah Terima');
        }

        if (! $pelaksanaan->control_sheet_printed_at) {
            return back()->with('error', 'Verifikasi manual hanya dapat dilakukan setelah lembar kontrol dicetak');
        }

        $isMatch = $request->boolean('is_match');
        $filePath = null;

        if ($request->hasFile('verification_document')) {
            $filePath = $request->file('verification_document')->store('verifikasi-serah-terima', 'public');
        }

        DB::transaction(function () use ($pelaksanaan, $isMatch, $filePath) {
            $pelaksanaan->update([
                'verification_method' => 'manual',
                'verification_document' => $filePath,
            ]);

            // Update all items based on match status
            foreach ($pelaksanaan->items as $item) {
                if ($isMatch) {
                    // Mark all items as verified with qty_received = qty
                    $item->update([
                        'qty_received' => $item->qty,
                        'is_verified' => true,
                    ]);
                } else {
                    // Mark all items as not verified when status is tidak sesuai
                    $item->update([
                        'is_verified' => false,
                    ]);
                }
            }
        });

        if ($isMatch) {
            ActivityLog::log(
                'Verifikasi Manual Serah Terima',
                'pelaksanaan_pengadaan',
                "Verifikasi manual serah terima pelaksanaan #{$pelaksanaan->id} berhasil — semua item sesuai",
                'success',
                ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'is_match' => true]
            );

            return back()->with('success', 'Verifikasi manual berhasil disimpan. Semua item telah diverifikasi sesuai.');
        } else {
            ActivityLog::log(
                'Verifikasi Manual Serah Terima',
                'pelaksanaan_pengadaan',
                "Verifikasi manual serah terima pelaksanaan #{$pelaksanaan->id} disimpan — perlu pengecekan lebih lanjut",
                'warning',
                ['pelaksanaan_pengadaan_id' => $pelaksanaan->id, 'is_match' => false]
            );

            return back()->with('warning', 'Verifikasi manual disimpan. Silakan lakukan pengecekan lebih lanjut.');
        }
    }

    public function downloadTechnicalSpec(string $id)
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        $pelaksanaan->load(['perencanaanPengadaan', 'items.perencanaanPengadaanItem']);

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('exports.technical_spec_pdf', [
            'pelaksanaan' => $pelaksanaan,
        ]);

        return $pdf->stream('spesifikasi-teknis-'.$pelaksanaan->id.'.pdf');
    }

    public function downloadControlSheet(string $id)
    {
        $data = json_decode(base64_decode($id), true);
        $pelaksanaan = PelaksanaanPengadaan::findOrFail($data['id']);

        $pelaksanaan->load(['perencanaanPengadaan', 'items.perencanaanPengadaanItem']);

        // Mark control sheet as printed (locks tally)
        if (! $pelaksanaan->control_sheet_printed_at) {
            $pelaksanaan->update(['control_sheet_printed_at' => now()]);

            ActivityLog::log(
                'Cetak Lembar Kontrol',
                'pelaksanaan_pengadaan',
                "Lembar kontrol pelaksanaan #{$pelaksanaan->id} dicetak — tally dikunci",
                'success',
                ['pelaksanaan_pengadaan_id' => $pelaksanaan->id]
            );
        }

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('exports.control_sheet_pdf', [
            'pelaksanaan' => $pelaksanaan,
        ]);

        return $pdf->stream('lembar-kontrol-'.$pelaksanaan->id.'.pdf');
    }
}
