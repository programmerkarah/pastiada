<?php

namespace Tests\Feature;

use App\Models\PelaksanaanPengadaan;
use App\Models\PelaksanaanPengadaanItem;
use App\Models\PerencanaanPengadaan;
use App\Models\PerencanaanPengadaanItem;
use App\Models\Persediaan;
use App\Models\TransferStok;
use App\Models\TransferStokItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get('/dashboard')->assertRedirect('/login');
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $this->actingAs($user = User::factory()->create());

        $this->get('/dashboard')->assertOk();
    }

    public function test_dashboard_uses_current_procurement_schema_for_metrics(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $pemilihanPenyedia = $this->createPelaksanaan($user, 'pemilihan_penyedia', 1000);
        $serahTerima = $this->createPelaksanaan($user, 'serah_terima', 2000);
        $completed = $this->createPelaksanaan($user, 'completed', 3000);

        $pendingTransfer = TransferStok::query()->create([
            'pelaksanaan_pengadaan_id' => $pemilihanPenyedia->id,
            'created_by' => $user->id,
            'status' => 'pending',
        ]);

        $this->createTransferItem($user, $pemilihanPenyedia, $pendingTransfer);

        TransferStok::query()->create([
            'pelaksanaan_pengadaan_id' => $serahTerima->id,
            'created_by' => $user->id,
            'status' => 'verified',
        ]);

        TransferStok::query()->create([
            'pelaksanaan_pengadaan_id' => $completed->id,
            'created_by' => $user->id,
            'status' => 'rejected',
        ]);

        $response = $this->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->where('totalPelaksanaanPengadaan', 3)
            ->where('pelaksanaanVerifikasiDokumen', 1)
            ->where('pelaksanaanSerahTerima', 1)
            ->where('pelaksanaanSelesai', 1)
            ->where('totalTransferStok', 3)
            ->where('transferPending', 1)
            ->where('transferSelesai', 1)
            ->where('transferDitolak', 1)
            ->where('totalNilaiKontrak', 6000)
        );
    }

    private function createPelaksanaan(User $user, string $status, float $totalValue): PelaksanaanPengadaan
    {
        $perencanaan = PerencanaanPengadaan::query()->create([
            'created_by' => $user->id,
            'judul' => 'Perencanaan '.$status,
            'status' => 'approved',
            'approved_by' => $user->id,
            'approved_at' => now(),
            'total_estimated_value' => $totalValue,
        ]);

        return PelaksanaanPengadaan::query()->create([
            'perencanaan_pengadaan_id' => $perencanaan->id,
            'created_by' => $user->id,
            'status' => $status,
            'total_value' => $totalValue,
        ]);
    }

    private function createTransferItem(User $user, PelaksanaanPengadaan $pelaksanaan, TransferStok $transfer): void
    {
        $persediaan = Persediaan::query()->create([
            'kategori' => 'ATK',
            'merk' => 'Contoh',
            'kode_barang' => 'BRG-TEST',
            'kodefikasi_barang' => 'ATK.001',
            'satuan' => 'Pcs',
            'nama_barang' => 'Barang Uji Dashboard',
            'stok_barang' => 10,
            'stok_tersedia' => 10,
            'stok_booking' => 0,
            'created_by' => $user->id,
            'updated_by' => $user->id,
            'approved_by' => $user->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $perencanaanItem = PerencanaanPengadaanItem::query()->create([
            'perencanaan_pengadaan_id' => $pelaksanaan->perencanaan_pengadaan_id,
            'nama_barang' => 'Barang Uji Dashboard',
            'qty' => 2,
            'unit' => 'Pcs',
            'estimated_price' => 500,
            'total_estimated_price' => 1000,
        ]);

        $pelaksanaanItem = PelaksanaanPengadaanItem::query()->create([
            'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
            'perencanaan_pengadaan_item_id' => $perencanaanItem->id,
            'qty' => 2,
            'unit_price' => 500,
            'total_price' => 1000,
        ]);

        TransferStokItem::query()->create([
            'transfer_stok_id' => $transfer->id,
            'pelaksanaan_pengadaan_item_id' => $pelaksanaanItem->id,
            'persediaan_id' => $persediaan->id_barang,
            'nama_barang' => $persediaan->nama_barang,
            'merk' => $persediaan->merk,
            'jenis' => $persediaan->kategori,
            'qty' => 2,
            'unit' => $persediaan->satuan,
        ]);
    }
}
