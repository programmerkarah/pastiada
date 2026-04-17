# Sistem Pengadaan Barang dan Jasa

## Overview
Sistem pengadaan barang dan jasa yang telah diimplementasikan mencakup 6 tahapan utama dengan role-based access control.

## Roles yang Terlibat
1. **User** - Dapat mengajukan usulan pengadaan barang
2. **PPK (Pejabat Pembuat Komitmen)** - Memeriksa dan menyetujui usulan serta perencanaan
3. **Pejabat Pengadaan** - Membuat perencanaan dan melaksanakan pengadaan
4. **Operator** - Mengelola transfer barang ke stok persediaan
5. **Verifikator** - Memverifikasi transfer barang yang dilakukan operator
6. **Admin** - Dapat melakukan semua tahapan dengan auto-verification

## Database Schema

### 1. Usulan Pengadaan (`usulan_pengadaan`)
Tabel utama untuk usulan pengadaan oleh user.

**Columns:**
- `id` - Primary key
- `user_id` - Foreign key ke users
- `judul` - Judul usulan
- `keterangan` - Keterangan usulan (nullable)
- `status` - enum: draft, submitted, reviewed
- `submitted_at` - Timestamp pengajuan (nullable)
- `reviewed_by` - Foreign key ke users (PPK) (nullable)
- `reviewed_at` - Timestamp review (nullable)
- `catatan_reviewer` - Catatan dari PPK (nullable)
- `created_at`, `updated_at`

**Status Flow:**
- `draft` → User can edit and save
- `submitted` → Ready for PPK review (read-only for user)
- `reviewed` → PPK has reviewed

### 2. Usulan Pengadaan Items (`usulan_pengadaan_items`)
Item-item dalam usulan pengadaan.

**Columns:**
- `id` - Primary key
- `usulan_pengadaan_id` - Foreign key ke usulan_pengadaan
- `nama_barang` - Nama barang
- `spesifikasi` - Spesifikasi barang (nullable)
- `qty_requested` - Jumlah yang diminta
- `qty_approved` - Jumlah yang disetujui oleh PPK (nullable)
- `unit` - Satuan
- `estimated_price` - Estimasi harga (nullable)
- `status` - enum: pending, approved, rejected, partial
- `catatan_ppk` - Catatan dari PPK (nullable)
- `created_at`, `updated_at`

**Status:**
- `pending` - Belum direview
- `approved` - Disetujui penuh (qty_approved = qty_requested)
- `rejected` - Ditolak
- `partial` - Disetujui sebagian (qty_approved < qty_requested)

### 3. Perencanaan Pengadaan (`perencanaan_pengadaan`)
Rencana pengadaan yang dibuat oleh Peja bat Pengadaan.

**Columns:**
- `id` - Primary key
- `created_by` - Foreign key ke users (Pejabat Pengadaan)
- `judul` - Judul perencanaan
- `deskripsi` - Deskripsi (nullable)
- `status` - enum: draft, submitted, approved, rejected
- `approved_by` - Foreign key ke users (PPK) (nullable)
- `approved_at` - Timestamp approve (nullable)
- `catatan_ppk` - Catatan dari PPK (nullable)
- `total_estimated_value` - Total estimasi nilai
- `created_at`, `updated_at`

### 4. Perencanaan Pengadaan Items (`perencanaan_pengadaan_items`)
Item dalam perencanaan pengadaan.

**Columns:**
- `id` - Primary key
- `perencanaan_pengadaan_id` - Foreign key ke perencanaan_pengadaan
- `usulan_pengadaan_item_id` - Foreign key ke usulan_pengadaan_items (nullable, untuk tracking)
- `nama_barang` - Nama barang
- `spesifikasi` - Spesifikasi (nullable)
- `qty` - Jumlah
- `unit` - Satuan
- `estimated_price` - Estimasi harga per unit
- `total_estimated_price` - Total estimasi (qty * estimated_price)
- `created_at`, `updated_at`

### 5. Pelaksanaan Pengadaan (`pelaksanaan_pengadaan`)
Pelaksanaan pengadaan dengan tracking tahapan.

