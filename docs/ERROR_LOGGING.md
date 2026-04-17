# Error Logging System

## Overview
Sistem ini secara otomatis mencatat error database, validation error, dan aktivitas import ke Activity Log dengan **bahasa yang mudah dipahami oleh admin non-developer** untuk memudahkan admin menindaklanjuti masalah yang terjadi.

## Fitur

### 1. Database Error Logging (Bahasa Sederhana)
Semua error database (QueryException) akan otomatis tercatat dengan **pesan yang mudah dipahami dan spesifik**:

**Error yang disederhanakan**:
- ❌ **"Kolom 'username' tidak boleh kosong - harap periksa data yang diinput"** - field wajib diisi
- ❌ **"Data yang dimasukkan sudah ada (duplikat pada: users_email_unique)"** - duplicate entry
- ❌ **"Data tidak dapat dihapus karena masih digunakan oleh data lain"** - foreign key constraint
- ❌ **"Tabel 'nama_tabel' tidak ditemukan di database"** - table tidak ada
- ❌ **"Data pada 'kolom_nama' terlalu panjang - kurangi jumlah karakter"** - data too long
- ❌ **"Kolom 'email' wajib diisi dan tidak boleh kosong"** - cannot be null
- ❌ **"Terjadi kesalahan saat menyimpan data ke database"** - error lainnya

**Keuntungan**:
- Admin langsung tahu field/kolom mana yang bermasalah
- Tidak perlu memahami error code teknis (SQLSTATE, etc)
- Solusi sudah tersirat dalam pesan error

Detail teknis tetap disimpan di metadata untuk developer.

**Lokasi**: `bootstrap/app.php` - Exception Handler

### 2. Import Action Logging
Semua aktivitas import akan tercatat dengan detail yang jelas:

**Import Threshold Barang**:
- ✅ "Mengatur batas stok rendah untuk 25 barang melalui import Excel"
- Status: success/warning

**Import Barang Baru**:
- ✅ "Menambahkan 15 barang melalui import Excel"
- ⚠️ "Menambahkan 10 barang (3 gagal disimpan) melalui import Excel"
- ❌ "Gagal melakukan import barang: [error message]"

**Metadata yang tersimpan**:
```json
{
    "total_success": 15,
    "total_failed": 0,
    "failed_items": [],
    "total_processed": 15
}
```

### 3. Validation Error Logging (User-Friendly)
Form requests yang extend `BaseFormRequest` akan mencatat validasi yang gagal dengan **error spesifik yang terjadi**:

**Format pesan** (menampilkan kesalahan aktual):
- ⚠️ **"Form 'Tambah Barang' tidak valid: Nama barang wajib diisi, Stok harus berupa angka positif, Satuan wajib dipilih"**
- ⚠️ **"Form 'Buat Permintaan' tidak valid: Jumlah harus lebih dari 0, Tanggal wajib diisi"**
- ⚠️ **"Form 'Pengaturan Sistem' tidak valid: Email tidak valid, Password minimal 8 karakter, dan 2 kesalahan lainnya"** (jika >3 error)

**Keuntungan**:
- User langsung tahu kesalahan apa yang terjadi
- Tidak perlu membuka detail metadata
- Maksimal 3 error ditampilkan untuk menjaga pesan tetap ringkas
- Jika lebih dari 3 error, akan menampilkan "...dan X kesalahan lainnya"

**Informasi yang tercatat**:
- Pesan error spesifik untuk setiap field
- Input data yang dikirim (kecuali password)
- Route dan URL yang diakses

**Form names yang sudah dikonfigurasi**:
- `persediaan.store` → "Tambah Barang"
- `persediaan.tambah_stok` → "Tambah Stok"
- `permintaan.store` → "Buat Permintaan"
- `usulan.store` → "Buat Usulan"
- `admin.settings.save` → "Pengaturan Sistem"

### 4. Server Error Logging
HTTP errors dengan status code >= 500:
- ❌ "Terjadi kesalahan pada server (Kode: 500)"

## Cara Menggunakan

### Import Actions - Sudah Otomatis!
Kedua fungsi import sudah otomatis mencatat aktivitas:

✅ **Import Threshold** ([PersediaanController.php](../app/Http/Controllers/Persediaan/PersediaanController.php) - `importLowStockThresholds()`)
✅ **Import Barang Baru** ([AdminController.php](../app/Http/Controllers/Admin/AdminController.php) - `bulkImport()`)

Tidak perlu konfigurasi tambahan!

### Menambahkan Validation Logging ke Form Request Baru

1. Buat Form Request dengan artisan:
```bash
php artisan make:request MyFormRequest
```

2. Extend dari `BaseFormRequest`:
```php
<?php

namespace App\Http\Requests;

class MyFormRequest extends BaseFormRequest  // <-- Gunakan BaseFormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nama' => 'required|min:3',
            'email' => 'required|email',
        ];
    }
}
```

