<?php

use App\Http\Controllers\Admin\AdminController;
use App\Http\Controllers\Admin\KelolaBarangController;
use App\Http\Controllers\Admin\UserRoleController;
use App\Http\Controllers\MaintenanceController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\Persediaan\FormPermintaanController;
use App\Http\Controllers\Persediaan\PersediaanController;
use App\Models\FormPermintaan;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// CSRF Token refresh endpoint
Route::get('/csrf-token', function () {
    return response()->json(['token' => csrf_token()]);
})->name('csrf.token');

// Route untuk masuk ke maintenance mode
Route::get('/mt', [MaintenanceController::class, 'showDown'])->name('maintenance.down');
Route::post('/mt', [MaintenanceController::class, 'processDown']);

Route::get('/', function () {
    if (Auth::check()) {
        return redirect()->route('dashboard');
    }

    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        /** @var User $user */
        $user = Auth::user();
        $totalBarang = \App\Models\Persediaan::where('flag_active', 1)->count();

        // Total permintaan barang (SEMUA form permintaan, tidak hanya user ini)
        $totalPermintaan = \App\Models\FormPermintaan::count();
        $totalUsulan = \App\Models\UsulanPersediaan::where('user_id', $user->id)->count();

        // Status permintaan breakdown (SEMUA form permintaan)
        $permintaanDraft = \App\Models\FormPermintaan::where('status', 'Draft')->count();
        $permintaanPending = \App\Models\FormPermintaan::where('status', 'Submit')->count();
        $permintaanApproved = \App\Models\FormPermintaan::where('status', 'Approved')->count();
        $permintaanRejected = \App\Models\FormPermintaan::where('status', 'Ditolak')->count();

        // Barang dengan stok rendah (dibawah 10)
        $barangStokRendah = \App\Models\Persediaan::where('flag_active', 1)
            ->where('stok_tersedia', '<', 10)
            ->orderBy('stok_tersedia', 'asc')
            ->limit(10)
            ->get(['id_barang', 'nama_barang', 'merk', 'stok_tersedia', 'satuan']);

        // Statistik permintaan 30 hari terakhir (SEMUA form permintaan, berdasarkan tanggal created_at)
        $statPermintaan = [];
        for ($i = 29; $i >= 0; $i--) {
            $date = now()->subDays($i);
            $tanggal = $date->format('Y-m-d');

            // Get all requests for this date (TANPA filter user_id)
            $permintaanHariIni = \App\Models\FormPermintaan::whereDate('created_at', $tanggal)->get();

            $total = $permintaanHariIni->count();
            $diajukan = $permintaanHariIni->where('status', 'Draft')->count();
            $pending = $permintaanHariIni->where('status', 'Submit')->count();
            $selesai = $permintaanHariIni->where('status', 'Approved')->count();
            $ditolak = $permintaanHariIni->where('status', 'Ditolak')->count();

            $statPermintaan[] = [
                'tanggal' => $tanggal,
                'total' => $total,
                'diajukan' => $diajukan,
                'pending' => $pending,
                'selesai' => $selesai,
                'ditolak' => $ditolak,
            ];
        }

        // Aktivitas terbaru user (dari activity logs) - hanya untuk Admin yang sedang aktif di role Admin
        $aktivitas = [];
        $activeRole = session('active_role', $user->roles()->first()?->name);
        $isActiveAdmin = $activeRole === 'Admin';

        if ($isActiveAdmin) {
            $aktivitas = \App\Models\ActivityLog::where('user_id', $user->id)
                ->orderBy('created_at', 'desc')
                ->limit(10)
                ->get()
                ->map(function ($log) {
                    return [
                        'waktu' => $log->created_at->format('d/m/Y H:i'),
                        'aksi' => $log->action,
                        'type' => $log->type,
                        'keterangan' => $log->description,
                        'status' => $log->status,
                    ];
                });
        }

        // Permintaan terbaru user
        $permintaanTerbaru = \App\Models\FormPermintaan::where('user_id', $user->id)
            ->with('items.barang')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($permintaan) {
                return [
                    'id' => $permintaan->id,
                    'nomor_surat' => $permintaan->nomor_surat.'/'.$permintaan->bulan_nomor_surat.'/'.$permintaan->tahun_nomor_surat,
                    'tanggal' => $permintaan->created_at->format('d/m/Y'),
                    'status' => $permintaan->status,
                    'jumlah_item' => $permintaan->items->count(),
                    'tim' => $permintaan->tim,
                ];
            });

        // Check if user can access low stock report (Operator or Admin active role)
        $canAccessLowStock = in_array($activeRole, ['Admin', 'Operator']);

        // === NEW DASHBOARD METRICS ===

        // Procurement Pipeline Statistics
        $totalUsulanPengadaan = \App\Models\UsulanPengadaan::count();
        $totalPerencanaanPengadaan = \App\Models\PerencanaanPengadaan::count();
        $totalPelaksanaanPengadaan = \App\Models\PelaksanaanPengadaan::count();

        // Pelaksanaan status breakdown
        $pelaksanaanVerifikasiDokumen = \App\Models\PelaksanaanPengadaan::where('status', 'pemilihan_penyedia')->count();
        $pelaksanaanSerahTerima = \App\Models\PelaksanaanPengadaan::where('status', 'serah_terima')->count();
        $pelaksanaanSelesai = \App\Models\PelaksanaanPengadaan::where('status', 'completed')->count();

        // Transfer Stock Statistics
        $totalTransferStok = \App\Models\TransferStok::count();
        $transferPending = \App\Models\TransferStok::where('status', 'pending')->count();
        $transferSelesai = \App\Models\TransferStok::where('status', 'verified')->count();
        $transferDitolak = \App\Models\TransferStok::where('status', 'rejected')->count();

        // Supplier Statistics
        $totalCalonPenyedia = \App\Models\CalonPenyedia::where('status', 'aktif')->count();
        $totalPenawaran = \App\Models\PenawaranPenyedia::query()
            ->distinct('calon_penyedia_id')
            ->count('calon_penyedia_id');

        // Financial Metrics (Contract Values)
        $totalNilaiKontrak = (float) \App\Models\PelaksanaanPengadaan::sum('total_value');

        // Recent Transfer Stocks
        $transferTerbaru = \App\Models\TransferStok::with('items.persediaan')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($transfer) {
                return [
                    'id' => $transfer->id,
                    'tanggal' => $transfer->created_at->format('d/m/Y'),
                    'status' => $transfer->status,
                    'jumlah_item' => $transfer->items->count(),
                    'keterangan' => $transfer->keterangan ?? '-',
                ];
            });

        $batasBarangBaru = now()->subDays(10)->startOfDay();
        $topBarangBaru = \App\Models\Persediaan::query()
            ->where('flag_active', 1)
            ->where('created_at', '>=', $batasBarangBaru)
            ->orderByDesc('created_at')
            ->limit(10)
            ->get(['id_barang', 'nama_barang', 'merk', 'satuan', 'created_at'])
            ->map(function ($barang) {
                return [
                    'id_barang' => $barang->id_barang,
                    'nama_barang' => $barang->nama_barang,
                    'merk' => $barang->merk,
                    'satuan' => $barang->satuan,
                    'tanggal_ditambahkan' => $barang->created_at?->format('d/m/Y H:i'),
                ];
            });

        $topBarangSeringDiminta = \App\Models\Persediaan::query()
            ->select('stok_persediaan.id_barang', 'stok_persediaan.nama_barang')
            ->selectRaw('COALESCE(SUM(COALESCE(permintaan_items.jumlah_akhir, permintaan_items.jumlah_disetujui, permintaan_items.jumlah_booking, 0)), 0) as total_jumlah_diminta')
            ->selectRaw('COUNT(DISTINCT form_permintaan.user_id) as total_user_peminta')
            ->join('permintaan_items', 'permintaan_items.id_barang', '=', 'stok_persediaan.id_barang')
            ->join('form_permintaan', 'form_permintaan.id', '=', 'permintaan_items.form_permintaan_id')
            ->where('stok_persediaan.flag_active', 1)
            ->where('form_permintaan.status', 'Approved')
            ->groupBy('stok_persediaan.id_barang', 'stok_persediaan.nama_barang')
            ->orderByRaw('COALESCE(SUM(COALESCE(permintaan_items.jumlah_akhir, permintaan_items.jumlah_disetujui, permintaan_items.jumlah_booking, 0)), 0) / COUNT(DISTINCT form_permintaan.user_id) DESC')
            ->orderByRaw('COALESCE(SUM(COALESCE(permintaan_items.jumlah_akhir, permintaan_items.jumlah_disetujui, permintaan_items.jumlah_booking, 0)), 0) DESC')
            ->limit(10)
            ->get()
            ->map(function ($barang) {
                return [
                    'id_barang' => $barang->id_barang,
                    'nama_barang' => $barang->nama_barang,
                ];
            });

        return Inertia::render('dashboard', [
            'totalBarang' => $totalBarang,
            'totalPermintaan' => $totalPermintaan,
            'totalUsulan' => $totalUsulan,
            'permintaanDraft' => $permintaanDraft,
            'permintaanPending' => $permintaanPending,
            'permintaanApproved' => $permintaanApproved,
            'permintaanRejected' => $permintaanRejected,
            'barangStokRendah' => $barangStokRendah,
            'statPermintaan' => $statPermintaan,
            'aktivitas' => $aktivitas,
            'permintaanTerbaru' => $permintaanTerbaru,
            'isActiveAdmin' => $isActiveAdmin,
            'canAccessLowStock' => $canAccessLowStock,
            // New metrics
            'totalUsulanPengadaan' => $totalUsulanPengadaan,
            'totalPerencanaanPengadaan' => $totalPerencanaanPengadaan,
            'totalPelaksanaanPengadaan' => $totalPelaksanaanPengadaan,
            'pelaksanaanVerifikasiDokumen' => $pelaksanaanVerifikasiDokumen,
            'pelaksanaanSerahTerima' => $pelaksanaanSerahTerima,
            'pelaksanaanSelesai' => $pelaksanaanSelesai,
            'totalTransferStok' => $totalTransferStok,
            'transferPending' => $transferPending,
            'transferSelesai' => $transferSelesai,
            'transferDitolak' => $transferDitolak,
            'totalCalonPenyedia' => $totalCalonPenyedia,
            'totalPenawaran' => $totalPenawaran,
            'totalNilaiKontrak' => $totalNilaiKontrak,
            'transferTerbaru' => $transferTerbaru,
            'topBarangBaru' => $topBarangBaru,
            'topBarangSeringDiminta' => $topBarangSeringDiminta,
        ]);
    })->name('dashboard');
    Route::get('/stok-barang', [PersediaanController::class, 'index'])->name('persediaan.index');
    Route::get('/stok-barang/ditolak/{notificationRejectedItemId}/tindakan', [PersediaanController::class, 'index'])->name('persediaan.rejected_action');
    Route::post('/stok-barang', [PersediaanController::class, 'index'])->name('persediaan.index');
    Route::post('/set-active-role', [UserRoleController::class, 'setActiveRole'])->middleware('auth')->name('role.set');

    // Notification routes
    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::get('/', [NotificationController::class, 'index'])->name('index');
        Route::post('/{id}/read', [NotificationController::class, 'markRead'])->name('read');
        Route::post('/read-all', [NotificationController::class, 'markAllRead'])->name('read_all');
        Route::get('/unread-count', [NotificationController::class, 'unreadCount'])->name('unread_count');
        Route::get('/recent/{limit?}', [NotificationController::class, 'recent'])->name('recent');
    });

    Route::middleware('role:User')->group(function () {
        Route::get('/permintaan/create', [FormPermintaanController::class, 'create'])->name('permintaan.create');
        Route::post('/permintaan', [FormPermintaanController::class, 'store'])->name('permintaan.store');
        Route::get('/permintaan/{id}/edit', [FormPermintaanController::class, 'edit'])->name('permintaan.edit');
        Route::post('/permintaan/save-draft', [FormPermintaanController::class, 'saveDraft'])->name('permintaan.saveDraft');
        Route::get('/usulan/create', [PersediaanController::class, 'usulanCreate'])->name('usulan.create');
        Route::post('/usulan/store', [PersediaanController::class, 'usulanStore'])->name('usulan.store');
        Route::put('/permintaan/{id}', [FormPermintaanController::class, 'update'])->name('permintaan.update');
    });

    Route::middleware('role:User,Admin')->group(function () {
        Route::post('/permintaan/{id}/hide', [FormPermintaanController::class, 'hideFromView'])->name('permintaan.hide');
        Route::delete('/permintaan/{id}', [FormPermintaanController::class, 'destroy'])->name('permintaan.destroy');
    });

    Route::middleware('role:User,Operator,Verifikator,Admin')->group(function () {
        Route::get('/permintaan', [FormPermintaanController::class, 'index'])->name('permintaan.index');
        Route::get('/permintaan/{id}/print', [FormPermintaanController::class, 'print'])->name('permintaan.print');
        Route::get('/barang/suggestion', [PersediaanController::class, 'autocomplete_active'])->name('barang.suggestion');
        Route::get('/barang/satuan-list', [PersediaanController::class, 'satuanList'])->name('barang.satuan_list');
        Route::get('/barang/draft-status', [PersediaanController::class, 'draftStatus'])->name('barang.draft_status');
        Route::get('/persediaan/daftar-barang', [FormPermintaanController::class, 'daftarBarang'])->name('persediaan.daftar_barang');
        Route::get('/permintaan/{id}', [FormPermintaanController::class, 'show'])->name('permintaan.show');
        Route::get('/test-pdf-view/{id}', function ($id) {
            $permintaan = FormPermintaan::with('user', 'items.barang')->findOrFail($id);

            return view('exports.form_permintaan_pdf', compact('permintaan'));
        });
        Route::get('/usulan/rekap', [PersediaanController::class, 'rekapIndex'])->name('usulan.rekap');
    });

    // Hanya untuk admin
    Route::middleware('role:Admin')->group(function () {
        Route::get('/admin', [AdminController::class, 'index'])->name('admin.dashboard');

        Route::get('admin/user-management', [UserRoleController::class, 'index'])->name('admin.user-management');
        Route::post('/admin/assign-roles', [AdminController::class, 'assignRoles'])
            ->middleware(['auth'])
            ->name('admin.assign-roles');
        Route::post('/admin/update-user-profile/{user}', [UserRoleController::class, 'updateUserProfile'])
            ->middleware(['auth'])
            ->name('admin.update-user-profile');
        Route::post('/admin/reset-password/{user}', [UserRoleController::class, 'resetPasswordEmail'])
            ->middleware(['auth'])
            ->name('admin.reset-password');

        // Bulk Import Routes
        Route::get('/admin/bulk-import', function () {
            return Inertia::render('admin/bulk-import');
        })->name('admin.bulk-import');
        Route::post('/admin/barang/bulk-import', [AdminController::class, 'bulkImport'])->name('admin.barang.bulkImport');
        Route::get('/admin/barang/bulk-import-template', [AdminController::class, 'downloadTemplate'])->name('admin.barang.bulkImportTemplate');

        // Kodefikasi Bulk Management Routes
        Route::get('/admin/kodefikasi/download-template', [AdminController::class, 'downloadKodefikasiTemplate'])->name('admin.kodefikasi.downloadTemplate');
        Route::post('/admin/kodefikasi/upload', [AdminController::class, 'uploadKodefikasi'])->name('admin.kodefikasi.upload');

        // Settings Routes
        Route::get('/admin/settings', function () {
            // Check if app is in maintenance mode
            $isMaintenanceMode = app()->isDownForMaintenance();

            return Inertia::render('admin/settings', [
                'appName' => config('app.name'),
                'appDescription' => config('app.description', 'Sistem Manajemen Persediaan Barang'),
                'isMaintenanceMode' => $isMaintenanceMode,
                'maintenanceMessage' => config('app.maintenance_message'),
            ]);
        })->name('admin.settings');
        Route::post('/admin/settings', [AdminController::class, 'saveSettings'])->name('admin.settings.save');

        // Database Management Routes
        Route::get('/admin/database', [AdminController::class, 'database'])->name('admin.database');
        Route::get('/admin/database/list-backups', [AdminController::class, 'listBackups'])->name('admin.database.list');
        Route::post('/admin/database/backup', [AdminController::class, 'backupDatabase'])->name('admin.database.backup');
        Route::post('/admin/database/restore', [AdminController::class, 'restoreDatabase'])->name('admin.database.restore');
        Route::get('/admin/database/download-backup', [AdminController::class, 'downloadBackup'])->name('admin.database.download');

        // System Logs Routes
        Route::get('/admin/logs', [AdminController::class, 'logs'])->name('admin.logs');

        // Analytics Routes
        Route::get('/admin/analytics', [AdminController::class, 'analytics'])->name('admin.analytics');
    });

    Route::middleware(['auth', 'role:Verifikator'])->group(function () {
        Route::get('/persediaan/verifikasi-tambah', [PersediaanController::class, 'verifikasiTambah'])->name('persediaan.verifikasi_tambah');
        Route::post('/persediaan/verifikasi/{id}', [PersediaanController::class, 'verifikasi'])->name('persediaan.verifikasi');
        Route::post('/persediaan/approve-revisi/{id}', [PersediaanController::class, 'setujuiRevisi'])->name('persediaan.approve_revisi');
        Route::post('/persediaan/reject-revisi/{id}', [PersediaanController::class, 'tolakRevisi'])->name('persediaan.reject_revisi');
        Route::post('/persediaan/reject-tambah/{id}', [PersediaanController::class, 'tolakTambah'])->name('persediaan.reject_tambah');
        Route::post('/persediaan/approve-tambah-stok', [PersediaanController::class, 'approveTambahStok'])->name('persediaan.approve_tambah_stok');
    });

    Route::middleware(['auth', 'role:Admin,Verifikator'])->group(function () {
        Route::get('/persediaan/master-kodefikasi', [KelolaBarangController::class, 'masterKodefikasi'])->name('persediaan.master-kodefikasi');
    });

    Route::middleware(['auth'])->group(function () {
        Route::post('/persediaan/upload-foto', [PersediaanController::class, 'uploadFoto'])->name('persediaan.upload_foto');
    });

    Route::middleware(['auth', 'role:Admin,Operator'])->group(function () {
        // Low Stock Report
        Route::get('/persediaan/low-stock-report', [PersediaanController::class, 'lowStockReport'])->name('persediaan.low-stock-report');
        Route::get('/persediaan/low-stock-export', [PersediaanController::class, 'exportLowStock'])->name('persediaan.low-stock-export');
        Route::get('/persediaan/monthly-stock-report', [PersediaanController::class, 'monthlyStockReport'])->name('persediaan.monthly-stock-report');
        Route::get('/persediaan/monthly-stock-export', [PersediaanController::class, 'exportMonthlyStock'])->name('persediaan.monthly-stock-export');

        // Low Stock Threshold Management
        Route::get('/persediaan/low-stock-thresholds', [PersediaanController::class, 'manageLowStockThresholds'])->name('persediaan.low-stock-thresholds');
        Route::post('/persediaan/low-stock-threshold/{id}', [PersediaanController::class, 'updateLowStockThreshold'])->name('persediaan.update-low-stock-threshold');
        Route::get('/persediaan/low-stock-template', [PersediaanController::class, 'exportLowStockTemplate'])->name('persediaan.export-low-stock-template');
        Route::post('/persediaan/import-low-stock-thresholds', [PersediaanController::class, 'importLowStockThresholds'])->name('persediaan.import-low-stock-thresholds');

        Route::get('/admin/create', [KelolaBarangController::class, 'create'])->name('persediaan.create');
        Route::post('/admin/persediaan/store', [KelolaBarangController::class, 'store'])->name('persediaan.store');
        Route::post('/admin/persediaan', [PersediaanController::class, 'updateDraftDitolak'])->name('persediaan.update_draft_ditolak');
        Route::post('/admin/persediaan/{id}/hapus-ditolak', [PersediaanController::class, 'hapusBarangDitolak'])->name('persediaan.delete_ditolak');
        Route::post('/persediaan/tambah-stok', [PersediaanController::class, 'tambahStok'])->name('persediaan.tambah_stok');
        Route::get('/barang/autocomplete', [PersediaanController::class, 'autocomplete'])->name('barang.autocomplete'); // routes/web.php
        Route::get('/barang/detail', [PersediaanController::class, 'detail'])->name('barang.detail');
        Route::get('/barang/exists', [PersediaanController::class, 'exists'])->name('barang.exists');
    });

    // Route update barang - accessible by Admin, Operator, Verifikator
    Route::middleware(['auth', 'role:Admin,Operator,Verifikator'])->group(function () {
        Route::post('/persediaan/{id}/update', [PersediaanController::class, 'updateBarang'])->name('persediaan.update_barang');
    });

    // Route kodefikasi barang - accessible by Admin, Operator, Verifikator
    Route::middleware(['auth', 'role:Admin,Operator,Verifikator'])->group(function () {
        Route::get('/kodefikasi/bid', [KelolaBarangController::class, 'getBid'])->name('kodefikasi.bid');
        Route::get('/kodefikasi/kel', [KelolaBarangController::class, 'getKel'])->name('kodefikasi.kel');
        Route::get('/kodefikasi/subkel', [KelolaBarangController::class, 'getSubKel'])->name('kodefikasi.subkel');
        Route::get('/kodefikasi/subsubkel', [KelolaBarangController::class, 'getSubSubKel'])->name('kodefikasi.subsubkel');
    });

    Route::middleware(['auth', 'role:Admin,Operator'])->group(function () {
        // Approval permintaan
        Route::post('/permintaan/{id}/approve', [FormPermintaanController::class, 'approve'])->name('permintaan.approve');
        // ...route lain...
    });

    Route::middleware(['auth', 'role:Operator'])->group(function () {
        Route::get('/usulan/pemeriksaan', [PersediaanController::class, 'usulanPemeriksaan'])->name('usulan.pemeriksaan');
        Route::post('/usulan/{id}/verifikasi', [PersediaanController::class, 'usulanVerifikasi'])->name('usulan.verifikasi');
        Route::post('/usulan/{id}/tolak', [PersediaanController::class, 'usulanTolak'])->name('usulan.reject');
        Route::get('/usulan/rekap/{userId}', [PersediaanController::class, 'rekapDetail'])->name('usulan.rekap.detail');
        Route::get('/usulan/detail/{userId}', [PersediaanController::class, 'detailUsulan'])->name('usulan.detail');
        Route::post('/permintaan/{id}/adjust', [FormPermintaanController::class, 'adjust'])->name('permintaan.adjust');
        Route::post('/permintaan/{id}/reject', [FormPermintaanController::class, 'tolakPermintaan'])->name('permintaan.tolak');
    });

    // ==================== ROUTES PENGADAAN BARANG DAN JASA ====================

    // Routes untuk Usulan Pengadaan
    Route::prefix('usulan-pengadaan')->name('usulan.pengadaan.')->group(function () {
        // Create route - User only (must be before wildcard routes)
        Route::middleware(['auth', 'role:User'])->group(function () {
            Route::get('/create', [\App\Http\Controllers\UsulanPengadaanController::class, 'create'])->name('create');
            Route::post('/', [\App\Http\Controllers\UsulanPengadaanController::class, 'store'])->name('store');
        });

        // View routes - accessible by all roles except Guest
        Route::middleware(['auth', 'role:Admin,User,PPK,Pejabat Pengadaan,Operator,Verifikator'])->group(function () {
            Route::get('/', [\App\Http\Controllers\UsulanPengadaanController::class, 'index'])->name('index');
            Route::get('/{usulan}', [\App\Http\Controllers\UsulanPengadaanController::class, 'show'])->name('show');
        });

        // Edit/Delete routes - User only
        Route::middleware(['auth', 'role:User'])->group(function () {
            Route::get('/{usulan}/edit', [\App\Http\Controllers\UsulanPengadaanController::class, 'edit'])->name('edit');
            Route::put('/{usulan}', [\App\Http\Controllers\UsulanPengadaanController::class, 'update'])->name('update');
            Route::post('/{usulan}/submit', [\App\Http\Controllers\UsulanPengadaanController::class, 'submit'])->name('submit');
            Route::delete('/{usulan}', [\App\Http\Controllers\UsulanPengadaanController::class, 'destroy'])->name('destroy');
        });
    });

    // Routes untuk PPK - Review Usulan dan Perencanaan
    Route::middleware(['auth', 'role:PPK,Admin'])->prefix('ppk')->name('ppk.')->group(function () {
        // Review Usulan
        Route::prefix('usulan')->name('usulan.')->group(function () {
            Route::get('/', [\App\Http\Controllers\PPK\PPKUsulanController::class, 'index'])->name('index');
            Route::get('/rekap/all', [\App\Http\Controllers\PPK\PPKUsulanController::class, 'rekap'])->name('rekap');
            Route::get('/{usulan}', [\App\Http\Controllers\PPK\PPKUsulanController::class, 'show'])->name('show');
            Route::post('/{usulan}/review', [\App\Http\Controllers\PPK\PPKUsulanController::class, 'review'])->name('review');
        });

        // Review Perencanaan
        Route::prefix('perencanaan')->name('perencanaan.')->group(function () {
            Route::get('/', [\App\Http\Controllers\PPK\PPKPerencanaanController::class, 'index'])->name('index');
            Route::get('/rekap/all', [\App\Http\Controllers\PPK\PPKPerencanaanController::class, 'rekap'])->name('rekap');
            Route::get('/{perencanaan}', [\App\Http\Controllers\PPK\PPKPerencanaanController::class, 'show'])->name('show');
            Route::post('/{perencanaan}/approve', [\App\Http\Controllers\PPK\PPKPerencanaanController::class, 'approve'])->name('approve');
            Route::post('/{perencanaan}/reject', [\App\Http\Controllers\PPK\PPKPerencanaanController::class, 'reject'])->name('reject');
        });
    });

    // Routes untuk Perencanaan Pengadaan - View: Admin, PPK, Pejabat Pengadaan
    Route::middleware(['auth', 'role:Admin,PPK,Pejabat Pengadaan'])->group(function () {
        Route::prefix('perencanaan-pengadaan')->name('perencanaan.pengadaan.')->group(function () {
            // View routes
            Route::get('/', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'index'])->name('index');
        });
    });

    // Perencanaan Pengadaan - Create/Edit/Delete routes - only for Admin and Pejabat Pengadaan
    Route::middleware(['auth', 'role:Admin,Pejabat Pengadaan'])->group(function () {
        Route::prefix('perencanaan-pengadaan')->name('perencanaan.pengadaan.')->group(function () {
            // Create route MUST come before wildcard {perencanaan}
            Route::get('/create', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'create'])->name('create');
            Route::post('/', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'store'])->name('store');
            Route::put('/{perencanaan}', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'update'])->name('update');
            Route::post('/{perencanaan}/submit', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'submit'])->name('submit');
            Route::post('/{perencanaan}/cancel', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'cancel'])->name('cancel');
            Route::post('/{perencanaan}/reopen', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'reopen'])->name('reopen');
            Route::delete('/{perencanaan}', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'destroy'])->name('destroy');
        });
    });

    // Show route AFTER create - wildcard must come last
    Route::middleware(['auth', 'role:Admin,PPK,Pejabat Pengadaan'])->group(function () {
        Route::get('/perencanaan-pengadaan/{perencanaan}', [\App\Http\Controllers\PerencanaanPengadaanController::class, 'show'])->name('perencanaan.pengadaan.show');
    });

    // Routes untuk Pelaksanaan Pengadaan - View: All roles, Manage: Role-specific
    Route::middleware(['auth', 'role:Admin,PPK,Pejabat Pengadaan'])->group(function () {
        Route::prefix('pelaksanaan-pengadaan')->name('pelaksanaan.pengadaan.')->group(function () {
            // List and create - Admin & Pejabat Pengadaan
            Route::get('/', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'index'])->name('index');
            Route::get('/create', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'create'])->name('create')->middleware('role:Admin,Pejabat Pengadaan');
            Route::post('/', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'store'])->name('store')->middleware('role:Admin,Pejabat Pengadaan');

            // Show route
            Route::get('/{pelaksanaan}', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'show'])->name('show');

            // Advance status - Admin, Pejabat Pengadaan, PPK (role checked per-transition in controller)
            Route::post('/{pelaksanaan}/advance', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'advanceStatus'])->name('advance')->middleware('role:Admin,Pejabat Pengadaan,PPK');

            // Pemilihan penyedia routes - Admin & Pejabat Pengadaan
            Route::middleware('role:Admin,Pejabat Pengadaan')->group(function () {
                // Init mode
                Route::post('/{pelaksanaan}/pemilihan/init', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'initPemilihan'])->name('pemilihan.init');
                // Advance tahap within pemilihan
                Route::post('/{pelaksanaan}/pemilihan/advance-tahap', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'advanceTahap'])->name('pemilihan.advance.tahap');
                // Calon penyedia CRUD
                Route::post('/{pelaksanaan}/calon-penyedia', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'storeCalonPenyedia'])->name('calon.store');
                Route::put('/{pelaksanaan}/calon-penyedia/{calon}', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'updateCalonPenyedia'])->name('calon.update');
                Route::delete('/{pelaksanaan}/calon-penyedia/{calon}', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'destroyCalonPenyedia'])->name('calon.destroy');
                // Penawaran harga (kompetitif mode)
                Route::post('/{pelaksanaan}/penawaran', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'storePenawaran'])->name('penawaran.store');
                // Evaluasi & penetapan (kompetitif mode)
                Route::post('/{pelaksanaan}/evaluasi', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'evaluasiPenawaran'])->name('evaluasi');
                Route::post('/{pelaksanaan}/tetapkan-penyedia', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'tetapkanPenyedia'])->name('tetapkan');
                // Harga negosiasi (tunggal mode)
                Route::post('/{pelaksanaan}/harga-negosiasi', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'setHargaNegosiasi'])->name('harga.negosiasi');
                // Harga negosiasi kompetitif (after evaluasi)
                Route::post('/{pelaksanaan}/negosiasi-kompetitif', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'storeNegosiasiKompetitif'])->name('negosiasi.kompetitif');
                // Technical Spec PDF
                Route::get('/{pelaksanaan}/technical-spec', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'downloadTechnicalSpec'])->name('technical.spec');
            });

            // PPK Handover routes
            Route::middleware('role:Admin,PPK')->group(function () {
                // Tally system
                Route::post('/items/{item}/tally', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'tallyItem'])->name('items.tally')->whereNumber('item');
                Route::post('/items/{item}/reset-tally', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'resetTally'])->name('items.reset.tally')->whereNumber('item');

                // Manual verification
                Route::post('/{pelaksanaan}/verify-manual', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'verifyManual'])->name('verify.manual');

                // Control sheet PDF
                Route::get('/{pelaksanaan}/control-sheet', [\App\Http\Controllers\PelaksanaanPengadaanController::class, 'downloadControlSheet'])->name('control.sheet');
            });
        });
    });

    // Routes untuk Transfer Stok - View & Create: Admin, Operator, Pejabat Pengadaan
    Route::middleware(['auth', 'role:Admin,Operator,Pejabat Pengadaan'])->group(function () {
        Route::prefix('transfer-stok')->name('transfer.stok.')->group(function () {
            // Create route first (before wildcard)
            Route::get('/create', [\App\Http\Controllers\TransferStokController::class, 'create'])->name('create');
            Route::post('/', [\App\Http\Controllers\TransferStokController::class, 'store'])->name('store');
            // View routes
            Route::get('/', [\App\Http\Controllers\TransferStokController::class, 'index'])->name('index');
            Route::get('/{transfer}', [\App\Http\Controllers\TransferStokController::class, 'show'])->name('show')->whereNumber('transfer');
            // Edit route
            Route::put('/{transfer}', [\App\Http\Controllers\TransferStokController::class, 'update'])->name('update')->whereNumber('transfer');
        });
    });

    // Routes untuk Verifikator - Verifikasi Transfer
    Route::middleware(['auth', 'role:Verifikator,Admin'])->group(function () {
        Route::prefix('verifikasi-transfer')->name('verifikasi.transfer.')->group(function () {
            Route::get('/', [\App\Http\Controllers\VerifikasiTransferController::class, 'index'])->name('index');
            Route::get('/rekap/all', [\App\Http\Controllers\VerifikasiTransferController::class, 'rekap'])->name('rekap');
            Route::get('/{transfer}', [\App\Http\Controllers\VerifikasiTransferController::class, 'show'])->name('show')->whereNumber('transfer');
            Route::post('/{transfer}/verify', [\App\Http\Controllers\VerifikasiTransferController::class, 'verify'])->name('verify')->whereNumber('transfer');
        });
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