**Columns:**
- `id` - Primary key
- `perencanaan_pengadaan_id` - Foreign key ke perencanaan_pengadaan
- `created_by` - Foreign key ke users (Pejabat Pengadaan)
- `approved_by` - Foreign key ke users (PPK) (nullable)
- `status` - enum: perencanaan, pemilihan_penyedia, serah_terima, completed
- `penyedia_name` - Nama penyedia (nullable)
- `contract_number` - Nomor kontrak (nullable)
- `contract_date` - Tanggal kontrak (nullable)
- `received_date` - Tanggal serah terima (nullable)
- `total_value` - Total nilai kontrak
- `keterangan` - Keterangan (nullable)
- `created_at`, `updated_at`

**Status Flow:**
- `perencanaan` → Initial planning
- `pemilihan_penyedia` → Provider selection process
- `serah_terima` → Goods receipt
- `completed` → Ready for transfer to stock

### 6. Pelaksanaan Pengadaan Items (`pelaksanaan_pengadaan_items`)
Item dalam pelaksanaan pengadaan dengan harga actual.

**Columns:**
- `id` - Primary key
- `pelaksanaan_pengadaan_id` - Foreign key ke pelaksanaan_pengadaan
- `perencanaan_pengadaan_item_id` - Foreign key ke perencanaan_pengadaan_items
- `qty` - Jumlah actual
- `unit_price` - Harga per unit actual
- `total_price` - Total harga (qty * unit_price)
- `created_at`, `updated_at`

### 7. Transfer Stok (`transfer_stok`)
Transfer barang hasil pengadaan ke stok persediaan.

**Columns:**
- `id` - Primary key
- `pelaksanaan_pengadaan_id` - Foreign key ke pelaksanaan_pengadaan
- `created_by` - Foreign key ke users (Operator/Admin)
- `verified_by` - Foreign key ke users (Verifikator) (nullable)
- `status` - enum: pending, verified, rejected
- `verified_at` - Timestamp verifikasi (nullable)
- `catatan_verifikator` - Catatan verifikator (nullable)
- `is_auto_verified` - Boolean, true jika dibuat oleh Admin
- `created_at`, `updated_at`

**Special Rules:**
- If created by **Admin**: status automatically `verified`, `is_auto_verified` = true
- If created by **Operator**: status `pending`, needs Verifikator approval

### 8. Transfer Stok Items (`transfer_stok_items`)
Detail item transfer dengan mapping ke stok persediaan.

**Columns:**
- `id` - Primary key
- `transfer_stok_id` - Foreign key ke transfer_stok
- `pelaksanaan_pengadaan_item_id` - Foreign key ke pelaksanaan_pengadaan_items
- `persediaan_id` - Foreign key ke stok_persediaan.id_barang (nullable)
- `nama_barang` - Nama barang
- `merk` - Merk barang (nullable)
- `jenis` - Jenis barang (nullable)
- `qty` - Jumlah
- `unit` - Satuan
- `keterangan` - Keterangan (nullable)
- `created_at`, `updated_at`

**Flow:**
- If `persediaan_id` is NULL → New item, create new entry in stok_persediaan
- If `persediaan_id` is NOT NULL → Add to existing stock

## Workflow Diagram

```
1. USER creates USULAN PENGADAAN (draft/submitted)
   ↓
2. PPK reviews USULAN PENGADAAN → approve/reject items
   ↓
3. PEJABAT PENGADAAN creates PERENCANAAN PENGADAAN
   - Can select from approved usulan items
   - Can add manual items
   - Submit to PPK for approval
   ↓
4. PPK approves PERENCANAAN PENGADAAN
   ↓
5. PEJABAT PENGADAAN creates PELAKSANAAN PENGADAAN
   - perencanaan → pemilihan_penyedia → serah_terima → completed
   ↓
6. OPERATOR/ADMIN creates TRANSFER STOK
   - Map items to existing stok_persediaan OR create new
   - If ADMIN: auto-verified
   - If OPERATOR: pending verification
   ↓
7. (If Operator) VERIFIKATOR verifies TRANSFER STOK
   ↓
8. Update stok_persediaan.stok_barang
```

## Routes Structure

### Usulan Pengadaan (User)
- `GET /usulan/pengadaan` - List user's proposals
- `GET /usulan/pengadaan/create` - Create new proposal
- `POST /usulan/pengadaan` - Store new proposal
- `GET /usulan/pengadaan/{id}` - View proposal detail
- `PUT /usulan/pengadaan/{id}` - Update (only draft status)
- `POST /usulan/pengadaan/{id}/submit` - Submit proposal
- `GET /usulan/rekap` - View user's submitted proposals