3. **Optional**: Tambahkan nama yang user-friendly di `BaseFormRequest.php`:
```php
$friendlyNames = [
    'my-route.store' => 'Nama Form yang Mudah Dibaca',
    // ... tambahkan di sini
];
```

### Melihat Error Logs

Error logs dapat dilihat di halaman **System Log** (menu Admin):

**Filter berdasarkan**:
- **Type**:
  - `database` - kesalahan database
  - `validation` - error validasi form
  - `persediaan` - aktivitas import & persediaan
  - `error` - kesalahan sistem
- **Status**:
  - `error` - critical errors (merah)
  - `warning` - warnings (kuning)
  - `success` - berhasil (hijau)

## Metadata yang Tersimpan

### Database Error
```json
{
    "sql": "SELECT * FROM table",
    "bindings": [],
    "code": "42S02",
    "file": "path/to/file.php",
    "line": 123,
    "original_message": "Technical error message..."
}
```

### Import Action
```json
{
    "total_success": 15,
    "total_failed": 3,
    "failed_items": ["Item A", "Item B"],
    "total_processed": 18
}
```

### Validation Error
```json
{
    "errors": {
        "nama": ["Nama barang wajib diisi."]
    },
    "input": {
        "nama": "",
        "stok": 10
    },
    "route": "persediaan.store",
    "url": "http://localhost/persediaan/store",
    "form_request": "StoreStokRequest"
}
```

## Contoh Log yang Tercatat

### Import Threshold Barang

**Berhasil**:
```
Action: Import Threshold Barang
Type: persediaan
Description: Mengatur batas stok rendah untuk 25 barang melalui import Excel
Status: success ✅
```

### Import Barang Baru

**Berhasil Semua**:
```
Action: Import Barang Baru
Type: persediaan
Description: Menambahkan 15 barang melalui import Excel
Status: success ✅
```

**Berhasil Sebagian**:
```
Action: Import Barang Baru
Type: persediaan
Description: Menambahkan 10 barang (3 gagal disimpan) melalui import Excel
Status: warning ⚠️
Metadata: 
  - total_success: 10
  - total_failed: 3
  - failed_items: ["Barang A", "Barang B", "Barang C"]
```

**Gagal Total**:
```
Action: Kesalahan Import Barang
Type: persediaan
Description: Gagal melakukan import barang: File format invalid
Status: error ❌
```

### Database Error
```
Action: Kesalahan Database
Type: database
Description: Kolom 'username' tidak boleh kosong - harap periksa data yang diinput
Status: error ❌
```

**Contoh lainnya**:
```
Tabel 'manajemenpersediaan.table_barang' tidak ditemukan di database
Data yang dimasukkan sudah ada (duplikat pada: users_email_unique)
Data pada 'keterangan' terlalu panjang - kurangi jumlah karakter
```

### Validation Error
```
Action: Kesalahan Validasi Form
Type: validation
Description: Form 'Tambah Barang' tidak valid: Nama barang wajib diisi, Stok harus berupa angka positif, Satuan wajib dipilih
Status: warning ⚠️
Metadata:
  - errors: {"nama_barang": ["Nama barang wajib diisi"], "stok_tersedia": ["Stok harus berupa angka positif"], ...}
```

**Dengan banyak error (>3)**:
```
Description: Form 'Buat Permintaan' tidak valid: Nama pemohon wajib diisi, Barang wajib dipilih, Jumlah harus lebih dari 0, dan 2 kesalahan lainnya
```

## Best Practices

1. **Review System Log secara berkala**:
   - Cek log setiap hari
   - Filter by status "error" untuk masalah urgent
   - Filter by type "persediaan" untuk aktivitas import

2. **Untuk Admin Non-Developer**:
   - Pesan error sudah disederhanakan
   - Fokus pada kolom "Description" untuk memahami masalah
   - Metadata dapat diabaikan (untuk developer)

3. **Troubleshooting Import**:
   - Jika import gagal sebagian, cek metadata untuk daftar item yang gagal
   - Total processed = total_success + total_failed
   - Status "warning" = sebagian berhasil, perlu review

4. **Kapan Menghubungi Developer**:
   - Status "error" pada type "database"
   - Import terus gagal dengan error yang sama
   - Validation error yang tidak jelas penyebabnya

## Technical Details

**Implementation Files**:
- `bootstrap/app.php` - Exception handlers dengan simplified messages
- `app/Http/Requests/BaseFormRequest.php` - Base class untuk form requests
- `app/Http/Controllers/Persediaan/PersediaanController.php` - Import threshold logging
- `app/Http/Controllers/Admin/AdminController.php` - Import barang logging
- `app/Models/ActivityLog.php` - Model untuk menyimpan logs

**Database Table**: `activity_logs`
- Action: user-friendly action name (Bahasa Indonesia)
- Type: kategori log (database, validation, persediaan, error)
- Description: pesan yang mudah dipahami
- Status: success/warning/error
- Metadata: detail teknis (JSON)

**Performance Impact**: Minimal
- Logging async, tidak blocking user
- Hanya critical events yang dicatat
- Metadata efisien dengan JSON storage
