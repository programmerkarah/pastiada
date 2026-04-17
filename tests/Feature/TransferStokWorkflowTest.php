<?php

namespace Tests\Feature;

use App\Models\PelaksanaanPengadaan;
use App\Models\PerencanaanPengadaan;
use App\Models\Persediaan;
use App\Models\Role;
use App\Models\TransferStok;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransferStokWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_verifikator_can_view_verified_transfer_detail_from_rekap(): void
    {
        [$pejabat, $operator, $verifikator] = $this->createWorkflowUsers();
        $pelaksanaan = $this->createCompletedPelaksanaan($pejabat);

        $existingPersediaan = Persediaan::query()->create([
            'kode_barang' => 'ATK-002',
            'kodefikasi_barang' => '1.02',
            'nama_barang' => 'Kertas F4',
            'merk' => 'PaperOne',
            'kategori' => 'ATK',
            'satuan' => 'rim',
            'stok_barang' => 10,
            'stok_tersedia' => 10,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'approved_by' => $operator->id,
            'approved_at' => now(),
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $this->actingAs($pejabat)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('transfer.stok.store'), [
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $transfer = TransferStok::query()->with('items')->firstOrFail();

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->put(route('transfer.stok.update', $transfer), [
                'keterangan' => 'Mapping untuk verifikasi',
                'submit_for_verification' => true,
                'items' => [
                    [
                        'pelaksanaan_pengadaan_item_id' => $transfer->items->first()->pelaksanaan_pengadaan_item_id,
                        'persediaan_id' => $existingPersediaan->id_barang,
                        'nama_barang' => $existingPersediaan->nama_barang,
                        'merk' => $existingPersediaan->merk,
                        'jenis' => $existingPersediaan->kategori,
                        'qty' => 3,
                        'unit' => 'rim',
                        'keterangan' => 'Mapping detail',
                    ],
                ],
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Verifikator'])
            ->post(route('verifikasi.transfer.verify', $transfer), [
                'action' => 'approve',
            ])
            ->assertRedirect(route('verifikasi.transfer.index'));

        $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Verifikator'])
            ->get(route('verifikasi.transfer.show', $transfer))
            ->assertOk();
    }

    public function test_role_middleware_auto_switches_to_allowed_user_role(): void
    {
        [$pejabat, $operator, $verifikator] = $this->createWorkflowUsers();
        $pelaksanaan = $this->createCompletedPelaksanaan($pejabat);

        $existingPersediaan = Persediaan::query()->create([
            'kode_barang' => 'ATK-003',
            'kodefikasi_barang' => '1.03',
            'nama_barang' => 'Map Folder',
            'merk' => 'Bantex',
            'kategori' => 'ATK',
            'satuan' => 'rim',
            'stok_barang' => 10,
            'stok_tersedia' => 10,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'approved_by' => $operator->id,
            'approved_at' => now(),
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $this->actingAs($pejabat)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('transfer.stok.store'), [
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $transfer = TransferStok::query()->firstOrFail();

        $transfer->load('items');

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->put(route('transfer.stok.update', $transfer), [
                'keterangan' => 'Submit untuk verifikasi',
                'submit_for_verification' => true,
                'items' => [
                    [
                        'pelaksanaan_pengadaan_item_id' => $transfer->items->first()->pelaksanaan_pengadaan_item_id,
                        'persediaan_id' => $existingPersediaan->id_barang,
                        'nama_barang' => $existingPersediaan->nama_barang,
                        'merk' => $existingPersediaan->merk,
                        'jenis' => $existingPersediaan->kategori,
                        'qty' => 2,
                        'unit' => 'rim',
                        'keterangan' => 'Tes switch role',
                    ],
                ],
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Operator'])
            ->get(route('verifikasi.transfer.show', $transfer))
            ->assertOk()
            ->assertSessionHas('active_role', 'Verifikator');
    }

    public function test_transfer_workflow_with_existing_persediaan_mapping_can_be_verified(): void
    {
        [$pejabat, $operator, $verifikator] = $this->createWorkflowUsers();
        $pelaksanaan = $this->createCompletedPelaksanaan($pejabat);

        $existingPersediaan = Persediaan::query()->create([
            'kode_barang' => 'ATK-001',
            'kodefikasi_barang' => '1.01',
            'nama_barang' => 'Kertas A4',
            'merk' => 'Sinar Dunia',
            'kategori' => 'ATK',
            'satuan' => 'rim',
            'stok_barang' => 10,
            'stok_tersedia' => 10,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'approved_by' => $operator->id,
            'approved_at' => now(),
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $this->actingAs($pejabat)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('transfer.stok.store'), [
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $transfer = TransferStok::query()->with('items')->firstOrFail();

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->put(route('transfer.stok.update', $transfer), [
                'keterangan' => 'Mapping ke barang existing',
                'submit_for_verification' => true,
                'items' => [
                    [
                        'pelaksanaan_pengadaan_item_id' => $transfer->items->first()->pelaksanaan_pengadaan_item_id,
                        'persediaan_id' => $existingPersediaan->id_barang,
                        'nama_barang' => $existingPersediaan->nama_barang,
                        'merk' => $existingPersediaan->merk,
                        'jenis' => $existingPersediaan->kategori,
                        'qty' => 5,
                        'unit' => 'rim',
                        'keterangan' => 'Tambahan stok pengadaan',
                    ],
                ],
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $transfer->refresh();
        $this->assertSame('pending', $transfer->status);
        $this->assertNotNull($transfer->submitted_at);

        $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Verifikator'])
            ->post(route('verifikasi.transfer.verify', $transfer), [
                'action' => 'approve',
                'catatan_verifikator' => 'Sudah sesuai',
            ])
            ->assertRedirect(route('verifikasi.transfer.index'));

        $transfer->refresh();
        $existingPersediaan->refresh();

        $this->assertSame('verified', $transfer->status);
        $this->assertSame(15, $existingPersediaan->stok_barang);
        $this->assertSame(15, $existingPersediaan->stok_tersedia);
    }

    public function test_transfer_workflow_can_create_new_persediaan_item_when_verified(): void
    {
        [$pejabat, $operator, $verifikator] = $this->createWorkflowUsers();
        $pelaksanaan = $this->createCompletedPelaksanaan($pejabat, 'Kursi Lipat', 'unit');

        $this->actingAs($pejabat)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('transfer.stok.store'), [
                'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $transfer = TransferStok::query()->with('items')->firstOrFail();

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->put(route('transfer.stok.update', $transfer), [
                'keterangan' => 'Barang baru hasil pengadaan',
                'submit_for_verification' => true,
                'items' => [
                    [
                        'pelaksanaan_pengadaan_item_id' => $transfer->items->first()->pelaksanaan_pengadaan_item_id,
                        'persediaan_id' => null,
                        'nama_barang' => 'Kursi Lipat',
                        'merk' => 'Olympic',
                        'jenis' => 'Furnitur',
                        'qty' => 5,
                        'unit' => 'unit',
                        'keterangan' => 'Hasil transfer pengadaan furnitur',
                    ],
                ],
            ])
            ->assertRedirect(route('transfer.stok.index'));

        $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Verifikator'])
            ->post(route('verifikasi.transfer.verify', $transfer), [
                'action' => 'approve',
            ])
            ->assertRedirect(route('verifikasi.transfer.index'));

        $this->assertDatabaseHas('stok_persediaan', [
            'nama_barang' => 'Kursi Lipat',
            'merk' => 'Olympic',
            'kategori' => 'Furnitur',
            'satuan' => 'unit',
            'stok_barang' => 5,
            'stok_tersedia' => 5,
            'flag_active' => 1,
        ]);
    }

    /**
     * @return array{0: User, 1: User, 2: User}
     */
    private function createWorkflowUsers(): array
    {
        $pejabatRole = Role::query()->firstOrCreate(['name' => 'Pejabat Pengadaan']);
        $operatorRole = Role::query()->firstOrCreate(['name' => 'Operator']);
        $verifikatorRole = Role::query()->firstOrCreate(['name' => 'Verifikator']);

        $pejabat = User::factory()->create();
        $pejabat->roles()->sync([$pejabatRole->id]);

        $operator = User::factory()->create();
        $operator->roles()->sync([$operatorRole->id]);

        $verifikator = User::factory()->create();
        $verifikator->roles()->sync([$verifikatorRole->id]);

        return [$pejabat, $operator, $verifikator];
    }

    private function createCompletedPelaksanaan(User $creator, string $namaBarang = 'Kertas A4', string $unit = 'rim'): PelaksanaanPengadaan
    {
        $perencanaan = PerencanaanPengadaan::query()->create([
            'created_by' => $creator->id,
            'judul' => 'Perencanaan Transfer Stok',
            'status' => 'approved',
        ]);

        $perencanaanItem = $perencanaan->items()->create([
            'nama_barang' => $namaBarang,
            'spesifikasi' => 'Spesifikasi kebutuhan',
            'qty' => 5,
            'unit' => $unit,
            'estimated_price' => 10000,
        ]);

        $pelaksanaan = PelaksanaanPengadaan::query()->create([
            'perencanaan_pengadaan_id' => $perencanaan->id,
            'created_by' => $creator->id,
            'status' => 'completed',
        ]);

        $pelaksanaan->items()->create([
            'perencanaan_pengadaan_item_id' => $perencanaanItem->id,
            'qty' => 5,
            'unit_price' => 10000,
            'qty_received' => 5,
            'is_verified' => true,
        ]);

        return $pelaksanaan;
    }
}
