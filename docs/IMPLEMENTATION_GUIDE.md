# Implementation Guide - Sistem Pengadaan

## Status Implementasi

### ✅ Completed
1. **Database Schema** - All tables created via migrations
2. **Roles Setup** - PPK, Pejabat Pengadaan added to roles table  
3. **Base Models** - All 8 models created

### 🚧 In Progress
4. **Model Relationships** - UsulanPengadaan completed, others pending

### ⏳ Pending
5. Controllers & Form Requests
6. Routes
7. React Pages
8. Navigation Updates
9. Seeders

---

## Models Implementation Guide

### Pattern untuk Semua Models

Setiap model harus memiliki:
1. `$table` - Nama tabel
2. `$fillable` - Kolom yang mass assignable
3. `casts()` - Type casting untuk timestamps, enums, dll
4. Relationships - belongsTo, hasMany, dll
5. Helper methods - isDraft(), isApproved(), dll
6. Action methods - submit(), approve(), reject(), dll

### Completed: UsulanPengadaan.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsulanPengadaan extends Model
{
    protected $table = 'usulan_pengadaan';

    protected $fillable = [
        'user_id',
        'judul',
        'keterangan',
        'status',
        'submitted_at',
        'reviewed_by',
        'reviewed_at',
        'catatan_reviewer',
    ];

    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    // Relationships
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(UsulanPengadaanItem::class);
    }

    // Helper methods
    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isSubmitted(): bool
    {
        return $this->status === 'submitted';
    }

    public function isReviewed(): bool
    {
        return $this->status === 'reviewed';
    }

    // Action methods
    public function submit(): bool
    {
        if (!$this->isDraft()) {
            return false;
        }

        return $this->update([
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);
    }

    public function markAsReviewed(User $reviewer, ?string $catatan = null): bool
    {
        if (!$this->isSubmitted()) {
            return false;
        }

        return $this->update([
            'status' => 'reviewed',
            'reviewed_by' => $reviewer->id,
            'reviewed_at' => now(),
            'catatan_reviewer' => $catatan,
        ]);
    }
}
```

### Template: UsulanPengadaanItem.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsulanPengadaanItem extends Model
{
    protected $table = 'usulan_pengadaan_items';

    protected $fillable = [
        'usulan_pengadaan_id',
        'nama_barang',
        'spesifikasi',
        'qty_requested',
        'qty_approved',
        'unit',
        'estimated_price',
        'status',
        'catatan_ppk',
    ];

    protected function casts(): array
    {
        return [
            'qty_requested' => 'integer',
            'qty_approved' => 'integer',
            'estimated_price' => 'decimal:2',
        ];
    }

    public function usulanPengadaan(): BelongsTo
    {
        return $this->belongsTo(UsulanPengadaan::class);
    }

    public function perencanaanItems(): HasMany
    {
        return $this->hasMany(PerencanaanPengadaanItem::class);
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isPartial(): bool
    {
        return $this->status === 'partial';
    }

    public function approve(?int $qty = null, ?string $catatan = null): bool
    {
        $approved_qty = $qty ?? $this->qty_requested;
        
        return $this->update([
            'qty_approved' => $approved_qty,
            'status' => $approved_qty >= $this->qty_requested ? 'approved' : 'partial',
            'catatan_ppk' => $catatan,
        ]);
    }

    public function reject(?string $catatan = null): bool
    {
        return $this->update([
            'qty_approved' => 0,
            'status' => 'rejected',
            'catatan_ppk' => $catatan,
        ]);
    }
}
```

