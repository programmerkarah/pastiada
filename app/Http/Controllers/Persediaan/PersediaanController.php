<?php

namespace App\Http\Controllers\Persediaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Persediaan\UpdateBarangRequest;
use App\Models\ActivityLog;
use App\Models\DraftStokPersediaan;
use App\Models\Persediaan;
use App\Models\User;
use App\Models\UsulanPersediaan;
use App\Notifications\BarangBaru;
use App\Notifications\BarangDiverifikasi;
use App\Notifications\BarangMetadataEdit;
use App\Notifications\StokDiverifikasi;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class PersediaanController extends Controller
{
    public function index(Request $data, ?int $notificationRejectedItemId = null)
    {
        if ($data->has('data')) {
            $request = json_decode(base64_decode($data->input('data')), true);
        } else {
            $request = $data->all();
        }

        $perPage = $request['per_page'] ?? 10;
        $nama = $request['nama'] ?? null;
        $kategori = $request['kategori'] ?? null;
        $flag_active = $request['flag_active'] ?? null;
        $flag_revisi = $request['flag_revisi'] ?? null;
        $flag_ditolak = $request['flag_ditolak'] ?? null;
        $page = $request['page'] ?? 1;
        $viewerRole = Auth::user()?->role ?? 'Guest';

        if (in_array($viewerRole, ['Guest', 'User'], true)) {
            $flag_active = 1;
            $flag_revisi = 0;
            $flag_ditolak = 0;
        }

        $items = Persediaan::with('barang')
            ->when($nama, fn ($q) => $q->where('nama_barang', 'like', "%{$nama}%"))
            ->when($kategori, fn ($q) => $q->where('kategori', $kategori))
            ->when(isset($flag_active), fn ($q) => $q->where('flag_active', $flag_active))
            ->when(isset($flag_revisi), fn ($q) => $q->where('flag_revisi', $flag_revisi))
            ->when(isset($flag_ditolak), fn ($q) => $q->where('flag_ditolak', $flag_ditolak))
            ->orderBy('nama_barang', 'asc')
            ->paginate($perPage, ['*'], 'page', $page);

        $drafts = DraftStokPersediaan::get()->keyBy('id_barang');

        $items->getCollection()->transform(function ($item) use ($drafts) {
            $item->status_draft = $drafts[$item->id_barang]->status_draft ?? null;
            $item->has_pending_stock = isset($drafts[$item->id_barang]) && $drafts[$item->id_barang]->status_draft === 6;
            $item->nama_barang = ($item->nama_barang !== '') ? $item->nama_barang : $drafts[$item->id_barang]->nama_barang;
            $item->merk = ($item->merk !== '') ? $item->merk : $drafts[$item->id_barang]->merk;
            $item->kategori = ($item->kategori !== '') ? $item->kategori : $drafts[$item->id_barang]->kategori;
            $item->satuan = ($item->kategori !== '') ? $item->satuan : $drafts[$item->id_barang]->satuan;

            return $item;
        });

        $kategoriOptions = Persediaan::query()
            ->whereNotNull('kategori')
            ->where('kategori', '!=', '')
            ->distinct()
            ->pluck('kategori')
            ->merge(
                DraftStokPersediaan::query()
                    ->whereNotNull('kategori')
                    ->where('kategori', '!=', '')
                    ->distinct()
                    ->pluck('kategori')
            )
            ->map(fn ($kategori) => trim((string) $kategori))
            ->filter()
            ->unique()
            ->sort()
            ->values();

        $notificationRejectedItem = null;

        if ($notificationRejectedItemId !== null) {
            $targetItem = Persediaan::query()->find($notificationRejectedItemId);

            if ($targetItem) {
                $draft = DraftStokPersediaan::query()
                    ->where('id_barang', $targetItem->id_barang)
                    ->whereIn('status_draft', [1, 5])
                    ->latest('id')
                    ->first();

                $targetItem->status_draft = $draft?->status_draft;
                $targetItem->has_pending_stock = $draft?->status_draft === 6;
                $targetItem->nama_barang = $targetItem->nama_barang !== '' ? $targetItem->nama_barang : ($draft?->nama_barang ?? $targetItem->nama_barang);
                $targetItem->merk = $targetItem->merk !== '' ? $targetItem->merk : ($draft?->merk ?? $targetItem->merk);
                $targetItem->kategori = $targetItem->kategori !== '' ? $targetItem->kategori : ($draft?->kategori ?? $targetItem->kategori);
                $targetItem->satuan = $targetItem->satuan !== '' ? $targetItem->satuan : ($draft?->satuan ?? $targetItem->satuan);
                $notificationRejectedItem = $targetItem;
            }
        }

        return Inertia::render('persediaan/StokPersediaan', [
            'itemsArr' => $items,
            'perPage' => (int) $perPage,
            'kategoriOptions' => $kategoriOptions,
            'notificationRejectedItem' => $notificationRejectedItem,
            'notificationRejectedReason' => $data->session()->get('notification_rejected_reason'),
            'filters' => compact('nama', 'kategori', 'perPage'),
        ]);
    }

    public function autocomplete(Request $request)
    {
        $namaBarang = $request->input('nama_barang');
        $merk = $request->input('merk');

        $query = Persediaan::query();

        if ($namaBarang) {
            $query->where('nama_barang', 'like', '%'.$namaBarang.'%');
        }

        if ($merk) {
            $query->where('merk', 'like', '%'.$merk.'%');
        }

        $query->orderBy('nama_barang', 'asc');
        $query->orderBy('merk', 'asc');

        return response()->json($query->limit(10)->get(['nama_barang', 'merk', 'satuan']));
    }

    public function autocomplete_active(Request $request)
    {
        $namaBarang = $request->input('nama_barang');
        $merk = $request->input('merk');

        $query = Persediaan::query();

        if ($namaBarang) {
            $query->where('nama_barang', 'like', '%'.$namaBarang.'%');
        }

        if ($merk) {
            $query->where('merk', 'like', '%'.$merk.'%');
        }
        $query->where('flag_active', true);
        $query->where('stok_tersedia', '>', 0);

        $query->orderBy('nama_barang', 'asc');
        $query->orderBy('merk', 'asc');

        return response()->json($query->limit(10)->get(['nama_barang', 'merk', 'satuan', 'stok_tersedia']));
    }

    public function satuanList()
    {
        $satuan = Persediaan::query()
            ->whereNotNull('satuan')
            ->where('satuan', '!=', '')
            ->distinct()
            ->orderBy('satuan', 'asc')
            ->pluck('satuan');

        return response()->json($satuan);
    }

    public function detail(Request $request)
    {
        $nama = $request->input('nama');
        $merk = $request->input('merk');
        // echo json_encode($merk);exit();

        $barang = Persediaan::where('nama_barang', $nama)->where('merk', $merk)->first();
        // echo json_encode($barang);exit();
        if (! $barang) {
            return response()->json([
                'message' => 'Barang tidak ditemukan',
                'error' => true,
            ]);
        }

        return response()->json([
            'data' => [
                'kategori' => $barang->kategori,
                'satuan' => $barang->satuan,
                'stok_barang' => $barang->stok_barang,
                'stok_tersedia' => $barang->stok_tersedia,
                'stok_booking' => $barang->stok_booking,
            ],
        ]);
    }

    public function exists(Request $request)
    {
        $nama = $request->input('nama');
        $merk = $request->input('merk');
        $exists = Persediaan::where('nama_barang', $nama)->where('merk', $merk)->exists();

        return response()->json(['exists' => $exists]);
    }

    public function verifikasiTambah()
    {
        $drafts = DraftStokPersediaan::query()
            ->join('stok_persediaan as stok', 'stok.id_barang', '=', 'draft_stok_persediaan.id_barang')
            ->where('draft_stok_persediaan.status_draft', 1)
            ->where('stok.flag_active', 0)
            ->orderByDesc('draft_stok_persediaan.created_at')
            ->get([
                'draft_stok_persediaan.id',
                'draft_stok_persediaan.id_barang',
                'draft_stok_persediaan.nama_barang',
                'draft_stok_persediaan.merk',
                'draft_stok_persediaan.kategori',
                'draft_stok_persediaan.satuan',
                'draft_stok_persediaan.jumlah_barang',
                'draft_stok_persediaan.created_by',
                'draft_stok_persediaan.created_at',
            ])
            ->unique('id_barang')
            ->values();

        $userNames = User::query()
            ->whereIn('id', $drafts->pluck('created_by')->filter()->unique()->values())
            ->pluck('name', 'id');

        return Inertia::render('persediaan/VerifikasiTambahBarang', [
            'drafts' => $drafts->map(fn ($draft) => [
                'id_barang' => (int) $draft->id_barang,
                'nama_barang' => (string) $draft->nama_barang,
                'merk' => (string) ($draft->merk ?? '-'),
                'kategori' => (string) ($draft->kategori ?? '-'),
                'satuan' => (string) ($draft->satuan ?? '-'),
                'jumlah_barang' => (int) $draft->jumlah_barang,
                'operator_name' => (string) ($userNames[$draft->created_by] ?? 'Operator'),
                'created_at' => optional($draft->created_at)?->toISOString(),
            ]),
        ]);
    }

    public function verifikasi($id)
    {
        $draft = DraftStokPersediaan::where('id_barang', $id)->where('status_draft', 1)->firstOrFail();
        $stok = Persediaan::findOrFail($id);

        DB::beginTransaction();
        try {
            // Update stok_persediaan dari draft
            $stok->nama_barang = $draft->nama_barang;
            $stok->merk = $draft->merk;
            $stok->kategori = $draft->kategori;
            $stok->satuan = $draft->satuan;
            $stok->stok_barang = $draft->jumlah_barang;
            $stok->stok_tersedia = $draft->jumlah_barang;
            $stok->flag_active = 1;
            $stok->flag_revisi = 0;
            $stok->updated_by = Auth::id();
            $stok->approved_by = Auth::id();
            $stok->approved_at = now();
            $stok->save();

            // Update draft status_draft = 2 (verified)
            $draft->approved_by = Auth::id();
            $draft->status_draft = 2;
            $draft->save();

            DB::commit();

            // Notify operator that the new barang was verified/approved
            if ($draft->created_by) {
                /** @var User|null $creator */
                $creator = User::find($draft->created_by);
                $creator?->notify(new BarangDiverifikasi($draft, 'disetujui'));
            }

            ActivityLog::log(
                action: 'Verifikasi Barang',
                type: 'barang',
                description: "Memverifikasi barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $stok->id_barang,
                    'status_draft' => 2,
                ]
            );

            return redirect()->route('persediaan.index')->with('success', 'Barang berhasil diverifikasi.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Verifikasi Barang Gagal',
                type: 'error',
                description: 'Gagal memverifikasi barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $id,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->route('persediaan.index')->with('error', 'Gagal verifikasi barang: '.$e->getMessage());
        }
    }

    /**
     * Update metadata barang yang status_ditolak=1 dan status_draft=5 oleh operator
     */
    public function updateDraftDitolak(Request $request)
    {
        $requestData = $request->has('data')
            ? json_decode(base64_decode($request->input('data')), true)
            : $request->all();

        $id = $requestData['id_barang'] ?? null;
        DB::beginTransaction();
        try {
            $item = Persediaan::findOrFail($id);
            $validatedNamaBarang = trim((string) ($requestData['nama_barang'] ?? $item->nama_barang));
            $validatedMerk = trim((string) ($requestData['merk'] ?? $item->merk));
            $validatedKategori = trim((string) ($requestData['kategori'] ?? $item->kategori));
            $validatedSatuan = trim((string) ($requestData['satuan'] ?? $item->satuan));

            // Validasi: hanya operator dan barang status_ditolak=1 dan status_draft=5
            if (session('active_role') !== 'Operator' || $item->flag_ditolak != 1) {
                ActivityLog::log(
                    action: 'Pengajuan Revisi Ditolak',
                    type: 'barang',
                    description: 'Pengajuan revisi barang ditolak karena akses tidak valid.',
                    status: 'warning',
                    metadata: [
                        'id_barang' => $id,
                        'active_role' => session('active_role'),
                    ]
                );

                return redirect()->back()->with('error', 'Akses tidak diizinkan.');
            }

            $isNewBarang = $item->flag_active == 0;
            $newStokBarang = isset($requestData['stok_barang']) ? (int) $requestData['stok_barang'] : $item->stok_barang;

            $hasMetadataChanges =
                $validatedNamaBarang !== (string) $item->nama_barang ||
                $validatedMerk !== (string) $item->merk ||
                $validatedKategori !== (string) $item->kategori ||
                $validatedSatuan !== (string) $item->satuan ||
                ($isNewBarang && $newStokBarang !== (int) $item->stok_barang);

            if (! $hasMetadataChanges) {
                DB::rollBack();

                return redirect()->back()->withErrors([
                    'error' => 'Tidak ada perubahan data barang. Silakan ubah minimal satu field sebelum mengirim ulang.',
                ]);
            }

            // Untuk revisi barang aktif yang ditolak, abaikan perubahan stok dari request
            if (! $isNewBarang) {
                $newStokBarang = $item->stok_barang;
            }

            // Reset flag_ditolak, set flag_revisi
            $item->flag_ditolak = 0;
            $item->flag_revisi = 1; // 1 untuk revisi metadata
            $item->updated_by = Auth::id();
            $item->updated_at = now();
            $item->save();

            // Buat draft baru untuk diverifikasi
            $draft = DraftStokPersediaan::create([
                'id_barang' => $id,
                'nama_barang' => $validatedNamaBarang,
                'merk' => $validatedMerk,
                'kategori' => $validatedKategori,
                'satuan' => $validatedSatuan,
                'jumlah_barang' => $newStokBarang,
                'created_by' => Auth::id(),
                'approved_by' => null,
                'status_draft' => 1,
            ]);

            DB::commit();

            if ($draft) {
                if ($isNewBarang) {
                    $verifikators = User::whereHas('roles', fn ($q) => $q->where('name', 'Verifikator'))->get();
                    $operatorName = Auth::user()?->name ?? 'Operator';
                    Notification::send($verifikators, new BarangBaru($draft, $operatorName));
                } else {
                    $verifikators = User::whereHas('roles', fn ($q) => $q->where('name', 'Verifikator'))->get();
                    Notification::send($verifikators, new BarangMetadataEdit($draft));
                }
            }

            ActivityLog::log(
                action: 'Pengajuan Revisi Barang',
                type: 'barang',
                description: "Mengajukan revisi metadata barang {$item->nama_barang} ({$item->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $item->id_barang,
                    'status_draft' => 1,
                ]
            );

            return redirect()->route('persediaan.index')->with('success', 'Draft revisi metadata barang berhasil diajukan dan menunggu verifikasi.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Pengajuan Revisi Barang Gagal',
                type: 'error',
                description: 'Gagal mengajukan revisi metadata barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $id,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->back()->with('error', 'Gagal update draft: '.$e->getMessage());
        }
    }

    public function updateBarang(UpdateBarangRequest $request, int $id)
    {
        $activeRole = session('active_role');
        $validated = $request->validated();

        DB::beginTransaction();
        try {
            $stok = Persediaan::findOrFail($id);
            $metadataChanged =
                trim((string) $validated['nama_barang']) !== trim((string) $stok->nama_barang) ||
                trim((string) $validated['merk']) !== trim((string) $stok->merk) ||
                trim((string) $validated['kategori']) !== trim((string) $stok->kategori) ||
                trim((string) $validated['satuan']) !== trim((string) $stok->satuan) ||
                trim((string) ($validated['kodefikasi_barang'] ?? '')) !== trim((string) ($stok->kodefikasi_barang ?? '')) ||
                trim((string) ($validated['kode_barang'] ?? '')) !== trim((string) ($stok->kode_barang ?? ''));

            if (! $metadataChanged) {
                DB::rollBack();

                return redirect()->back()->withErrors([
                    'error' => 'Tidak ada perubahan metadata barang. Silakan ubah minimal satu field sebelum mengirim.',
                ]);
            }

            if ($activeRole === 'Admin' || $activeRole === 'Verifikator') {
                DraftStokPersediaan::where('id_barang', $stok->id_barang)
                    ->whereIn('status_draft', [1, 6])
                    ->update([
                        'status_draft' => 4,
                        'approved_by' => Auth::id(),
                        'updated_at' => now(),
                    ]);

                $stok->nama_barang = $validated['nama_barang'];
                $stok->merk = $validated['merk'];
                $stok->kategori = $validated['kategori'];
                $stok->satuan = $validated['satuan'];
                $stok->stok_barang = $validated['stok_barang'];
                $stok->stok_tersedia = max(0, $validated['stok_barang'] - $stok->stok_booking);

                // Update kodefikasi_barang if provided (Admin/Verifikator only)
                if (! empty($validated['kodefikasi_barang'])) {
                    $stok->kodefikasi_barang = $validated['kodefikasi_barang'];
                }

                // Update kode_barang if provided (Admin/Verifikator only)
                if (! empty($validated['kode_barang'])) {
                    $stok->kode_barang = $validated['kode_barang'];
                }

                $stok->flag_revisi = 0;
                $stok->flag_ditolak = 0;
                $stok->updated_by = Auth::id();
                $stok->approved_by = Auth::id();
                $stok->approved_at = now();
                $stok->save();

                DB::commit();

                ActivityLog::log(
                    action: 'Update Barang',
                    type: 'barang',
                    description: "{$activeRole} memperbarui barang {$stok->nama_barang} ({$stok->merk})",
                    status: 'success',
                    metadata: [
                        'id_barang' => $stok->id_barang,
                        'role' => $activeRole,
                    ]
                );

                return redirect()->back()->with('success', 'Data barang berhasil diperbarui.');
            }

            $hasPendingDraft = DraftStokPersediaan::where('id_barang', $stok->id_barang)
                ->whereIn('status_draft', [1, 6])
                ->exists();

            if ($hasPendingDraft) {
                DB::rollBack();

                ActivityLog::log(
                    action: 'Update Barang Ditolak',
                    type: 'barang',
                    description: 'Perubahan barang ditolak karena masih ada draft pending.',
                    status: 'warning',
                    metadata: [
                        'id_barang' => $stok->id_barang,
                        'role' => $activeRole,
                    ]
                );

                return redirect()->back()->withErrors(['error' => 'Masih ada pengajuan draft yang menunggu verifikasi untuk barang ini.']);
            }

            $stok->flag_revisi = 1;
            $stok->flag_ditolak = 0;
            $stok->updated_by = Auth::id();
            $stok->save();

            $draft = DraftStokPersediaan::create([
                'id_barang' => $stok->id_barang,
                'nama_barang' => $validated['nama_barang'],
                'merk' => $validated['merk'],
                'kategori' => $validated['kategori'],
                'satuan' => $validated['satuan'],
                'jumlah_barang' => $validated['stok_barang'],
                'created_by' => Auth::id(),
                'approved_by' => null,
                'status_draft' => 1,
            ]);

            DB::commit();

            // Notify all Verifikators about the metadata change
            $verifikators = User::whereHas('roles', fn ($q) => $q->where('name', 'Verifikator'))->get();
            Notification::sendNow($verifikators, new BarangMetadataEdit($draft));

            ActivityLog::log(
                action: 'Pengajuan Perubahan Barang',
                type: 'barang',
                description: "{$activeRole} mengajukan perubahan barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $stok->id_barang,
                    'status_draft' => 1,
                    'role' => $activeRole,
                ]
            );

            return redirect()->back()->with('success', 'Perubahan barang berhasil diajukan dan menunggu verifikasi.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Update Barang Gagal',
                type: 'error',
                description: 'Gagal memperbarui data barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $id,
                    'role' => $activeRole,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->back()->withErrors(['error' => 'Gagal memperbarui data barang: '.$e->getMessage()]);
        }
    }

    public function setujuiRevisi($id)
    {
        $draft = DraftStokPersediaan::where('id_barang', $id)->where('status_draft', 1)->firstOrFail();
        // echo json_encode($draft);exit();
        $stok = Persediaan::findOrFail($id);
        $wasStockChanged = (int) $draft->jumlah_barang !== (int) $stok->stok_barang;

        DB::beginTransaction();
        try {
            // Update stok_persediaan dari draft
            $stok->nama_barang = $draft->nama_barang;
            $stok->merk = $draft->merk;
            $stok->kategori = $draft->kategori;
            $stok->satuan = $draft->satuan;
            $stok->stok_barang = $draft->jumlah_barang;
            $stok->stok_tersedia = max(0, $draft->jumlah_barang - $stok->stok_booking);
            $stok->flag_revisi = 0;
            $stok->updated_by = Auth::id();
            $stok->approved_by = Auth::id();
            $stok->approved_at = now();
            $stok->save();

            // Update draft status_draft = 3 (approve revisi)
            $draft->approved_by = Auth::id();
            $draft->status_draft = 3;
            $draft->save();

            DB::commit();

            // Notify the operator who created the draft
            $creator = User::find($draft->created_by);
            if ($creator) {
                if ($wasStockChanged) {
                    $creator->notify(new StokDiverifikasi($draft, 'disetujui'));
                } else {
                    $creator->notify(new BarangDiverifikasi($draft, 'disetujui'));
                }
            }

            ActivityLog::log(
                action: 'Setujui Revisi Barang',
                type: 'barang',
                description: "Menyetujui revisi barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $stok->id_barang,
                    'status_draft' => 3,
                ]
            );

            return redirect()->route('persediaan.index')->with('success', 'Revisi barang disetujui.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Setujui Revisi Barang Gagal',
                type: 'error',
                description: 'Gagal menyetujui revisi barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $id,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->route('persediaan.index')->with('error', 'Gagal menyetujui revisi: '.$e->getMessage());
        }
    }

    public function tolakRevisi($id)
    {
        $draft = DraftStokPersediaan::where('id_barang', $id)->firstOrFail();
        $stok = Persediaan::findOrFail($id);

        DB::beginTransaction();
        try {
            // Update stok_persediaan hanya flag_revisi
            $stok->flag_revisi = 0;
            $stok->updated_by = Auth::id();
            $stok->save();

            // Update draft status_draft = 4 (tolak revisi)
            $draft->approved_by = Auth::id();
            $draft->status_draft = 4;
            $draft->save();

            DB::commit();

            // Notify the operator who created the draft
            $creator = User::find($draft->created_by);
            if ($creator) {
                if ((int) $draft->jumlah_barang !== (int) $stok->stok_barang) {
                    $creator->notify(new StokDiverifikasi($draft, 'ditolak', 'Verifikasi oleh sistem ditolak'));
                } else {
                    $creator->notify(new BarangDiverifikasi($draft, 'ditolak', 'Verifikasi oleh sistem ditolak'));
                }
            }

            ActivityLog::log(
                action: 'Tolak Revisi Barang',
                type: 'barang',
                description: "Menolak revisi barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $stok->id_barang,
                    'status_draft' => 4,
                ]
            );

            return redirect()->route('persediaan.index')->with('success', 'Revisi barang ditolak.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Tolak Revisi Barang Gagal',
                type: 'error',
                description: 'Gagal menolak revisi barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $id,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->route('persediaan.index')->with('error', 'Gagal menolak revisi: '.$e->getMessage());
        }
    }

    public function tolakTambah(Request $request, $id)
    {
        $validated = $request->validate([
            'alasan_penolakan' => ['required', 'string', 'min:5', 'max:1000'],
        ], [
            'alasan_penolakan.required' => 'Alasan penolakan wajib diisi.',
            'alasan_penolakan.min' => 'Alasan penolakan minimal 5 karakter.',
            'alasan_penolakan.max' => 'Alasan penolakan maksimal 1000 karakter.',
        ]);

        $draft = DraftStokPersediaan::where('id_barang', $id)->firstOrFail();
        $stok = Persediaan::findOrFail($id);
        $alasanPenolakan = trim((string) $validated['alasan_penolakan']);

        DB::beginTransaction();
        try {
            // Update stok_persediaan hanya flag_ditolak
            $stok->flag_ditolak = 1;
            $stok->updated_by = Auth::id();
            $stok->save();

            // Update draft status_draft = 5 (tolak tambah)
            $draft->approved_by = Auth::id();
            $draft->status_draft = 5;
            $draft->save();

            DB::commit();

            // Notify operator that the new barang was rejected
            if ($draft->created_by) {
                /** @var User|null $creator */
                $creator = User::find($draft->created_by);
                $creator?->notify(new BarangDiverifikasi($draft, 'ditolak', $alasanPenolakan));
            }

            ActivityLog::log(
                action: 'Tolak Penambahan Barang',
                type: 'barang',
                description: "Menolak penambahan/revisi barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $stok->id_barang,
                    'status_draft' => 5,
                    'alasan_penolakan' => $alasanPenolakan,
                ]
            );

            return redirect()->route('persediaan.index')->with('success', 'Revisi barang ditolak.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Tolak Penambahan Barang Gagal',
                type: 'error',
                description: 'Gagal menolak penambahan/revisi barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $id,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->route('persediaan.index')->with('error', 'Gagal menolak revisi: '.$e->getMessage());
        }
    }

    public function usulanCreate()
    {
        $kategoriList = Persediaan::distinct()->pluck('kategori')->filter()->values();

        return inertia('usulan/create', ['kategoriList' => $kategoriList]);
    }

    public function usulanStore(Request $request)
    {
        $request->validate([
            'nama_barang' => 'required|string|max:255',
            'merk' => 'nullable|string|max:255',
            'kategori' => 'nullable|string|max:255',
            'satuan' => 'nullable|string|max:255',
            'jumlah' => 'required|integer|min:1',
        ]);

        UsulanPersediaan::create([
            'nama_barang' => $request->nama_barang,
            'merk' => $request->merk,
            'kategori' => $request->kategori,
            'satuan' => $request->satuan,
            'jumlah' => $request->jumlah,
            'user_id' => Auth::id(),
            'status' => 'Diajukan',
        ]);

        ActivityLog::log(
            action: 'Buat Usulan Barang',
            type: 'usulan',
            description: "Mengajukan usulan barang {$request->nama_barang} ({$request->merk})",
            status: 'success',
            metadata: [
                'nama_barang' => $request->nama_barang,
                'merk' => $request->merk,
                'jumlah' => $request->jumlah,
            ]
        );

        return redirect()->route('usulan.create')->with('success', 'Usulan barang berhasil diajukan.');
    }

    public function usulanPemeriksaan()
    {
        $usulan = UsulanPersediaan::where('status', 'Diajukan')->get();

        return inertia('usulan/pemeriksaan', ['usulan' => $usulan]);
    }

    public function usulanVerifikasi($id)
    {
        $usulan = UsulanPersediaan::findOrFail($id);
        $usulan->status = 'Diverifikasi';
        $usulan->operator_id = Auth::id();
        $usulan->save();

        // Tambahkan ke tabel Persediaan jika perlu
        Persediaan::create([
            'nama_barang' => $usulan->nama_barang,
            'merk' => $usulan->merk,
            'kategori' => $usulan->kategori,
            'satuan' => $usulan->satuan,
            'stok_barang' => 0,
            'stok_tersedia' => 0,
            'stok_booking' => 0,
            'created_by' => $usulan->user_id,
            'updated_by' => Auth::id(),
            'flag_active' => 0, // Perlu diverifikasi lagi oleh verifikator
        ]);

        ActivityLog::log(
            action: 'Verifikasi Usulan Barang',
            type: 'usulan',
            description: "Memverifikasi usulan barang {$usulan->nama_barang} ({$usulan->merk})",
            status: 'success',
            metadata: [
                'usulan_id' => $usulan->id,
                'status' => $usulan->status,
            ]
        );

        return back()->with('success', 'Usulan barang berhasil diverifikasi dan ditambahkan ke persediaan.');
    }

    public function usulanTolak($id)
    {
        $usulan = UsulanPersediaan::findOrFail($id);
        $usulan->status = 'Ditolak';
        $usulan->operator_id = Auth::id();
        $usulan->save();

        ActivityLog::log(
            action: 'Tolak Usulan Barang',
            type: 'usulan',
            description: "Menolak usulan barang {$usulan->nama_barang} ({$usulan->merk})",
            status: 'success',
            metadata: [
                'usulan_id' => $usulan->id,
                'status' => $usulan->status,
            ]
        );

        return back()->with('success', 'Usulan barang berhasil ditolak.');
    }

    /**
     * Tampilkan rekap usulan barang dari semua user.
     */
    public function rekapIndex(Request $request)
    {
        // Filter berdasarkan status jika diperlukan
        $status = $request->input('status');

        $query = UsulanPersediaan::with('user.roles');

        if ($status) {
            $query->where('status', $status);
        }

        // Rekap per user
        $rekap = $query
            ->selectRaw('user_id, COUNT(*) as total_usulan, SUM(jumlah) as total_jumlah')
            ->groupBy('user_id')
            ->get();

        // Ambil detail user
        $users = User::whereIn('id', $rekap->pluck('user_id'))->get()->keyBy('id');

        // Ubah $rekap menjadi array murni agar frontend bisa membaca prop role
        $rekap = $rekap->map(function ($row) use ($users) {
            $user = $users[$row->user_id] ?? null;
            $rowArr = $row->toArray();
            $rowArr['user'] = $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'role' => session('active_role', 'Guest'),
            ] : null;

            return $rowArr;
        })->values()->all();

        $rekapData = base64_encode(json_encode($rekap));

        return inertia('usulan/rekap', [
            'rekap' => $rekapData,
            'status' => $status,
        ]);
    }

    /**
     * Detail usulan barang dari user tertentu.
     */
    public function rekapDetail($userId)
    {
        $user = User::findOrFail($userId);
        $usulan = UsulanPersediaan::where('user_id', $userId)->get();

        return inertia('usulan/rekap-detail', [
            'user' => $user,
            'usulan' => $usulan,
        ]);
    }

    public function detailUsulan($userId)
    {
        $user = User::findOrFail($userId);
        $usulan = UsulanPersediaan::where('user_id', $userId)->get();

        return inertia('usulan/usulan-detail', [
            'user' => $user,
            'usulan' => $usulan,
        ]);

        return inertia('usulan/usulan-detail', [
            'user' => $user,
            'usulan' => $usulan,
        ]);
    }

    public function draftStatus(Request $data)
    {

        if ($data->has('data')) {
            $request = json_decode(base64_decode($data->input('data')), true);
        } else {
            $request = $data->all();
        }

        if (isset($request['id_barang'])) {
            // Coba cari draft dengan status 1 atau 6 (pending penambahan stok)
            $draft = DraftStokPersediaan::where('id_barang', $request['id_barang'])
                ->whereIn('status_draft', [1, 6])
                ->first();
        } else {
            $draft = DraftStokPersediaan::where('nama_barang', $request['nama_barang'])
                ->where('merk', $request['merk'])
                ->whereIn('status_draft', [1, 6])
                ->first();
        }

        if ($draft) {
            $stok = Persediaan::where('id_barang', $draft->id_barang)->first();
            $response = [
                'status_draft' => $draft->status_draft,
                'nama_barang' => $draft->nama_barang,
                'merk' => $draft->merk,
                'kategori' => $draft->kategori,
                'satuan' => $draft->satuan,
                'jumlah_barang' => $draft->jumlah_barang,
                'id_barang' => $draft->id_barang,
                'flag_active' => $stok ? $stok->flag_active : null,
                'flag_revisi' => $stok ? $stok->flag_revisi : null,
                'before' => [
                    'nama_barang' => $stok?->nama_barang,
                    'merk' => $stok?->merk,
                    'kategori' => $stok?->kategori,
                    'satuan' => $stok?->satuan,
                    'jumlah_barang' => $stok?->stok_barang,
                ],
                'after' => [
                    'nama_barang' => $draft->nama_barang,
                    'merk' => $draft->merk,
                    'kategori' => $draft->kategori,
                    'satuan' => $draft->satuan,
                    'jumlah_barang' => $draft->jumlah_barang,
                ],
            ];

            // Jika status_draft = 6 (pending penambahan stok), tambahkan info stok saat ini dan jumlah tambahan
            if ($draft->status_draft === 6 && $stok) {
                $response['stok_tersedia'] = $stok->stok_tersedia;
                $response['jumlah_tambahan'] = $draft->jumlah_barang;
                $response['after']['jumlah_barang'] = $stok->stok_barang + $draft->jumlah_barang;
            }

            return response()->json($response);
        } else {
            return response()->json([
                'status_draft' => null,
            ]);
        }
    }

    public function hapusBarangDitolak(int $id)
    {
        DB::beginTransaction();

        try {
            $item = Persediaan::findOrFail($id);
            $activeRole = session('active_role');

            if (! in_array($activeRole, ['Admin', 'Operator'], true) || (int) $item->flag_ditolak !== 1 || (int) $item->flag_active === 1) {
                DB::rollBack();

                return redirect()->back()->withErrors([
                    'error' => 'Barang ini tidak dapat dihapus dari daftar ditolak.',
                ]);
            }

            if (! empty($item->foto_barang) && Storage::disk('public')->exists($item->foto_barang)) {
                Storage::disk('public')->delete($item->foto_barang);
            }

            DraftStokPersediaan::where('id_barang', $item->id_barang)->delete();
            $item->delete();

            DB::commit();

            ActivityLog::log(
                action: 'Hapus Barang Ditolak',
                type: 'barang',
                description: "{$activeRole} menghapus barang ditolak {$item->nama_barang} ({$item->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $id,
                    'role' => $activeRole,
                ]
            );

            return redirect()->back()->with('success', 'Barang ditolak berhasil dihapus.');
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);

            return redirect()->back()->withErrors([
                'error' => 'Gagal menghapus barang ditolak: '.$e->getMessage(),
            ]);
        }
    }

    /**
     * Operator mengajukan penambahan stok barang
     */
    public function tambahStok(Request $request)
    {
        $requestData = $request->has('data')
            ? json_decode(base64_decode($request->input('data')), true)
            : $request->all();

        $id_barang = $requestData['id_barang'] ?? null;
        $jumlah_tambahan = $requestData['jumlah_tambahan'] ?? 0;

        if (! $id_barang || $jumlah_tambahan <= 0) {
            ActivityLog::log(
                action: 'Tambah Stok Gagal Validasi',
                type: 'validation',
                description: 'Pengajuan tambah stok gagal karena data tidak valid.',
                status: 'warning',
                metadata: [
                    'id_barang' => $id_barang,
                    'jumlah_tambahan' => $jumlah_tambahan,
                ]
            );

            return redirect()->back()->withErrors(['error' => 'Data tidak valid']);
        }

        DB::beginTransaction();
        try {
            $stok = Persediaan::findOrFail($id_barang);

            // Validasi: hanya barang aktif yang bisa ditambah stoknya
            if ($stok->flag_active != 1 || $stok->flag_revisi != 0) {
                ActivityLog::log(
                    action: 'Tambah Stok Ditolak',
                    type: 'barang',
                    description: 'Pengajuan tambah stok ditolak karena status barang tidak valid.',
                    status: 'warning',
                    metadata: [
                        'id_barang' => $id_barang,
                        'flag_active' => $stok->flag_active,
                        'flag_revisi' => $stok->flag_revisi,
                    ]
                );

                return redirect()->back()->withErrors(['error' => 'Hanya barang aktif yang bisa ditambah stoknya']);
            }

            // Validasi: cek apakah ada pending penambahan stok (status_draft = 6)
            $pendingDraft = DraftStokPersediaan::where('id_barang', $id_barang)
                ->where('status_draft', 6)
                ->first();

            if ($pendingDraft) {
                ActivityLog::log(
                    action: 'Tambah Stok Ditolak',
                    type: 'barang',
                    description: 'Pengajuan tambah stok ditolak karena masih ada draft pending.',
                    status: 'warning',
                    metadata: [
                        'id_barang' => $id_barang,
                        'status_draft' => 6,
                    ]
                );

                return redirect()->back()->withErrors(['error' => 'Tidak dapat menambah stok karena masih ada pengajuan penambahan stok yang belum diverifikasi']);
            }

            // Buat draft dengan status_draft = 6 (pending penambahan stok)
            DraftStokPersediaan::create([
                'id_barang' => $id_barang,
                'nama_barang' => $stok->nama_barang,
                'merk' => $stok->merk,
                'kategori' => $stok->kategori,
                'satuan' => $stok->satuan,
                'jumlah_barang' => $jumlah_tambahan,
                'created_by' => Auth::id(),
                'approved_by' => null,
                'status_draft' => 6, // 6 = pending penambahan stok
            ]);

            DB::commit();

            ActivityLog::log(
                action: 'Pengajuan Tambah Stok',
                type: 'barang',
                description: "Mengajukan tambah stok barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $id_barang,
                    'jumlah_tambahan' => $jumlah_tambahan,
                    'status_draft' => 6,
                ]
            );

            return redirect()->back()->with('success', 'Pengajuan penambahan stok berhasil dibuat');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Pengajuan Tambah Stok Gagal',
                type: 'error',
                description: 'Gagal membuat pengajuan tambah stok.',
                status: 'error',
                metadata: [
                    'id_barang' => $id_barang,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->back()->withErrors(['error' => 'Gagal membuat pengajuan: '.$e->getMessage()]);
        }
    }

    /**
     * Verifikator menyetujui penambahan stok (dengan kemungkinan edit jumlah)
     */
    public function approveTambahStok(Request $request)
    {
        $requestData = $request->has('data')
            ? json_decode(base64_decode($request->input('data')), true)
            : $request->all();

        $id_barang = $requestData['id_barang'] ?? null;
        $jumlah_tambahan = $requestData['jumlah_tambahan'] ?? 0;

        if (! $id_barang || $jumlah_tambahan <= 0) {
            ActivityLog::log(
                action: 'Setujui Tambah Stok Gagal Validasi',
                type: 'validation',
                description: 'Persetujuan tambah stok gagal karena data tidak valid.',
                status: 'warning',
                metadata: [
                    'id_barang' => $id_barang,
                    'jumlah_tambahan' => $jumlah_tambahan,
                ]
            );

            return redirect()->back()->withErrors(['error' => 'Data tidak valid']);
        }

        DB::beginTransaction();
        try {
            $draft = DraftStokPersediaan::where('id_barang', $id_barang)
                ->where('status_draft', 6)
                ->firstOrFail();

            $stok = Persediaan::findOrFail($id_barang);

            // Update stok barang dengan jumlah tambahan (yang sudah diedit verifikator)
            $stok->stok_barang += $jumlah_tambahan;
            $stok->stok_tersedia += $jumlah_tambahan;
            $stok->updated_by = Auth::id();
            $stok->updated_at = now();
            $stok->save();

            // Update draft status menjadi 7 (approved penambahan stok) dan simpan approved_by
            $draft->jumlah_barang = $jumlah_tambahan; // Simpan jumlah final yang disetujui
            $draft->approved_by = Auth::id();
            $draft->status_draft = 7; // 7 = approved penambahan stok
            $draft->save();

            DB::commit();

            ActivityLog::log(
                action: 'Setujui Tambah Stok',
                type: 'barang',
                description: "Menyetujui tambah stok barang {$stok->nama_barang} ({$stok->merk})",
                status: 'success',
                metadata: [
                    'id_barang' => $id_barang,
                    'jumlah_tambahan' => $jumlah_tambahan,
                    'status_draft' => 7,
                ]
            );

            return redirect()->back()->with('success', 'Penambahan stok berhasil disetujui');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Setujui Tambah Stok Gagal',
                type: 'error',
                description: 'Gagal menyetujui penambahan stok.',
                status: 'error',
                metadata: [
                    'id_barang' => $id_barang,
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->back()->withErrors(['error' => 'Gagal menyetujui penambahan stok: '.$e->getMessage()]);
        }
    }

    public function uploadFoto(Request $request)
    {
        $activeRole = session('active_role');

        if (! in_array($activeRole, ['Admin', 'Operator'], true)) {
            ActivityLog::log(
                action: 'Pembaruan Foto Barang Ditolak',
                type: 'barang',
                description: 'Akses upload foto barang ditolak karena role tidak valid.',
                status: 'warning',
                metadata: [
                    'active_role' => $activeRole,
                    'id_barang' => $request->input('id_barang'),
                ]
            );

            return response()->json([
                'success' => false,
                'message' => 'Anda tidak memiliki akses ke halaman ini.',
            ], 403);
        }

        $validator = validator($request->all(), [
            'id_barang' => 'required|integer|exists:stok_persediaan,id_barang',
            'foto' => 'required|image|mimes:jpg,jpeg,png,gif|max:8192',
        ], [
            'foto.max' => 'Ukuran file tidak boleh lebih dari 8MB.',
        ]);

        if ($validator->fails()) {
            ActivityLog::log(
                action: 'Pembaruan Foto Barang Gagal Validasi',
                type: 'validation',
                description: 'Upload foto barang gagal karena data tidak valid.',
                status: 'warning',
                metadata: [
                    'id_barang' => $request->input('id_barang'),
                    'errors' => $validator->errors()->toArray(),
                ]
            );

            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $stok = Persediaan::findOrFail((int) $request->input('id_barang'));

            if ($stok->foto_barang && Storage::disk('public')->exists($stok->foto_barang)) {
                Storage::disk('public')->delete($stok->foto_barang);
            }

            $path = $request->file('foto')->store('foto-barang', 'public');

            $stok->foto_barang = $path;
            $stok->updated_by = Auth::id();
            $stok->save();

            if ($activeRole === 'Operator') {
                ActivityLog::log(
                    action: 'Pembaruan Foto Barang',
                    type: 'barang',
                    description: "Operator memperbarui foto barang {$stok->nama_barang} ({$stok->merk})",
                    status: 'success',
                    metadata: [
                        'id_barang' => $stok->id_barang,
                        'nama_barang' => $stok->nama_barang,
                        'merk' => $stok->merk,
                        'foto_path' => $path,
                    ]
                );
            }

            return response()->json([
                'success' => true,
                'message' => 'Foto barang berhasil disimpan.',
                'path' => $path,
            ]);
        } catch (\Throwable $e) {
            ActivityLog::log(
                action: 'Pembaruan Foto Barang Gagal',
                type: 'error',
                description: 'Terjadi kesalahan saat mengunggah foto barang.',
                status: 'error',
                metadata: [
                    'id_barang' => $request->input('id_barang'),
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );

            report($e);

            return response()->json([
                'success' => false,
                'message' => 'Gagal mengunggah foto: '.$e->getMessage(),
            ], 500);
        }
    }

    public function manageLowStockThresholds(Request $request): \Inertia\Response
    {
        $search = $request->input('search', '');
        $perPage = 15;

        $items = Persediaan::query()
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('nama_barang', 'like', "%{$search}%")
                        ->orWhere('merk', 'like', "%{$search}%")
                        ->orWhere('kategori', 'like', "%{$search}%")
                        ->orWhere('kode_barang', 'like', "%{$search}%");
                });
            })
            ->where('flag_active', true)
            ->orderBy('nama_barang', 'asc')
            ->paginate($perPage);

        return Inertia::render('admin/settings/low-stock-thresholds', [
            'items' => $items,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function updateLowStockThreshold(Request $request, int $id): \Illuminate\Http\RedirectResponse
    {
        $request->validate([
            'low_stock_threshold' => 'required|integer|min:0',
        ]);

        $persediaan = Persediaan::findOrFail($id);
        $oldThreshold = $persediaan->low_stock_threshold;
        $persediaan->low_stock_threshold = $request->input('low_stock_threshold');
        $persediaan->save();

        ActivityLog::log(
            action: 'Update Threshold Stok',
            type: 'barang',
            description: "Memperbarui threshold stok {$persediaan->nama_barang} ({$persediaan->merk})",
            status: 'success',
            metadata: [
                'id_barang' => $persediaan->id_barang,
                'old_threshold' => $oldThreshold,
                'new_threshold' => $persediaan->low_stock_threshold,
            ]
        );

        return redirect()->back()->with('success', 'Threshold berhasil diperbarui');
    }

    public function exportLowStockTemplate(Request $request): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $search = $request->input('search', '');

        $items = Persediaan::query()
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('nama_barang', 'like', "%{$search}%")
                        ->orWhere('merk', 'like', "%{$search}%")
                        ->orWhere('kategori', 'like', "%{$search}%")
                        ->orWhere('kode_barang', 'like', "%{$search}%");
                });
            })
            ->where('flag_active', true)
            ->orderBy('nama_barang', 'asc')
            ->get(['id_barang', 'kode_barang', 'nama_barang', 'merk', 'kategori', 'satuan', 'stok_tersedia', 'low_stock_threshold']);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Threshold Stok Rendah');

        // Set headers
        $headers = ['ID Barang', 'Kode Barang', 'Nama Barang', 'Merk', 'Kategori', 'Satuan', 'Stok Tersedia', 'Threshold'];
        $sheet->fromArray($headers, null, 'A1');

        // Style header
        $sheet->getStyle('A1:H1')->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '2563EB'], // Blue-600
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                ],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        // Add data
        $row = 2;
        foreach ($items as $item) {
            $sheet->fromArray([
                $item->id_barang,
                $item->kode_barang,
                $item->nama_barang,
                $item->merk,
                $item->kategori,
                $item->satuan,
                $item->stok_tersedia,
                $item->low_stock_threshold ?? 10,
            ], null, "A{$row}");
            $row++;
        }

        // Style data rows
        if ($row > 2) {
            $sheet->getStyle('A2:H'.($row - 1))->applyFromArray([
                'borders' => [
                    'allBorders' => [
                        'borderStyle' => Border::BORDER_THIN,
                        'color' => ['rgb' => 'D1D5DB'],
                    ],
                ],
            ]);
        }

        // Auto-size columns
        foreach (range('A', 'H') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        // Add note below the table
        if ($row > 2) {
            $noteRow = $row + 1;
            $sheet->setCellValue("A{$noteRow}", 'Catatan:');
            $sheet->setCellValue('A'.($noteRow + 1), '- Jangan mengubah kolom ID Barang, Kode Barang, Nama Barang, Merk, Kategori, dan Satuan');
            $sheet->setCellValue('A'.($noteRow + 2), '- Hanya ubah nilai pada kolom Threshold (kolom H)');
            $sheet->setCellValue('A'.($noteRow + 3), '- Threshold harus berupa angka');
            $sheet->setCellValue('A'.($noteRow + 4), '- Simpan file dan upload kembali untuk mengimpor threshold');

            $sheet->getStyle("A{$noteRow}")->getFont()->setBold(true);
            $sheet->getStyle('A'.($noteRow + 1).':A'.($noteRow + 4))->getFont()->setSize(9);
            $sheet->getStyle('A'.($noteRow + 1).':A'.($noteRow + 4))->getFont()->getColor()->setRGB('6B7280');
        }

        // Generate filename
        $fileName = 'template_threshold_stok_'.date('Y-m-d_His').'.xlsx';

        // Create writer and save to temp file
        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'threshold_').'.xlsx';
        $writer->save($tempFile);

        // Return binary file response
        return response()->file($tempFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="'.$fileName.'"',
        ])->deleteFileAfterSend(true);
    }

    public function importLowStockThresholds(Request $request): \Illuminate\Http\RedirectResponse
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls|max:10240',
        ]);

        try {
            $file = $request->file('file');
            $spreadsheet = IOFactory::load($file->getPathname());
            $sheet = $spreadsheet->getActiveSheet();
            $rows = $sheet->toArray();

            // Remove header
            array_shift($rows);

            $updated = 0;
            $failed = 0;
            $errors = [];

            DB::beginTransaction();

            foreach ($rows as $index => $row) {
                // Skip empty rows
                if (empty($row[0])) {
                    continue;
                }

                $idBarang = $row[0];
                $threshold = $row[7] ?? null;

                // Validate threshold
                if ($threshold === null || ! is_numeric($threshold) || $threshold < 0) {
                    $failed++;
                    $errors[] = 'Baris '.($index + 2).": ID {$idBarang} - threshold tidak valid";

                    continue;
                }

                // Find and update
                $persediaan = Persediaan::find($idBarang);
                if (! $persediaan) {
                    $failed++;
                    $errors[] = 'Baris '.($index + 2).": ID {$idBarang} tidak ditemukan";

                    continue;
                }

                $persediaan->low_stock_threshold = (int) $threshold;
                $persediaan->save();
                $updated++;
            }

            DB::commit();

            ActivityLog::log(
                action: 'Import Threshold Stok',
                type: 'barang',
                description: "Mengimpor threshold stok: {$updated} berhasil, {$failed} gagal",
                status: $failed > 0 ? 'warning' : 'success',
                metadata: [
                    'updated' => $updated,
                    'failed' => $failed,
                    'errors' => $errors,
                ]
            );

            $message = "Berhasil mengimpor {$updated} threshold";
            if ($failed > 0) {
                $message .= " ({$failed} gagal)";
            }

            return redirect()->back()->with('success', $message);
        } catch (\Exception $e) {
            DB::rollBack();

            ActivityLog::log(
                action: 'Import Threshold Stok Gagal',
                type: 'error',
                description: 'Gagal mengimpor threshold stok.',
                status: 'error',
                metadata: [
                    'exception' => $e::class,
                    'message' => $e->getMessage(),
                ]
            );
            report($e);

            return redirect()->back()->withErrors(['error' => 'Gagal mengimpor file: '.$e->getMessage()]);
        }
    }

    public function monthlyStockReport(Request $request): \Inertia\Response
    {
        $request->validate([
            'bulan' => 'nullable|date_format:Y-m',
            'search' => 'nullable|string|max:255',
            'per_page' => 'nullable|integer|in:10,20,50,100',
            'sort_by' => 'nullable|in:nama_barang,merk,kategori,stok_awal_bulan,jumlah_masuk,jumlah_keluar,stok_akhir',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
        ]);

        $search = trim((string) $request->input('search', ''));
        $perPage = (int) $request->input('per_page', 10);
        $sortBy = (string) $request->input('sort_by', 'nama_barang');
        $sortDir = (string) $request->input('sort_dir', 'asc');
        $page = (int) $request->input('page', 1);
        [$selectedMonth, $startOfMonth, $endOfMonth] = $this->resolveMonthlyRange($request->input('bulan'));
        $report = $this->buildMonthlyStockReport($startOfMonth, $endOfMonth, $search, $perPage, $sortBy, $sortDir, $page);
        $rowsArray = $report['rows']->toArray();

        return Inertia::render('admin/reports/monthly-stock', [
            'rows' => $report['rows']->items(),
            'pagination' => [
                'current_page' => $report['rows']->currentPage(),
                'last_page' => $report['rows']->lastPage(),
                'per_page' => $report['rows']->perPage(),
                'total' => $report['rows']->total(),
                'links' => $rowsArray['links'] ?? [],
            ],
            'summary' => $report['summary'],
            'selectedMonth' => $selectedMonth,
            'monthOptions' => $this->monthlyOptions(),
            'filters' => [
                'search' => $search,
                'per_page' => $perPage,
                'sort_by' => $sortBy,
                'sort_dir' => $sortDir,
            ],
        ]);
    }

    public function exportMonthlyStock(Request $request): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $request->validate([
            'bulan' => 'nullable|date_format:Y-m',
            'search' => 'nullable|string|max:255',
            'sort_by' => 'nullable|in:nama_barang,merk,kategori,stok_awal_bulan,jumlah_masuk,jumlah_keluar,stok_akhir',
            'sort_dir' => 'nullable|in:asc,desc',
        ]);

        $search = trim((string) $request->input('search', ''));
        $sortBy = (string) $request->input('sort_by', 'nama_barang');
        $sortDir = (string) $request->input('sort_dir', 'asc');
        [$selectedMonth, $startOfMonth, $endOfMonth] = $this->resolveMonthlyRange($request->input('bulan'));
        $report = $this->buildMonthlyStockReport($startOfMonth, $endOfMonth, $search, 100000, $sortBy, $sortDir, 1);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Laporan Stok Bulanan');

        $sheet->setCellValue('A1', 'Laporan Stok Bulanan');
        $sheet->setCellValue('A2', 'Periode: '.$startOfMonth->translatedFormat('F Y'));

        $headers = ['Nama Barang', 'Merk Barang', 'Kategori', 'Stok Awal Bulan', 'Jumlah Masuk', 'Jumlah Keluar', 'Stok Akhir'];
        $sheet->fromArray($headers, null, 'A4');
        $sheet->getStyle('A4:G4')->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '2563EB'],
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                ],
            ],
        ]);

        $row = 5;
        foreach ($report['rows'] as $item) {
            $sheet->fromArray([
                $item['nama_barang'],
                $item['merk'],
                $item['kategori'],
                $item['stok_awal_bulan'],
                $item['jumlah_masuk'],
                $item['jumlah_keluar'],
                $item['stok_akhir'],
            ], null, "A{$row}");
            $row++;
        }

        if ($row > 5) {
            $sheet->getStyle('A5:G'.($row - 1))->applyFromArray([
                'borders' => [
                    'allBorders' => [
                        'borderStyle' => Border::BORDER_THIN,
                        'color' => ['rgb' => 'D1D5DB'],
                    ],
                ],
            ]);
        }

        $summaryRow = $row + 1;
        $sheet->setCellValue("A{$summaryRow}", 'Ringkasan:');
        $sheet->setCellValue('A'.($summaryRow + 1), 'Total Barang: '.$report['summary']['total_barang']);
        $sheet->setCellValue('A'.($summaryRow + 2), 'Total Stok Awal: '.$report['summary']['total_stok_awal']);
        $sheet->setCellValue('A'.($summaryRow + 3), 'Total Masuk: '.$report['summary']['total_masuk']);
        $sheet->setCellValue('A'.($summaryRow + 4), 'Total Keluar: '.$report['summary']['total_keluar']);
        $sheet->setCellValue('A'.($summaryRow + 5), 'Total Stok Akhir: '.$report['summary']['total_stok_akhir']);
        $sheet->getStyle("A{$summaryRow}")->getFont()->setBold(true);

        foreach (range('A', 'G') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'monthly_stock_').'.xlsx';
        $writer->save($tempFile);

        return response()->file($tempFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="laporan_stok_bulanan_'.$selectedMonth.'.xlsx"',
        ])->deleteFileAfterSend(true);
    }

    /**
     * @return array{0: string, 1: Carbon, 2: Carbon}
     */
    private function resolveMonthlyRange(?string $selectedMonth): array
    {
        $currentMonth = now()->startOfMonth();
        $month = $selectedMonth
            ? Carbon::createFromFormat('Y-m', $selectedMonth)->startOfMonth()
            : $currentMonth;

        if ((int) $month->format('Y') !== (int) now()->format('Y') || $month->greaterThan($currentMonth)) {
            $month = $currentMonth;
        }

        return [
            $month->format('Y-m'),
            $month->copy()->startOfMonth(),
            $month->copy()->endOfMonth(),
        ];
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    private function monthlyOptions(): array
    {
        $currentMonth = now()->startOfMonth();
        $startOfYear = now()->startOfYear();

        return collect(range(0, $currentMonth->month - 1))
            ->map(function (int $offset) use ($startOfYear) {
                $month = $startOfYear->copy()->addMonths($offset);

                return [
                    'value' => $month->format('Y-m'),
                    'label' => $month->translatedFormat('F Y'),
                ];
            })
            ->reverse()
            ->values()
            ->all();
    }

    /**
     * @return array{rows: LengthAwarePaginator, summary: array<string, int>}
     */
    private function buildMonthlyStockReport(
        Carbon $startOfMonth,
        Carbon $endOfMonth,
        string $search = '',
        int $perPage = 10,
        string $sortBy = 'nama_barang',
        string $sortDir = 'asc',
        int $page = 1
    ): array {
        $approvedOutgoingInMonth = DB::table('permintaan_items as pi')
            ->join('form_permintaan as fp', 'fp.id', '=', 'pi.form_permintaan_id')
            ->where('fp.status', 'Approved')
            ->whereBetween('fp.updated_at', [$startOfMonth, $endOfMonth])
            ->groupBy('pi.id_barang')
            ->selectRaw('pi.id_barang, SUM(COALESCE(pi.jumlah_disetujui, pi.jumlah_booking)) as total_keluar')
            ->pluck('total_keluar', 'pi.id_barang');

        $approvedOutgoingAfterMonth = DB::table('permintaan_items as pi')
            ->join('form_permintaan as fp', 'fp.id', '=', 'pi.form_permintaan_id')
            ->where('fp.status', 'Approved')
            ->where('fp.updated_at', '>', $endOfMonth)
            ->groupBy('pi.id_barang')
            ->selectRaw('pi.id_barang, SUM(COALESCE(pi.jumlah_disetujui, pi.jumlah_booking)) as total_keluar')
            ->pluck('total_keluar', 'pi.id_barang');

        $approvedIncomingInMonth = DraftStokPersediaan::query()
            ->whereIn('status_draft', [2, 7])
            ->whereNotNull('id_barang')
            ->whereBetween('updated_at', [$startOfMonth, $endOfMonth])
            ->groupBy('id_barang')
            ->selectRaw('id_barang, SUM(jumlah_barang) as total_masuk')
            ->pluck('total_masuk', 'id_barang');

        $verifiedTransferIncomingInMonth = DB::table('transfer_stok_items as tsi')
            ->join('transfer_stok as ts', 'ts.id', '=', 'tsi.transfer_stok_id')
            ->where('ts.status', 'verified')
            ->whereNotNull('ts.verified_at')
            ->whereNotNull('tsi.persediaan_id')
            ->whereBetween('ts.verified_at', [$startOfMonth, $endOfMonth])
            ->groupBy('tsi.persediaan_id')
            ->selectRaw('tsi.persediaan_id as id_barang, SUM(tsi.qty) as total_masuk')
            ->pluck('total_masuk', 'id_barang');

        $approvedIncomingInMonth = $approvedIncomingInMonth
            ->keys()
            ->merge($verifiedTransferIncomingInMonth->keys())
            ->unique()
            ->mapWithKeys(fn ($idBarang) => [
                (int) $idBarang => (int) ($approvedIncomingInMonth[$idBarang] ?? 0) + (int) ($verifiedTransferIncomingInMonth[$idBarang] ?? 0),
            ]);

        $approvedIncomingAfterMonth = DraftStokPersediaan::query()
            ->whereIn('status_draft', [2, 7])
            ->whereNotNull('id_barang')
            ->where('updated_at', '>', $endOfMonth)
            ->groupBy('id_barang')
            ->selectRaw('id_barang, SUM(jumlah_barang) as total_masuk')
            ->pluck('total_masuk', 'id_barang');

        $verifiedTransferIncomingAfterMonth = DB::table('transfer_stok_items as tsi')
            ->join('transfer_stok as ts', 'ts.id', '=', 'tsi.transfer_stok_id')
            ->where('ts.status', 'verified')
            ->whereNotNull('ts.verified_at')
            ->whereNotNull('tsi.persediaan_id')
            ->where('ts.verified_at', '>', $endOfMonth)
            ->groupBy('tsi.persediaan_id')
            ->selectRaw('tsi.persediaan_id as id_barang, SUM(tsi.qty) as total_masuk')
            ->pluck('total_masuk', 'id_barang');

        $approvedIncomingAfterMonth = $approvedIncomingAfterMonth
            ->keys()
            ->merge($verifiedTransferIncomingAfterMonth->keys())
            ->unique()
            ->mapWithKeys(fn ($idBarang) => [
                (int) $idBarang => (int) ($approvedIncomingAfterMonth[$idBarang] ?? 0) + (int) ($verifiedTransferIncomingAfterMonth[$idBarang] ?? 0),
            ]);

        $itemIdsWithOutgoing = collect($approvedOutgoingInMonth)
            ->filter(fn ($value) => (int) $value > 0)
            ->keys()
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        $itemIdsWithIncoming = collect($approvedIncomingInMonth)
            ->filter(fn ($value) => (int) $value > 0)
            ->keys()
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        $baseQuery = Persediaan::query()
            ->where('flag_active', true)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('nama_barang', 'like', "%{$search}%")
                        ->orWhere('merk', 'like', "%{$search}%")
                        ->orWhere('kategori', 'like', "%{$search}%");
                });
            });

        $summaryItems = (clone $baseQuery)
            ->orderBy('nama_barang')
            ->get(['id_barang', 'nama_barang', 'merk', 'kategori', 'stok_tersedia']);

        $summary = [
            'total_barang' => 0,
            'total_stok_awal' => 0,
            'total_masuk' => 0,
            'total_keluar' => 0,
            'total_stok_akhir' => 0,
            'jumlah_jenis_barang_masuk' => $itemIdsWithIncoming->count(),
            'jumlah_jenis_barang_keluar' => $itemIdsWithOutgoing->count(),
        ];

        $toRow = function ($item) use ($approvedOutgoingInMonth, $approvedOutgoingAfterMonth, $approvedIncomingInMonth, $approvedIncomingAfterMonth): array {
            $idBarang = (int) $item->id_barang;
            $keluarBulanIni = (int) ($approvedOutgoingInMonth[$idBarang] ?? 0);
            $keluarSetelahBulan = (int) ($approvedOutgoingAfterMonth[$idBarang] ?? 0);
            $masukBulanIni = (int) ($approvedIncomingInMonth[$idBarang] ?? 0);
            $masukSetelahBulan = (int) ($approvedIncomingAfterMonth[$idBarang] ?? 0);

            $stokAkhir = max(0, (int) $item->stok_tersedia + $keluarSetelahBulan - $masukSetelahBulan);
            $stokAwal = max(0, $stokAkhir + $keluarBulanIni - $masukBulanIni);

            return [
                'id_barang' => $idBarang,
                'nama_barang' => $item->nama_barang,
                'merk' => $item->merk,
                'kategori' => $item->kategori,
                'stok_awal_bulan' => $stokAwal,
                'jumlah_masuk' => $masukBulanIni,
                'jumlah_keluar' => $keluarBulanIni,
                'stok_akhir' => $stokAkhir,
            ];
        };

        $reportRows = $summaryItems->map($toRow)->values();

        $allowedSortColumns = ['nama_barang', 'merk', 'kategori', 'stok_awal_bulan', 'jumlah_masuk', 'jumlah_keluar', 'stok_akhir'];
        if (! in_array($sortBy, $allowedSortColumns, true)) {
            $sortBy = 'nama_barang';
        }
        if (! in_array($sortDir, ['asc', 'desc'], true)) {
            $sortDir = 'asc';
        }

        $sortedRows = $reportRows
            ->sortBy($sortBy, SORT_REGULAR, $sortDir === 'desc')
            ->values();

        $totalRows = $sortedRows->count();
        $currentPage = max(1, $page);
        $offset = ($currentPage - 1) * $perPage;
        $pagedRows = $sortedRows->slice($offset, $perPage)->values();
        $paginatedRows = new LengthAwarePaginator(
            $pagedRows,
            $totalRows,
            $perPage,
            $currentPage,
            [
                'path' => request()->url(),
                'query' => request()->query(),
            ]
        );

        foreach ($summaryItems as $item) {
            $row = $toRow($item);

            $summary['total_barang']++;
            $summary['total_stok_awal'] += (int) $row['stok_awal_bulan'];
            $summary['total_masuk'] += (int) $row['jumlah_masuk'];
            $summary['total_keluar'] += (int) $row['jumlah_keluar'];
            $summary['total_stok_akhir'] += (int) $row['stok_akhir'];
        }

        return [
            'rows' => $paginatedRows,
            'summary' => $summary,
        ];
    }

    public function lowStockReport(Request $request): \Inertia\Response
    {
        $search = $request->input('search', '');
        $perPage = 15;

        // Get items with low stock based on their thresholds
        $items = Persediaan::query()
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('nama_barang', 'like', "%{$search}%")
                        ->orWhere('merk', 'like', "%{$search}%")
                        ->orWhere('kategori', 'like', "%{$search}%")
                        ->orWhere('kode_barang', 'like', "%{$search}%");
                });
            })
            ->where('flag_active', true)
            ->where(function ($query) {
                // Habis: stok = 0
                // Kritis: 0 < stok <= threshold
                // Rendah: threshold < stok < 2*threshold
                $query->where('stok_tersedia', 0)
                    ->orWhereRaw('stok_tersedia > 0 AND stok_tersedia <= COALESCE(low_stock_threshold, 10)')
                    ->orWhereRaw('stok_tersedia > COALESCE(low_stock_threshold, 10) AND stok_tersedia < (COALESCE(low_stock_threshold, 10) * 2)');
            })
            ->orderBy('stok_tersedia', 'asc')
            ->orderBy('nama_barang', 'asc')
            ->paginate($perPage);

        // Calculate statistics
        $allLowStockItems = Persediaan::query()
            ->where('flag_active', true)
            ->where(function ($query) {
                $query->where('stok_tersedia', 0)
                    ->orWhereRaw('stok_tersedia > 0 AND stok_tersedia <= COALESCE(low_stock_threshold, 10)')
                    ->orWhereRaw('stok_tersedia > COALESCE(low_stock_threshold, 10) AND stok_tersedia < (COALESCE(low_stock_threshold, 10) * 2)');
            })
            ->get(['stok_tersedia', 'low_stock_threshold']);

        $statistics = [
            'habis' => $allLowStockItems->where('stok_tersedia', 0)->count(),
            'kritis' => $allLowStockItems->filter(function ($item) {
                $threshold = $item->low_stock_threshold ?? 10;

                return $item->stok_tersedia > 0 && $item->stok_tersedia <= $threshold;
            })->count(),
            'rendah' => $allLowStockItems->filter(function ($item) {
                $threshold = $item->low_stock_threshold ?? 10;

                return $item->stok_tersedia > $threshold && $item->stok_tersedia < ($threshold * 2);
            })->count(),
        ];

        return Inertia::render('admin/reports/low-stock', [
            'items' => $items,
            'statistics' => $statistics,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function exportLowStock(Request $request): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $search = $request->input('search', '');

        // Get all low stock items
        $items = Persediaan::query()
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('nama_barang', 'like', "%{$search}%")
                        ->orWhere('merk', 'like', "%{$search}%")
                        ->orWhere('kategori', 'like', "%{$search}%")
                        ->orWhere('kode_barang', 'like', "%{$search}%");
                });
            })
            ->where('flag_active', true)
            ->where(function ($query) {
                $query->where('stok_tersedia', 0)
                    ->orWhereRaw('stok_tersedia > 0 AND stok_tersedia <= COALESCE(low_stock_threshold, 10)')
                    ->orWhereRaw('stok_tersedia > COALESCE(low_stock_threshold, 10) AND stok_tersedia < (COALESCE(low_stock_threshold, 10) * 2)');
            })
            ->orderBy('stok_tersedia', 'asc')
            ->orderBy('nama_barang', 'asc')
            ->get(['id_barang', 'kode_barang', 'nama_barang', 'merk', 'kategori', 'satuan', 'stok_tersedia', 'stok_barang', 'low_stock_threshold']);

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Laporan Stok Rendah');

        // Set headers
        $headers = ['ID', 'Kode Barang', 'Nama Barang', 'Merk', 'Kategori', 'Satuan', 'Stok Tersedia', 'Stok Total', 'Threshold', 'Status'];
        $sheet->fromArray($headers, null, 'A1');

        // Style header
        $sheet->getStyle('A1:J1')->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'EA580C'], // Orange-600
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                ],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        // Add data
        $row = 2;
        foreach ($items as $item) {
            $threshold = $item->low_stock_threshold ?? 10;
            $stok = $item->stok_tersedia;

            // Determine status
            if ($stok === 0) {
                $status = 'Habis';
            } elseif ($stok > 0 && $stok <= $threshold) {
                $status = 'Kritis';
            } elseif ($stok > $threshold && $stok < ($threshold * 2)) {
                $status = 'Rendah';
            } else {
                $status = 'Aman';
            }

            $sheet->fromArray([
                $item->id_barang,
                $item->kode_barang,
                $item->nama_barang,
                $item->merk,
                $item->kategori,
                $item->satuan,
                $item->stok_tersedia,
                $item->stok_barang,
                $threshold,
                $status,
            ], null, "A{$row}");

            // Color code by status
            $fillColor = match ($status) {
                'Habis' => 'FEE2E2', // red-100
                'Kritis' => 'FFEDD5', // orange-100
                'Rendah' => 'FEF3C7', // yellow-100
                default => 'F3F4F6', // gray-100
            };

            $sheet->getStyle("A{$row}:J{$row}")->applyFromArray([
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => $fillColor],
                ],
                'borders' => [
                    'allBorders' => [
                        'borderStyle' => Border::BORDER_THIN,
                        'color' => ['rgb' => 'D1D5DB'],
                    ],
                ],
            ]);

            $row++;
        }

        // Auto-size columns
        foreach (range('A', 'J') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        // Add summary
        if ($row > 2) {
            $summaryRow = $row + 1;
            $sheet->setCellValue("A{$summaryRow}", 'Ringkasan:');
            $sheet->getStyle("A{$summaryRow}")->getFont()->setBold(true);

            $habisCount = $items->where('stok_tersedia', 0)->count();
            $kritisCount = $items->filter(function ($item) {
                $threshold = $item->low_stock_threshold ?? 10;

                return $item->stok_tersedia > 0 && $item->stok_tersedia <= $threshold;
            })->count();
            $rendahCount = $items->filter(function ($item) {
                $threshold = $item->low_stock_threshold ?? 10;

                return $item->stok_tersedia > $threshold && $item->stok_tersedia < ($threshold * 2);
            })->count();

            $sheet->setCellValue('A'.($summaryRow + 1), "Total Barang Habis: {$habisCount}");
            $sheet->setCellValue('A'.($summaryRow + 2), "Total Barang Kritis: {$kritisCount}");
            $sheet->setCellValue('A'.($summaryRow + 3), "Total Barang Rendah: {$rendahCount}");
            $sheet->setCellValue('A'.($summaryRow + 4), 'Total Barang: '.($habisCount + $kritisCount + $rendahCount));

            $sheet->getStyle('A'.($summaryRow + 1).':A'.($summaryRow + 4))->getFont()->setSize(10);
        }

        // Generate filename
        $fileName = 'laporan_stok_rendah_'.date('Y-m-d_His').'.xlsx';

        // Create writer and save to temp file
        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'lowstock_').'.xlsx';
        $writer->save($tempFile);

        // Return binary file response
        return response()->file($tempFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="'.$fileName.'"',
        ])->deleteFileAfterSend(true);
    }
}