### Usulan Pengadaan (PPK)
- `GET /ppk/usulan` - List all submitted proposals
- `GET /ppk/usulan/{id}` - Review proposal
- `POST /ppk/usulan/{id}/review` - Review and approve/reject items

### Perencanaan Pengadaan (Pejabat Pengadaan)
- `GET /pengadaan/perencanaan` - List all plans
- `GET /pengadaan/perencanaan/create` - Create new plan
- `POST /pengadaan/perencanaan` - Store new plan
- `GET /pengadaan/perencanaan/{id}` - View plan
- `PUT /pengadaan/perencanaan/{id}` - Update plan
- `POST /pengadaan/perencanaan/{id}/submit` - Submit to PPK

### Perencanaan Pengadaan (PPK)
- `GET /ppk/perencanaan` - List all submitted plans
- `GET /ppk/perencanaan/{id}` - Review plan
- `POST /ppk/perencanaan/{id}/approve` - Approve/reject plan

### Pelaksanaan Pengadaan (Pejabat Pengadaan & PPK)
- `GET /pengadaan/pelaksanaan` - List all executions
- `GET /pengadaan/pelaksanaan/create` - Create new execution
- `POST /pengadaan/pelaksanaan` - Store new execution
- `GET /pengadaan/pelaksanaan/{id}` - View execution
- `PUT /pengadaan/pelaksanaan/{id}` - Update execution
- `POST /pengadaan/pelaksanaan/{id}/advance` - Advance status

### Transfer Stok (Operator/Admin)
- `GET /transfer/create` - Create transfer from completed procurement
- `POST /transfer` - Store transfer
- `GET /transfer/{id}` - View transfer
- `PUT /transfer/{id}` - Update transfer (only pending)

### Transfer Stok (Verifikator)
- `GET /transfer/verify` - List pending transfers
- `GET /transfer/{id}/verify` - Review transfer
- `POST /transfer/{id}/verify` - Approve/reject transfer

## Next Steps untuk Development

### Priority 1 - Core Functionality
1. ✅ Database migrations
2. ✅ Models (in progress)
3. **Controllers** untuk setiap role & tahapan
4. **Form Requests** untuk validasi
5. **Routes** sesuai struktur di atas

### Priority 2 - Frontend
6. **React Pages** - Usulan Pengadaan (User)
7. **React Pages** - Review Usulan (PPK)  
8. **React Pages** - Perencanaan (Pejabat Pengadaan)
9. **React Pages** - Review Perencanaan (PPK)
10. **React Pages** - Pelaksanaan (Pejabat Pengadaan & PPK)
11. **React Pages** - Transfer Stok (Operator/Admin)
12. **React Pages** - Verifikasi Transfer (Verifikator)

### Priority 3 - Additional Features
13. **Notifications** - Email/system notifications untuk setiap tahapan
14. **Reports** - Laporan pengadaan per periode
15. **Dashboard** - Dashboard untuk setiap role
16. **Tests** - Unit dan feature tests

## Implementation Guidelines

### Model Relationships Example

```php
// UsulanPengadaan.php
public function user(): BelongsTo
{
    return $this->belongsTo(User::class);
}

public function items(): HasMany
{
    return $this->hasMany(UsulanPengadaanItem::class);
}

public function reviewer(): BelongsTo
{
    return $this->belongsTo(User::class, 'reviewed_by');
}
```

### Form Request Validation Example

```php
// StoreUsulanPengadaanRequest.php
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
```

### Controller Example

```php
// UsulanPengadaanController.php
public function store(StoreUsulanPengadaanRequest $request)
{
    $usulan = UsulanPengadaan::create([
        'user_id' => auth()->id(),
        'judul' => $request->judul,
        'keterangan' => $request->keterangan,
        'status' => 'draft',
    ]);

    foreach ($request->items as $item) {
        $usulan->items()->create($item);
    }

    return redirect()->route('usulan.pengadaan.index')
        ->with('success', 'Usulan berhasil disimpan sebagai draft');
}
```

## Notes
- Semua table telah dibuat dengan migrations
- Foreign keys sudah diatur dengan casc adeOnDelete/nullOnDelete
- Enum status untuk tracking workflow
- Timestamps untuk audit trail
- Support untuk draft system (save before submit)