### Template: PerencanaanPengadaan.php

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PerencanaanPengadaan extends Model
{
    protected $table = 'perencanaan_pengadaan';

    protected $fillable = [
        'created_by',
        'judul',
        'deskripsi',
        'status',
        'approved_by',
        'approved_at',
        'catatan_ppk',
        'total_estimated_value',
    ];

    protected function casts(): array
    {
        return [
            'approved_at' => 'datetime',
            'total_estimated_value' => 'decimal:2',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PerencanaanPengadaanItem::class);
    }

    public function pelaksanaan(): HasOne
    {
        return $this->hasOne(PelaksanaanPengadaan::class);
    }

    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isSubmitted(): bool
    {
        return $this->status === 'submitted';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function submit(): bool
    {
        if (!$this->isDraft()) {
            return false;
        }

        return $this->update(['status' => 'submitted']);
    }

    public function approve(User $approver, ?string $catatan = null): bool
    {
        if (!$this->isSubmitted()) {
            return false;
        }

        return $this->update([
            'status' => 'approved',
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'catatan_ppk' => $catatan,
        ]);
    }

    public function reject(User $approver, ?string $catatan = null): bool
    {
        if (!$this->isSubmitted()) {
            return false;
        }

        return $this->update([
            'status' => 'rejected',
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'catatan_ppk' => $catatan,
        ]);
    }

    public function calculateTotal(): void
    {
        $total = $this->items()->sum('total_estimated_price');
        $this->update(['total_estimated_value' => $total]);
    }
}
```

---

## Controllers Implementation Guide

### Pattern untuk Controllers

1. Use Form Requests untuk validation
2. Use transactions untuk multi-table operations
3. Return Inertia responses dengan proper props
4. Include authorization checks

### Example: UsulanPengadaanController.php

```php
<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUsulanPengadaanRequest;
use App\Http\Requests\UpdateUsulanPengadaanRequest;
use App\Models\UsulanPengadaan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class UsulanPengadaanController extends Controller
{
    public function index(): Response
    {
        $usulan = UsulanPengadaan::with(['items', 'reviewer'])
            ->where('user_id', auth()->id())
            ->latest()
            ->paginate(10);

        return Inertia::render('Usulan/Index', [
            'usulan' => $usulan,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Usulan/Create');
    }

    public function store(StoreUsulanPengadaanRequest $request)
    {
        DB::transaction(function () use ($request) {
            $usulan = UsulanPengadaan::create([
                'user_id' => auth()->id(),
                'judul' => $request->judul,
                'keterangan' => $request->keterangan,
                'status' => 'draft',
            ]);

            foreach ($request->items as $item) {
                $usulan->items()->create($item);
            }
        });

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil disimpan sebagai draft');
    }

    public function show(UsulanPengadaan $usulan): Response
    {
        // Authorization check
        if ($usulan->user_id !== auth()->id()) {
            abort(403);
        }

        $usulan->load(['items', 'reviewer']);

        return Inertia::render('Usulan/Show', [
            'usulan' => $usulan,
        ]);
    }

    public function update(UpdateUsulanPengadaanRequest $request, UsulanPengadaan $usulan)
    {
        // Can only update draft
        if (!$usulan->isDraft()) {
            return back()->with('error', 'Hanya usulan draft yang dapat diubah');
        }

        // Authorization check
        if ($usulan->user_id !== auth()->id()) {
            abort(403);
        }

        DB::transaction(function () use ($request, $usulan) {
            $usulan->update([
                'judul' => $request->judul,
                'keterangan' => $request->keterangan,
            ]);

            // Delete existing items and recreate
            $usulan->items()->delete();
            foreach ($request->items as $item) {
                $usulan->items()->create($item);
            }
        });

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil diperbarui');
    }

    public function submit(UsulanPengadaan $usulan)
    {
        // Authorization check
        if ($usulan->user_id !== auth()->id()) {
            abort(403);
        }

        if (!$usulan->submit()) {
            return back()->with('error', 'Usulan tidak dapat diajukan');
        }

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil diajukan');
    }
}
```

### Example: PPKUsulanController.php

```php
<?php

namespace App\Http\Controllers\PPK;

use App\Http\Controllers\Controller;
use App\Http\Requests\ReviewUsulanRequest;
use App\Models\UsulanPengadaan;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PPKUsulanController extends Controller
{
    public function index(): Response
    {
        $usulan = UsulanPengadaan::with(['user', 'items'])
            ->where('status', 'submitted')
            ->orWhere('status', 'reviewed')
            ->latest()
            ->paginate(10);

        return Inertia::render('PPK/Usulan/Index', [
            'usulan' => $usulan,
        ]);
    }

    public function show(UsulanPengadaan $usulan): Response
    {
        $usulan->load(['user', 'items', 'reviewer']);

        return Inertia::render('PPK/Usulan/Review', [
            'usulan' => $usulan,
        ]);
    }

    public function review(ReviewUsulanRequest $request, UsulanPengadaan $usulan)
    {
        DB::transaction(function () use ($request, $usulan) {
            // Update each item status
            foreach ($request->items as $itemData) {
                $item = $usulan->items()->find($itemData['id']);
                
                if ($itemData['action'] === 'approve') {
                    $item->approve(
                        $itemData['qty_approved'] ?? null,
                        $itemData['catatan_ppk'] ?? null
                    );
                } elseif ($itemData['action'] === 'reject') {
                    $item->reject($itemData['catatan_ppk'] ?? null);
                }
            }

            // Mark usulan as reviewed
            $usulan->markAsReviewed(
                auth()->user(),
                $request->catatan_reviewer
            );
        });

        return redirect()->route('ppk.usulan.index')
            ->with('success', 'Usulan berhasil direview');
    }
}
```

---

## Form Requests Implementation Guide

### Example: StoreUsulanPengadaanRequest.php

```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUsulanPengadaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Add proper authorization if needed
    }

    public function rules(): array
    {
        return [
            'judul' => 'required|string|max:255',
            'keterangan' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.nama_barang' => 'required|string|max:255',
            'items.*.spesifikasi' => 'nullable|string',
            'items.*.qty_requested' => 'required|integer|min:1',
            'items.*.unit' => 'required|string|max:50',
            'items.*.estimated_price' => 'nullable|numeric|min:0',
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul usulan harus diisi',
            'items.required' => 'Minimal harus ada 1 item barang',
            'items.min' => 'Minimal harus ada 1 item barang',
            'items.*.nama_barang.required' => 'Nama barang harus diisi',
            'items.*.qty_requested.required' => 'Jumlah barang harus diisi',
            'items.*.qty_requested.min' => 'Jumlah minimal 1',
            'items.*.unit.required' => 'Satuan harus diisi',
        ];
    }
}
```

---

## Routes Implementation Guide

### web.php additions

```php
use App\Http\Controllers\UsulanPengadaanController;
use App\Http\Controllers\PPK\PPKUsulanController;
use App\Http\Controllers\PPK\PPKPerencanaanController;
use App\Http\Controllers\PengadaanController;
use App\Http\Controllers\TransferStokController;
use App\Http\Controllers\VerifikasiTransferController;

Route::middleware(['auth', 'verified'])->group(function () {
    
    // Usulan Pengadaan (User)
    Route::prefix('usulan/pengadaan')->name('usulan.pengadaan.')->group(function () {
        Route::get('/', [UsulanPengadaanController::class, 'index'])->name('index');
        Route::get('/create', [UsulanPengadaanController::class, 'create'])->name('create');
        Route::post('/', [UsulanPengadaanController::class, 'store'])->name('store');
        Route::get('/{usulan}', [UsulanPengadaanController::class, 'show'])->name('show');
        Route::put('/{usulan}', [UsulanPengadaanController::class, 'update'])->name('update');
        Route::post('/{usulan}/submit', [UsulanPengadaanController::class, 'submit'])->name('submit');
    });
    
    // PPK - Review Usulan
    Route::middleware(['role:PPK,Admin'])->prefix('ppk/usulan')->name('ppk.usulan.')->group(function () {
        Route::get('/', [PPKUsulanController::class, 'index'])->name('index');
        Route::get('/{usulan}', [PPKUsulanController::class, 'show'])->name('show');
        Route::post('/{usulan}/review', [PPKUsulanController::class, 'review'])->name('review');
    });
    
    // PPK - Review Perencanaan
    Route::middleware(['role:PPK,Admin'])->prefix('ppk/perencanaan')->name('ppk.perencanaan.')->group(function () {
        Route::get('/', [PPKPerencanaanController::class, 'index'])->name('index');
        Route::get('/{perencanaan}', [PPKPerencanaanController::class, 'show'])->name('show');
        Route::post('/{perencanaan}/approve', [PPKPerencanaanController::class, 'approve'])->name('approve');
        Route::post('/{perencanaan}/reject', [PPKPerencanaanController::class, 'reject'])->name('reject');
    });
    
    // Pejabat Pengadaan
    Route::middleware(['role:Pejabat Pengadaan,Admin'])->prefix('pengadaan')->name('pengadaan.')->group(function () {
        // Perencanaan
        Route::get('/perencanaan', [PengadaanController::class, 'indexPerencanaan'])->name('perencanaan.index');
        Route::get('/perencanaan/create', [PengadaanController::class, 'createPerencanaan'])->name('perencanaan.create');
        Route::post('/perencanaan', [PengadaanController::class, 'storePerencanaan'])->name('perencanaan.store');
        Route::get('/perencanaan/{perencanaan}', [PengadaanController::class, 'showPerencanaan'])->name('perencanaan.show');
        Route::put('/perencanaan/{perencanaan}', [PengadaanController::class, 'updatePerencanaan'])->name('perencanaan.update');
        Route::post('/perencanaan/{perencanaan}/submit', [PengadaanController::class, 'submitPerencanaan'])->name('perencanaan.submit');
        
         // Pelaksanaan
        Route::get('/pelaksanaan', [PengadaanController::class, 'indexPelaksanaan'])->name('pelaksanaan.index');
        Route::get('/pelaksanaan/create', [PengadaanController::class, 'createPelaksanaan'])->name('pelaksanaan.create');
        Route::post('/pelaksanaan', [PengadaanController::class, 'storePelaksanaan'])->name('pelaksanaan.store');
        Route::get('/pelaksanaan/{pelaksanaan}', [PengadaanController::class, 'showPelaksanaan'])->name('pelaksanaan.show');
        Route::put('/pelaksanaan/{pelaksanaan}', [PengadaanController::class, 'updatePelaksanaan'])->name('pelaksanaan.update');
        Route::post('/pelaksanaan/{pelaksanaan}/advance', [PengadaanController::class, 'advanceStatus'])->name('pelaksanaan.advance');
    });
    
    // Transfer Stok (Operator & Admin)
    Route::middleware(['role:Operator,Admin'])->prefix('transfer')->name('transfer.')->group(function () {
        Route::get('/', [TransferStokController::class, 'index'])->name('index');
        Route::get('/create', [TransferStokController::class, 'create'])->name('create');
        Route::post('/', [TransferStokController::class, 'store'])->name('store');
        Route::get('/{transfer}', [TransferStokController::class, 'show'])->name('show');
        Route::put('/{transfer}', [TransferStokController::class, 'update'])->name('update');
    });
    
    // Verifikasi Transfer (Verifikator)
    Route::middleware(['role:Verifikator,Admin'])->prefix('verifikasi')->name('verifikasi.')->group(function () {
        Route::get('/', [VerifikasiTransferController::class, 'index'])->name('index');
        Route::get('/{transfer}', [VerifikasiTransferController::class, 'show'])->name('show');
        Route::post('/{transfer}/approve', [VerifikasiTransferController::class, 'approve'])->name('approve');
        Route::post('/{transfer}/reject', [VerifikasiTransferController::class, 'reject'])->name('reject');
    });
});
```

NOTE: Anda perlu membuat middleware `role` untuk role-based access control.

---

## Next Implementation Steps

1. **Finish Models** - Complete remaining 7 models dengan relationships
2. **Create Form Requests** - Minimal 10 form requests untuk validation
3. **Create Controllers** - Minimal 6 controllers untuk semua fitur
4. **Update Routes** - Add all routes dengan middleware
5. **Create React Pages** - Minimal 12 pages untuk semua flows
6. **Update Navigation** - Add menu untuk role baru
7. **Create Seeders** - Sample data untuk testing
8. **Create Tests** - Feature tests untuk happy path

## Estimated Time
- Models completion: 2 hours
- Controllers & Requests: 4-5 hours
- Routes & Middleware: 1 hour
- React Pages: 8-10 hours
- Navigation: 1 hour
- Seeders: 2 hours
- Tests: 4-5 hours

**Total: 22-26 hours** untuk complete implementation
