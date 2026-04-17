# Maintenance Mode Management

Sistem ini dilengkapi dengan halaman UI untuk mengelola maintenance mode dengan mudah dan aman.

## 🔑 Konfigurasi

Tambahkan ke file `.env`:

```env
MAINTENANCE_BYPASS_SECRET=Jembaran2kali
MAINTENANCE_BYPASS_SESSION_KEY=maintenanceIsOver
MAINTENANCE_BYPASS_START_KEY=maintenanceIsStarting
```

**⚠️ PENTING:** Ganti semua secret key dengan nilai yang lebih kuat untuk production!

## 🌐 Halaman UI

### 1. Bypass Maintenance Mode
**URL:** http://localhost:8000/bypass

- Masukkan kunci: `Jembaran2kali`
- Akses sementara ke sistem saat maintenance aktif
- Session tersimpan untuk navigasi selanjutnya
- **Sistem tetap dalam maintenance mode untuk user lain**

![Bypass Page](docs/bypass.png)

### 2. Aktifkan Kembali Layanan
**URL:** http://localhost:8000/up

- Masukkan kunci: `maintenanceIsOver`
- Sistem keluar dari maintenance mode sepenuhnya
- **Layanan kembali normal untuk semua user**

![Up Page](docs/up.png)

### 3. Masuk Maintenance Mode
**URL:** http://localhost:8000/mt

- Masukkan kunci: `maintenanceIsStarting`
- Opsional: tambahkan pesan informasi untuk ditampilkan ke user
- **Sistem masuk maintenance mode**

![Down Page](docs/down.png)

## 🔧 Alternatif: URL Parameter

Anda juga dapat menggunakan parameter URL langsung:

```bash
# Bypass
http://localhost:8000?bypass=Jembaran2kali

# Aktifkan kembali
http://localhost:8000?up=maintenanceIsOver

# Maintenance mode
http://localhost:8000?mt=maintenanceIsStarting
```

## 🛡️ Keamanan

- ✅ Semua routes maintenance dilindungi dengan secret key
- ✅ Admin (role_id = 4) otomatis bypass maintenance mode setelah login
- ✅ Routes `/login`, `/register`, `/password/*` dikecualikan dari maintenance check
- ✅ Session bypass otomatis dihapus saat maintenance mode dinonaktifkan

## 📝 Catatan

- Halaman UI menggunakan Inertia.js + React dengan desain modern
- Formulir menggunakan validasi Laravel
- Pesan error dan success ditampilkan dengan jelas
- Dark mode support

## 🚀 Command Artisan (Alternatif)

Anda tetap dapat menggunakan command artisan:

```bash
# Aktifkan maintenance mode
php artisan down

# Nonaktifkan maintenance mode
php artisan up
```
