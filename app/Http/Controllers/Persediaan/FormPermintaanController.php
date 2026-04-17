<?php

namespace App\Http\Controllers\Persediaan;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\FormPermintaan;
use App\Models\PermintaanItem;
use App\Models\Persediaan;
use App\Models\User;
use App\Notifications\FormPermintaanDikirim;
use App\Notifications\FormPermintaanDiproses;
use Carbon\Carbon;
use DateTime;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class FormPermintaanController extends Controller
{
    // 🚫 Fungsi untuk menolak permintaan barang dari user
    public function tolakPermintaan(Request $request, $id)
    {
        $permintaan = FormPermintaan::findOrFail($id);
        $user = Auth::user();
        $activeRole = session('active_role');
        // Hanya operator yang boleh menolak
        if (! $user || $activeRole !== 'Operator') {
            abort(403, 'Hanya operator yang boleh menolak permintaan ini.');
        }

        $alasan = $request->input('alasan');
        if (! $alasan) {
            ActivityLog::log(
                'Reject Permintaan Failed',
                'permintaan',
                "Gagal menolak permintaan #{$id}: alasan penolakan tidak diisi",
                'warning',
                ['id_permintaan' => $id]
            );

            return back()->withErrors(['error' => 'Alasan penolakan wajib diisi.']);
        }

        DB::beginTransaction();

        try {
            // Restore stok_booking dan recalculate stok_tersedia untuk setiap item
            $items = PermintaanItem::where('form_permintaan_id', $permintaan->id)->get();
            foreach ($items as $item) {
                $persediaan = Persediaan::where('id_barang', $item->id_barang)->lockForUpdate()->first();
                if ($persediaan) {
                    // Kembalikan stok_booking
                    $persediaan->stok_booking -= $item->jumlah_booking;
                    $persediaan->stok_booking = max(0, $persediaan->stok_booking);

                    // Recalculate stok_tersedia
                    $persediaan->stok_tersedia = $persediaan->stok_barang - $persediaan->stok_booking;
                    $persediaan->save();
                }
            }

            $permintaan->status = 'Ditolak';
            $permintaan->alasan_tolak = $alasan;
            $permintaan->save();

            // Recalculate snapshot untuk form Submit yang masih pending
            $affectedBarangIds = $items->pluck('id_barang')->unique()->toArray();
            $this->recalculateSnapshotsForPendingForms($affectedBarangIds);

            // Recalculate snapshot untuk form Approved berdasarkan urutan approval
            $this->recalculateSnapshotsForApprovedForms($affectedBarangIds);

            // Log activity
            ActivityLog::log(
                'Reject Permintaan',
                'permintaan',
                "Menolak permintaan #{$permintaan->id} dengan alasan: {$alasan}",
                'warning',
                ['id_permintaan' => $id, 'alasan' => $alasan]
            );

            DB::commit();

            // Notify the user who submitted the form
            if ($permintaan->user) {
                $permintaan->user->notify(new FormPermintaanDiproses($permintaan, 'rejected'));
            }

            return redirect()->route('permintaan.index')->with('success', 'Permintaan berhasil ditolak.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                'Reject Permintaan Failed',
                'permintaan',
                "Gagal menolak permintaan #{$id}: {$e->getMessage()}",
                'error',
                ['id_permintaan' => $id, 'error' => $e->getMessage()]
            );

            return back()->withErrors(['error' => 'Gagal menolak permintaan: '.$e->getMessage()]);
        }
    }

    // 🧾 Tampilkan daftar permintaan (riwayat)
    public function index()
    {
        $query = FormPermintaan::with('items.barang', 'user:id,name', 'user.roles')
            ->orderBy('id', 'desc');

        if (session('active_role') === 'User' && Auth::check()) {
            $query->where(function ($builder) {
                $builder
                    ->where('user_id', '!=', Auth::id())
                    ->orWhere(function ($ownedQuery) {
                        $ownedQuery
                            ->where('user_id', Auth::id())
                            ->where('is_hidden_by_user', false);
                    });
            });
        }

        $permintaan = $query->get();

        foreach ($permintaan as $item) {
            $item->nomor_surat = (int) $item->nomor_surat.'/'.$item->bulan_nomor_surat.'/'.$item->tahun_nomor_surat;
        }
        $permintaanData = base64_encode(json_encode($permintaan));

        // echo json_encode($permintaan);exit();
        return Inertia::render('persediaan/daftar-permintaan', [
            'request' => $permintaanData,
        ]);
    }

    // 📄 Tampilkan form permintaan
    public function create()
    {
        $barangAktif = Persediaan::where('flag_active', 1)
            ->where('stok_tersedia', '>', 0)
            ->get()
            ->map(function ($stok) {
                return [
                    'id_barang' => $stok->id_barang,
                    'merk' => $stok->merk,
                    'nama_barang' => $stok->nama_barang,
                    'stok_tersedia' => $stok->stok_tersedia,
                ];
            });

        $barangAktifData = base64_encode(json_encode($barangAktif));

        return Inertia::render('persediaan/FormPermintaan', [
            'barangAktif' => $barangAktifData,
        ]);
    }

    // 💾 Simpan permintaan baru (sekalian jalankan penyimpanan items jika ada)
    public function store(Request $data)
    {
        // Dekripsi data terenkripsi dari frontend
        if ($data->has('data')) {
            $request = json_decode(base64_decode($data->input('data')), true);
        } else {
            $request = $data->all();
        }
        if ($request) {
            $formPermintaan = new FormPermintaan;
            $request['nomor_surat'] = $formPermintaan->generateNomor();
            $request['bulan_nomor_surat'] = now()->format('m'); // Use now() for GMT+7
            $request['tahun_nomor_surat'] = now()->format('Y'); // Use now() for GMT+7
        }
        validator($request, [
            'nomor_surat' => 'required|integer|min:1',
            'user_id' => 'nullable|exists:users,id',
            'items' => 'required|array',
            'items.*.nama_barang' => 'required_with:items|string',
            'items.*.jumlah_booking' => 'required_with:items|integer|min:1',
        ])->validate();

        // Check for unique combination of nomor_surat, bulan, tahun
        $exists = FormPermintaan::where('nomor_surat', $request['nomor_surat'])
            ->where('bulan_nomor_surat', $request['bulan_nomor_surat'])
            ->where('tahun_nomor_surat', $request['tahun_nomor_surat'])
            ->exists();

        if ($exists) {
            // Regenerate nomor if duplicate detected
            $formPermintaan = new FormPermintaan;
            $request['nomor_surat'] = $formPermintaan->generateNomor();
        }

        // Ambil id_barang untuk setiap item berdasarkan nama_barang
        $items = [];
        if ($request['items']) {
            foreach ($request['items'] as $item) {
                $id_barang = $this->getIdBarangByNama($item['nama_barang'], $item['merk']);
                if (! $id_barang) {
                    return back()->withErrors(['error' => "Barang '{$item['nama_barang']}' tidak ditemukan atau tidak aktif."]);
                }
                // Validasi stok_booking tidak boleh lebih besar dari stok_tersedia
                $stok = Persediaan::where('id_barang', $id_barang)->lockForUpdate()->first();

                if ($stok) {
                    // Validasi jumlah_booking tidak boleh melebihi stok_tersedia
                    if ($item['jumlah_booking'] > $stok->stok_tersedia) {
                        return back()->withErrors([
                            'error' => "Jumlah booking untuk {$stok->nama_barang} tidak boleh lebih besar dari stok tersedia ({$stok->stok_tersedia}).",
                        ]);
                    }

                    // Hitung jumlah_akhir, pastikan >= 0
                    $jumlah_akhir = $stok->stok_tersedia - $item['jumlah_booking'];
                    if ($jumlah_akhir < 0) {
                        return back()->withErrors([
                            'error' => "Sisa untuk {$stok->nama_barang} tidak boleh kurang dari 0.",
                        ]);
                    }
                }
                $items[] = [
                    'id_barang' => $id_barang,
                    'jumlah_booking' => $item['jumlah_booking'],
                    'stok_tersedia_snapshot' => $stok->stok_tersedia,
                ];
            }
        }

        DB::beginTransaction();

        try {
            // buat form permintaan
            $form = FormPermintaan::create([
                'created_at' => now(), // Use Laravel's now() which respects app.timezone (Asia/Jakarta GMT+7)
                'user_id' => $request['user_id'] ?? (Auth::user() ? Auth::user()->id : null),
                'nomor_surat' => $request['nomor_surat'],
                'bulan_nomor_surat' => $request['bulan_nomor_surat'],
                'tahun_nomor_surat' => $request['tahun_nomor_surat'],
                'status' => 'Submit', // status saat user submit
            ]);
            if (isset($request['created_at'])) {
                $form->created_at = Carbon::parse($request['created_at'], 'Asia/Jakarta');
                $form->save();
            }

            // jika ada items, simpan; jika gagal => exception => rollback
            if (count($items)) {
                $this->saveItemsForForm($form, $items);

                // Update stok_booking hanya jika status Submit
                if ($form->status === 'Submit') {
                    foreach ($items as $it) {
                        $stok = Persediaan::where('id_barang', $it['id_barang'])->lockForUpdate()->first();
                        if ($stok) {
                            $stok->stok_booking += $it['jumlah_booking'];
                            $stok->stok_tersedia = max(0, $stok->stok_barang - $stok->stok_booking);
                            $stok->save();
                        }
                    }
                }
            }

            // Log activity
            ActivityLog::log(
                'Create Permintaan',
                'permintaan',
                "Membuat form permintaan baru #{$form->id} dengan ".count($items).' item',
                'success',
                ['id_permintaan' => $form->id, 'jumlah_item' => count($items)]
            );

            DB::commit();

            // Notify all Operators about the new form permintaan
            $operators = User::whereHas('roles', fn ($q) => $q->where('name', 'Operator'))->get();
            Notification::send($operators, new FormPermintaanDikirim($form->load('user')));

            return redirect()->route('permintaan.index')->with('success', 'Form permintaan berhasil dibuat.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                'Create Permintaan Failed',
                'permintaan',
                "Gagal membuat form permintaan: {$e->getMessage()}",
                'error',
                ['error' => $e->getMessage(), 'user_id' => $request['user_id'] ?? Auth::id()]
            );

            return back()->withErrors(['error' => 'Gagal menyimpan permintaan: '.$e->getMessage()]);
        }
    }

    /**
     * Simpan form permintaan beserta daftar barang (items).
     * Request payload contoh:
     * {
     *   user_id: 1,               // optional
     *   nomor_surat: "SURAT-001",
     *   created_at: "2025-08-16 10:00:00", // optional
     *   items: [
     *     { id_barang: 10, jumlah_booking: 2 },
     *     { id_barang: 11, jumlah_booking: 1 },
     *   ]
     * }
     */
    public function storeWithItems(Request $request)
    {
        $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'nomor_surat' => 'required|string',
            'created_at' => 'nullable|date',
            'items' => 'required|array|min:1',
            'items.*.id_barang' => 'required|exists:stok_persediaan,id_barang',
            'items.*.jumlah_booking' => 'required|integer|min:1',
        ]);

        DB::beginTransaction();

        try {
            // buat form permintaan
            $form = FormPermintaan::create([
                'created_at' => now(), // Use Laravel's now() which respects app.timezone (Asia/Jakarta GMT+7)
                'user_id' => $request->input('user_id', Auth::user() ? Auth::user()->id : null),
                'nomor_surat' => $request->input('nomor'),
            ]);

            if ($request->filled('created_at')) {
                $form->created_at = Carbon::parse($request->input('created_at'), 'Asia/Jakarta');
                $form->save();
            }

            // simpan setiap item (menggunakan helper yang sama)
            $this->saveItemsForForm($form, $request->input('items', []));

            DB::commit();

            return redirect()->route('permintaan.index')->with('success', 'Form permintaan dan item berhasil dibuat.');
        } catch (\Throwable $e) {
            DB::rollBack();

            return back()->withErrors(['error' => 'Gagal menyimpan permintaan: '.$e->getMessage()]);
        }
    }

    // Helper: simpan daftar items untuk sebuah form (akan melempar exception jika gagal)
    private function saveItemsForForm(FormPermintaan $form, array $items): void
    {
        foreach ($items as $it) {
            $stok = Persediaan::where('id_barang', $it['id_barang'])->first();
            $jumlah_akhir = $stok ? max(0, $stok->stok_tersedia - $it['jumlah_booking']) : 0;

            PermintaanItem::create([
                'form_permintaan_id' => $form->id,
                'id_barang' => $it['id_barang'],
                'jumlah_booking' => $it['jumlah_booking'],
                'jumlah_akhir' => $jumlah_akhir,
            ]);
        }
    }

    /**
     * Recalculate stok_tersedia_snapshot untuk semua form Submit yang pending
     * berdasarkan urutan nomor surat (ascending)
     *
     * @param  array  $affectedBarangIds  Array of id_barang yang perlu di-recalculate
     */
    private function recalculateSnapshotsForPendingForms(array $affectedBarangIds): void
    {
        foreach ($affectedBarangIds as $idBarang) {
            // Ambil stok barang saat ini
            $stok = Persediaan::where('id_barang', $idBarang)->first();
            if (! $stok) {
                continue;
            }

            // Ambil semua form Submit yang memiliki barang ini, diurutkan berdasarkan nomor_surat ASC
            $pendingItems = PermintaanItem::whereHas('form', function ($query) {
                $query->where('status', 'Submit');
            })
                ->where('id_barang', $idBarang)
                ->with(['form' => function ($query) {
                    $query->orderBy('nomor_surat', 'asc');
                }])
                ->get()
                ->sortBy(function ($item) {
                    return $item->form->nomor_surat;
                });

            // Hitung snapshot secara kumulatif
            $currentStokTersedia = $stok->stok_barang;

            foreach ($pendingItems as $item) {
                // Update snapshot untuk item ini
                $item->stok_tersedia_snapshot = $currentStokTersedia;
                $item->save();

                // Kurangi stok tersedia untuk form berikutnya
                $currentStokTersedia -= $item->jumlah_booking;
                $currentStokTersedia = max(0, $currentStokTersedia);
            }
        }
    }

    /**
     * Recalculate stok_tersedia_snapshot untuk semua form Approved
     * berdasarkan urutan approval (updated_at ascending)
     *
     * @param  array  $affectedBarangIds  Array of id_barang yang perlu di-recalculate
     */
    private function recalculateSnapshotsForApprovedForms(array $affectedBarangIds): void
    {
        foreach ($affectedBarangIds as $idBarang) {
            // Ambil stok barang saat ini (setelah semua approval/reject)
            $stok = Persediaan::where('id_barang', $idBarang)->first();
            if (! $stok) {
                continue;
            }

            // Ambil semua form Approved yang memiliki barang ini
            $approvedItems = PermintaanItem::whereHas('form', function ($query) {
                $query->where('status', 'Approved');
            })
                ->where('id_barang', $idBarang)
                ->get();

            // Update semua approved items dengan stok_barang saat ini
            foreach ($approvedItems as $item) {
                // jumlah_akhir = stok_barang saat ini (sama untuk semua form)
                $item->jumlah_akhir = $stok->stok_barang;

                // stok_tersedia_snapshot = stok_barang saat ini + jumlah yang disetujui form ini
                // (menunjukkan stok yang tersedia SEBELUM form ini diapprove)
                $item->stok_tersedia_snapshot = $stok->stok_barang + $item->jumlah_disetujui;

                $item->save();
            }
        }
    }

    // ✅ Approval oleh operator
    public function approve($id)
    {
        $idData = json_decode(base64_decode($id), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;
        $permintaan = FormPermintaan::with('items')->findOrFail($id);

        // Validasi hanya operator yang bisa approve
        if (session('active_role') !== 'Operator' || $permintaan->status !== 'Submit') {
            abort(403, 'Anda tidak berhak menyetujui permintaan ini.');
        }

        DB::beginTransaction();
        try {
            foreach ($permintaan->items as $item) {
                $persediaan = Persediaan::where('id_barang', $item->id_barang)->lockForUpdate()->first();
                if ($persediaan) {
                    $jumlah_disetujui = is_null($item->jumlah_disetujui) ? $item->jumlah_booking : $item->jumlah_disetujui;

                    // Validasi sebelum update stok - gunakan stok_barang karena stok sudah di-booking
                    if ($jumlah_disetujui > $persediaan->stok_barang) {
                        DB::rollBack();

                        return back()->withErrors([
                            'error' => "Jumlah disetujui untuk {$persediaan->nama_barang} tidak boleh lebih besar dari stok barang ({$persediaan->stok_barang}).",
                        ]);
                    }

                    $jumlah_akhir = $persediaan->stok_barang - $jumlah_disetujui;
                    if ($jumlah_akhir < 0) {
                        DB::rollBack();

                        return back()->withErrors([
                            'error' => "Jumlah akhir untuk {$persediaan->nama_barang} tidak boleh kurang dari 0.",
                        ]);
                    }

                    // Update stok_booking: dikurangi jumlah_booking
                    $persediaan->stok_booking -= $item->jumlah_booking;

                    // Update stok_barang: dikurangi jumlah_disetujui
                    $persediaan->stok_barang -= $jumlah_disetujui;

                    // Pastikan stok tidak negatif
                    $persediaan->stok_booking = max(0, $persediaan->stok_booking);
                    $persediaan->stok_barang = max(0, $persediaan->stok_barang);

                    // Recalculate stok_tersedia: stok_barang - stok_booking
                    $persediaan->stok_tersedia = $persediaan->stok_barang - $persediaan->stok_booking;

                    $persediaan->save();

                    // Update jumlah_disetujui jika belum di-adjust
                    if (is_null($item->jumlah_disetujui)) {
                        $item->jumlah_disetujui = $jumlah_disetujui;
                    }

                    // Update jumlah_akhir pada permintaan_items
                    $item->jumlah_akhir = max(0, $jumlah_akhir);
                    $item->save();
                }
            }

            $permintaan->update([
                'status' => 'Approved',
                'operator_approved_by' => Auth::user() ? Auth::user()->id : null,
                'operator_approved_at' => now(),
            ]);

            // Recalculate snapshot untuk form Submit yang masih pending
            $affectedBarangIds = $permintaan->items->pluck('id_barang')->unique()->toArray();
            $this->recalculateSnapshotsForPendingForms($affectedBarangIds);

            // Recalculate snapshot untuk form Approved berdasarkan urutan approval
            $this->recalculateSnapshotsForApprovedForms($affectedBarangIds);

            // Log activity
            $totalItems = $permintaan->items->count();
            $userName = $permintaan->user ? $permintaan->user->name : 'Unknown';
            ActivityLog::log(
                'Approve Permintaan',
                'permintaan',
                "Menyetujui permintaan #{$permintaan->id} dari {$userName} ({$totalItems} item)",
                'success',
                ['id_permintaan' => $id, 'user' => $userName, 'total_items' => $totalItems]
            );

            DB::commit();

            // Notify the user who submitted the form
            if ($permintaan->user) {
                $permintaan->user->notify(new FormPermintaanDiproses($permintaan, 'approved'));
            }

            return redirect()->route('permintaan.index')->with('success', 'Permintaan berhasil disetujui.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                'Approve Permintaan Failed',
                'permintaan',
                "Gagal approve permintaan #{$id}: {$e->getMessage()}",
                'error',
                ['id_permintaan' => $id, 'error' => $e->getMessage()]
            );

            return back()->withErrors(['error' => 'Gagal approve permintaan: '.$e->getMessage()]);
        }
    }

    public function adjust(Request $data, $id)
    {
        // Dekripsi data terenkripsi dari frontend
        if ($data->has('data')) {
            $requestData = json_decode(base64_decode($data->data), true);
        } else {
            $requestData = $data->all();
        }

        // Dekripsi id jika terenkripsi
        $idData = json_decode(base64_decode($id), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;

        $permintaan = FormPermintaan::with('items')->findOrFail($id);
        $role = session('active_role');
        // Hanya operator dan permintaan belum disetujui
        if ($role !== 'Operator' || $permintaan->operator_approved_by) {
            ActivityLog::log(
                'Adjust Permintaan Denied',
                'permintaan',
                "Akses ditolak untuk adjust permintaan #{$id}: role tidak sesuai atau sudah disetujui",
                'warning',
                ['id_permintaan' => $id, 'role' => $role]
            );

            return back()->withErrors(['error' => 'Tidak diizinkan.']);
        }

        validator($requestData, [
            'items' => 'required|array',
            'items.*.id_booking' => 'required|exists:permintaan_items,id_booking',
            'items.*.jumlah_disetujui' => 'required|integer|min:0',
        ])->validate();

        // Validasi: minimal 1 barang harus disetujui dengan jumlah > 0
        $hasApprovedItem = false;
        foreach ($requestData['items'] as $item) {
            if ($item['jumlah_disetujui'] > 0) {
                $hasApprovedItem = true;
                break;
            }
        }

        if (! $hasApprovedItem) {
            return back()->withErrors([
                'error' => 'Minimal harus ada 1 barang yang disetujui dengan jumlah lebih dari 0.',
            ]);
        }

        foreach ($requestData['items'] as $item) {
            $permintaanItem = $permintaan->items->where('id_booking', $item['id_booking'])->first();
            if ($permintaanItem) {
                // Validasi jumlah_disetujui tidak boleh lebih besar dari jumlah_booking
                if ($item['jumlah_disetujui'] > $permintaanItem->jumlah_booking) {
                    return back()->withErrors([
                        'error' => "Jumlah disetujui untuk {$permintaanItem->barang->nama_barang} tidak boleh lebih besar dari jumlah yang diminta ({$permintaanItem->jumlah_booking}).",
                    ]);
                }

                // Validasi jumlah_disetujui tidak boleh lebih besar dari stok_barang
                // (karena stok sudah di-booking saat form disubmit, jadi validasi terhadap stok_barang bukan stok_tersedia)
                $stok = Persediaan::where('id_barang', $permintaanItem->id_barang)->first();
                if ($stok && $item['jumlah_disetujui'] > $stok->stok_barang) {
                    return back()->withErrors([
                        'error' => "Jumlah disetujui untuk {$stok->nama_barang} tidak boleh lebih besar dari stok barang ({$stok->stok_barang}).",
                    ]);
                }
                $permintaanItem->jumlah_disetujui = $item['jumlah_disetujui'];
                $jumlah_akhir = $stok ? $stok->stok_barang - $item['jumlah_disetujui'] : 0;
                if ($jumlah_akhir < 0) {
                    return back()->withErrors([
                        'error' => "Jumlah akhir untuk {$stok->nama_barang} tidak boleh kurang dari 0.",
                    ]);
                }
                $permintaanItem->jumlah_akhir = max(0, $jumlah_akhir);
                $permintaanItem->save();
            }
        }

        // Enkripsi response jika ingin dikirim ke frontend (optional, tergantung kebutuhan)
        // $responseData = base64_encode(json_encode(['success' => true, 'message' => 'Penyesuaian jumlah barang berhasil disimpan.']));
        // return response($responseData);

        ActivityLog::log(
            'Adjust Permintaan',
            'permintaan',
            "Penyesuaian jumlah barang permintaan #{$id} berhasil disimpan",
            'success',
            ['id_permintaan' => $id, 'jumlah_item' => count($requestData['items'])]
        );

        return back()->with('success', 'Penyesuaian jumlah barang berhasil disimpan.');
    }

    public function getIdBarangByNama($namaBarang, $merk)
    {
        $barang = Persediaan::where('nama_barang', $namaBarang)
            ->where('merk', $merk)
            ->where('flag_active', 1)
            ->first();

        return $barang ? $barang->id_barang : null;
    }

    public function show($id)
    {
        $idData = json_decode(base64_decode($id), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;
        $permintaan = FormPermintaan::with('user', 'items.barang')->findOrFail($id);
        $sendData = base64_encode(json_encode($permintaan));

        return Inertia::render('persediaan/show-permintaan', [
            'permintaan' => $sendData,
        ]);
    }

    // 🖨️ Print permintaan (PDF/Excel)
    public function print(Request $request, $id)
    {
        $format = $request->input('format', 'pdf');
        $idData = json_decode(base64_decode($id), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;
        $permintaan = FormPermintaan::with('user', 'items.barang')->findOrFail($id);

        if ($format === 'pdf') {
            $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('exports.form_permintaan_pdf', [
                'permintaan' => $permintaan,
                'isPdf' => true,
            ]);

            return $pdf->stream('form_permintaan_'.str_replace(['/', '\\'], '_', $permintaan->nomor_surat).'.pdf');
        } else {
            abort(404);
        }
        // // Export Excel menggunakan PhpSpreadsheet
        // $spreadsheet = new Spreadsheet();
        // $sheet = $spreadsheet->getActiveSheet();

        // // Header
        // $sheet->setCellValue('A1', 'Nomor Surat');
        // $sheet->setCellValue('B1', 'Tim');
        // $sheet->setCellValue('C1', 'Status');
        // $sheet->setCellValue('D1', 'Tanggal');
        // $sheet->setCellValue('A2', $permintaan->nomor_surat);
        // $sheet->setCellValue('B2', $permintaan->tim);
        // $sheet->setCellValue('C2', $permintaan->status ?? '-');
        // $sheet->setCellValue('D2', $permintaan->created_at);

        // // Table header
        // $sheet->setCellValue('A4', 'No');
        // $sheet->setCellValue('B4', 'Nama Barang');
        // $sheet->setCellValue('C4', 'Jumlah Booking');
        // $sheet->setCellValue('D4', 'Jumlah Disetujui');
        // $sheet->setCellValue('E4', 'Satuan');

        // // Table data
        // $row = 5;
        // foreach ($permintaan->items as $idx => $item) {
        //     $sheet->setCellValue('A' . $row, $idx + 1);
        //     $sheet->setCellValue('B' . $row, $item->barang->nama_barang ?? '-');
        //     $sheet->setCellValue('C' . $row, $item->jumlah_booking);
        //     $sheet->setCellValue('D' . $row, $item->jumlah_disetujui);
        //     $sheet->setCellValue('E' . $row, $item->barang->satuan ?? '-');
        //     $row++;
        // }

        // $writer = new Xlsx($spreadsheet);
        // $filename = 'form_permintaan_' . str_replace(['/', '\\'], '_', $permintaan->nomor_surat) . '.xlsx';

        // ob_start();
        // $writer->save('php://output');
        // $excelOutput = ob_get_clean();

        // return Response::make($excelOutput, 200, [
        //     'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        //     'Content-Disposition' => "attachment; filename=\"$filename\"",
        //     'Cache-Control' => 'max-age=0',
        // ]);
    }

    public function download($filename)
    {
        $path = storage_path('app/public/'.$filename);
        if (! file_exists($path)) {
            abort(404);
        }

        return response()->download($path);
    }

    public function saveDraft(Request $request)
    {
        if ($request->has('data')) {
            $data = json_decode(base64_decode($request->data), true);
        } else {
            $data = $request->all();
        }
        if ($data) {
            $formPermintaan = new FormPermintaan;
            $data['nomor_surat'] = $formPermintaan->generateNomor();
            // Selalu timpa dengan nilai baru
            $data['bulan_nomor_surat'] = (string) date('m');
            $data['tahun_nomor_surat'] = (string) date('Y');
        }

        // Validasi data hasil dekripsi
        validator($data, [
            'nomor_surat' => 'required|integer|min:1',
            'bulan_nomor_surat' => 'required|string|size:2',
            'tahun_nomor_surat' => 'required|string|size:4',
            'items' => 'required|array',
            'items.*.nama_barang' => 'required|string',
            'items.*.jumlah_booking' => 'required|integer|min:1',
        ])->validate();
        // echo json_encode((string) $data['bulan_nomor_surat']);exit();

        DB::beginTransaction();

        try {
            // Simpan form permintaan dengan status Draft
            $form = FormPermintaan::create([
                'user_id' => Auth::user() ? Auth::user()->id : null,
                'nomor_surat' => $data['nomor_surat'],
                'bulan_nomor_surat' => (string) $data['bulan_nomor_surat'],
                'tahun_nomor_surat' => (string) $data['tahun_nomor_surat'],
                'status' => 'Draft',
                'created_at' => new DateTime,
            ]);

            // Simpan item permintaan
            foreach ($data['items'] as $item) {
                $id_barang = $this->getIdBarangByNama($item['nama_barang'], $item['merk']);
                PermintaanItem::create([
                    'form_permintaan_id' => $form->id,
                    'id_barang' => $id_barang,
                    'jumlah_booking' => $item['jumlah_booking'],
                ]);
                // Tidak update stok_booking di tabel stok_persediaan
            }

            DB::commit();

            return redirect()->route('permintaan.index')->with('success', 'Permintaan berhasil disimpan sebagai draft.');
        } catch (\Throwable $e) {
            DB::rollBack();

            return back()->withErrors(['error' => 'Gagal menyimpan draft: '.$e->getMessage()]);
        }
    }

    public function edit($request)
    {
        $idData = json_decode(base64_decode($request), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;
        $permintaan = FormPermintaan::with('items.barang')->findOrFail($id);

        // Pastikan hanya user pemilik yang bisa edit
        if ($permintaan->user_id !== (Auth::user() ? Auth::user()->id : null)) {
            abort(403, 'Anda tidak berhak mengedit permintaan ini.');
        }

        return inertia('persediaan/FormPermintaan', [
            'permintaan' => $permintaan,
        ]);
    }

    public function update(Request $request, $id)
    {
        $permintaan = FormPermintaan::with('items')->findOrFail($id);

        // Dekripsi data terenkripsi dari frontend
        if ($request->has('data')) {
            $data = json_decode(base64_decode($request->data), true);
        } else {
            $data = $request->all();
        }

        // Validasi data hasil dekripsi
        validator($data, [
            'items' => 'required|array',
            'items.*.nama_barang' => 'required|string',
            'items.*.jumlah_booking' => 'required|integer|min:1',
        ])->validate();

        $status = $data['status'] ?? 'Draft';

        // Pastikan hanya user pemilik yang bisa update
        if ($permintaan->user_id !== (Auth::user() ? Auth::user()->id : null)) {
            abort(403, 'Anda tidak berhak mengedit permintaan ini.');
        }

        DB::beginTransaction();

        try {
            // Jika status berubah dari Draft ke Submit, restore stok booking lama dan simpan yang baru
            $oldStatus = $permintaan->status;
            $isSubmitting = $oldStatus === 'Draft' && $status === 'Submit';
            $wasSubmitted = $oldStatus === 'Submit';

            // Jika sudah submit sebelumnya, restore stok booking untuk item lama
            if ($wasSubmitted) {
                foreach ($permintaan->items as $oldItem) {
                    $stok = Persediaan::where('id_barang', $oldItem->id_barang)->lockForUpdate()->first();
                    if ($stok) {
                        $stok->stok_booking -= $oldItem->jumlah_booking;
                        $stok->stok_booking = max(0, $stok->stok_booking);
                        $stok->stok_tersedia = $stok->stok_barang - $stok->stok_booking;
                        $stok->save();
                    }
                }
            }

            // Update status permintaan
            $permintaan->update([
                'status' => $status,
            ]);

            // Process items
            $requestBarangIds = [];
            foreach ($data['items'] as $item) {
                $id_barang = $this->getIdBarangByNama($item['nama_barang'], $item['merk']);
                if (! $id_barang) {
                    DB::rollBack();

                    return back()->withErrors(['error' => "Barang '{$item['nama_barang']}' tidak ditemukan atau tidak aktif."]);
                }

                $requestBarangIds[] = $id_barang;

                // Get current stock info
                $stok = Persediaan::where('id_barang', $id_barang)->lockForUpdate()->first();
                if (! $stok) {
                    DB::rollBack();

                    return back()->withErrors(['error' => "Stok untuk barang '{$item['nama_barang']}' tidak ditemukan."]);
                }

                // Validasi stok jika sedang submit
                if ($status === 'Submit') {
                    if ($item['jumlah_booking'] > $stok->stok_tersedia) {
                        DB::rollBack();

                        return back()->withErrors([
                            'error' => "Jumlah booking untuk {$stok->nama_barang} tidak boleh lebih besar dari stok tersedia ({$stok->stok_tersedia}).",
                        ]);
                    }
                }

                // Cari item lama berdasarkan id_barang
                $permintaanItem = PermintaanItem::where('form_permintaan_id', $permintaan->id)
                    ->where('id_barang', $id_barang)
                    ->first();

                if ($permintaanItem) {
                    // Update jumlah_booking dan stok_tersedia_snapshot
                    $permintaanItem->update([
                        'jumlah_booking' => $item['jumlah_booking'],
                        'stok_tersedia_snapshot' => $stok->stok_tersedia,
                    ]);
                } else {
                    // Jika belum ada, buat baru
                    PermintaanItem::create([
                        'form_permintaan_id' => $permintaan->id,
                        'id_barang' => $id_barang,
                        'jumlah_booking' => $item['jumlah_booking'],
                        'stok_tersedia_snapshot' => $stok->stok_tersedia,
                    ]);
                }

                // Update stok_booking dan stok_tersedia jika sedang submit
                if ($status === 'Submit') {
                    $stok->stok_booking += $item['jumlah_booking'];
                    $stok->stok_tersedia = $stok->stok_barang - $stok->stok_booking;
                    $stok->save();
                }
            }

            // Hapus item yang tidak ada di request
            $deletedItems = PermintaanItem::where('form_permintaan_id', $permintaan->id)
                ->whereNotIn('id_barang', $requestBarangIds)
                ->get();

            foreach ($deletedItems as $deletedItem) {
                $deletedItem->delete();
            }

            // Log activity
            $totalItems = count($data['items']);
            ActivityLog::log(
                'Update Permintaan',
                'permintaan',
                "Update permintaan #{$permintaan->id} dengan status {$status} ({$totalItems} item)",
                'success',
                ['id_permintaan' => $permintaan->id, 'status' => $status, 'total_items' => $totalItems]
            );

            DB::commit();

            return redirect()->route('permintaan.index')->with('success', 'Permintaan berhasil diperbarui.');
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                'Update Permintaan Failed',
                'permintaan',
                "Gagal update permintaan #{$permintaan->id}: {$e->getMessage()}",
                'error',
                ['id_permintaan' => $permintaan->id, 'error' => $e->getMessage()]
            );

            return back()->withErrors(['error' => 'Gagal update permintaan: '.$e->getMessage()]);
        }
    }

    public function hideFromView($id)
    {
        $idData = json_decode(base64_decode($id), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;
        $permintaan = FormPermintaan::findOrFail($id);
        $isOwner = $permintaan->user_id === (Auth::user() ? Auth::user()->id : null);
        $isAdmin = session('active_role') === 'Admin';

        if (! $isOwner && ! $isAdmin) {
            abort(403, 'Anda tidak berhak menghapus permintaan ini dari tampilan.');
        }

        if ($permintaan->status !== 'Ditolak') {
            return back()->withErrors(['error' => 'Hanya permintaan berstatus Ditolak yang bisa dihapus dari tampilan.']);
        }

        $permintaan->is_hidden_by_user = true;
        $permintaan->save();

        ActivityLog::log(
            'Hide Permintaan From View',
            'permintaan',
            "Menyembunyikan permintaan #{$permintaan->id} dari daftar user",
            'success',
            ['id_permintaan' => $permintaan->id, 'user_id' => Auth::id()]
        );

        return redirect()->route('permintaan.index')->with('success', 'Permintaan berhasil dihapus dari tampilan.');
    }

    public function destroy($id)
    {
        $idData = json_decode(base64_decode($id), true);
        $id = is_array($idData) && isset($idData['id']) ? $idData['id'] : $idData;
        $permintaan = FormPermintaan::with('items')->findOrFail($id);
        $isOwner = $permintaan->user_id === (Auth::user() ? Auth::user()->id : null);
        $isAdmin = session('active_role') === 'Admin';

        // Hanya user pemilik/admin dan status Draft yang bisa menghapus
        if ((! $isOwner && ! $isAdmin) || $permintaan->status !== 'Draft') {
            ActivityLog::log(
                'Delete Permintaan Denied',
                'permintaan',
                "Akses ditolak untuk delete permintaan #{$id}: bukan pemilik/admin atau status bukan Draft",
                'warning',
                ['id_permintaan' => $id, 'user_id' => Auth::id(), 'status' => $permintaan->status]
            );
            abort(403, 'Anda tidak berhak membatalkan permintaan ini.');
        }

        try {
            // Hapus semua item permintaan dari tabel permintaan_items
            foreach ($permintaan->items as $item) {
                $item->delete();
            }
            // Hapus form permintaan
            $permintaan->delete();

            // Log activity
            $totalItems = $permintaan->items->count();
            ActivityLog::log(
                'Delete Permintaan',
                'permintaan',
                "Membatalkan permintaan #{$permintaan->id} ({$totalItems} item)",
                'success',
                ['id_permintaan' => $id, 'total_items' => $totalItems]
            );

            return redirect()->route('permintaan.index')->with('success', 'Permintaan berhasil dibatalkan.');
        } catch (\Throwable $e) {
            ActivityLog::log(
                'Delete Permintaan Failed',
                'permintaan',
                "Gagal membatalkan permintaan #{$id}: {$e->getMessage()}",
                'error',
                ['id_permintaan' => $id, 'error' => $e->getMessage()]
            );

            return back()->withErrors(['error' => 'Gagal membatalkan permintaan: '.$e->getMessage()]);
        }
    }

    public function daftarBarang(Request $request)
    {
        $filter = $request->input('filter');
        $query = Persediaan::where('flag_active', 1)
            ->where('flag_revisi', 0)
            ->where('stok_tersedia', '>', 0);

        if ($filter) {
            $query->where(function ($q) use ($filter) {
                $q->where('nama_barang', 'like', '%'.$filter.'%')
                    ->orWhere('merk', 'like', '%'.$filter.'%');
            });
        }

        // Batasi hasil agar tidak terlalu banyak
        $result = $query->limit(50)->get();
        $encrypted = base64_encode(json_encode($result));

        return response()->json(['data' => $encrypted]);
    }
}
