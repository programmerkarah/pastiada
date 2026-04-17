<?php

namespace Tests\Feature;

use App\Models\PerencanaanPengadaan;
use App\Models\Role;
use App\Models\User;
use App\Models\UsulanPengadaan;
use App\Models\UsulanPengadaanItem;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PerencanaanPengadaanMergeTest extends TestCase
{
    use RefreshDatabase;

    public function test_pejabat_pengadaan_can_merge_multiple_usulan_items_into_one_perencanaan_row(): void
    {
        $user = $this->createPejabatPengadaanUser();
        $firstSourceItem = $this->createApprovedUsulanItem($user, [
            'nama_barang' => 'Kertas A4',
            'qty_requested' => 4,
            'qty_approved' => 3,
            'unit' => 'rim',
            'estimated_price' => 10000,
        ]);
        $secondSourceItem = $this->createApprovedUsulanItem($user, [
            'nama_barang' => 'Kertas F4',
            'qty_requested' => 5,
            'qty_approved' => 5,
            'unit' => 'rim',
            'estimated_price' => 12000,
        ]);

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('perencanaan.pengadaan.store'), [
                'judul' => 'Perencanaan ATK',
                'deskripsi' => 'Gabungan item kertas',
                'items' => [
                    [
                        'usulan_pengadaan_item_id' => $firstSourceItem->id,
                        'source_usulan_pengadaan_item_ids' => [$firstSourceItem->id, $secondSourceItem->id],
                        'nama_barang' => 'Kertas Cetak Campuran',
                        'spesifikasi' => 'Gabungan kebutuhan kertas A4 dan F4',
                        'qty' => 999,
                        'unit' => 'rim',
                        'estimated_price' => 15000,
                    ],
                ],
            ]);

        $response->assertRedirect(route('perencanaan.pengadaan.index'));

        $perencanaan = PerencanaanPengadaan::query()->with('items.sourceUsulanItems')->firstOrFail();
        $item = $perencanaan->items->sole();

        $this->assertSame('Kertas Cetak Campuran', $item->nama_barang);
        $this->assertSame('Gabungan kebutuhan kertas A4 dan F4', $item->spesifikasi);
        $this->assertSame(8, $item->qty);
        $this->assertSame('rim', $item->unit);
        $this->assertSame('15000.00', $item->estimated_price);
        $this->assertSame('120000.00', $item->total_estimated_price);
        $this->assertEqualsCanonicalizing(
            [$firstSourceItem->id, $secondSourceItem->id],
            $item->sourceUsulanItems->pluck('id')->all(),
        );

        $this->assertDatabaseHas('perencanaan_pengadaan_item_sources', [
            'perencanaan_pengadaan_item_id' => $item->id,
            'usulan_pengadaan_item_id' => $firstSourceItem->id,
        ]);
        $this->assertDatabaseHas('perencanaan_pengadaan_item_sources', [
            'perencanaan_pengadaan_item_id' => $item->id,
            'usulan_pengadaan_item_id' => $secondSourceItem->id,
        ]);
        $this->assertDatabaseHas('perencanaan_pengadaan', [
            'id' => $perencanaan->id,
            'total_estimated_value' => '120000.00',
        ]);
    }

    public function test_merge_is_rejected_when_selected_usulan_units_do_not_match(): void
    {
        $user = $this->createPejabatPengadaanUser();
        $firstSourceItem = $this->createApprovedUsulanItem($user, ['unit' => 'buah']);
        $secondSourceItem = $this->createApprovedUsulanItem($user, ['unit' => 'pak']);

        $response = $this->from(route('perencanaan.pengadaan.create'))
            ->actingAs($user)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('perencanaan.pengadaan.store'), [
                'judul' => 'Perencanaan Barang Campur',
                'items' => [
                    [
                        'usulan_pengadaan_item_id' => $firstSourceItem->id,
                        'source_usulan_pengadaan_item_ids' => [$firstSourceItem->id, $secondSourceItem->id],
                        'nama_barang' => 'Barang Campur',
                        'spesifikasi' => 'Percobaan merge beda satuan',
                        'qty' => 2,
                        'unit' => 'buah',
                        'estimated_price' => 1000,
                    ],
                ],
            ]);

        $response->assertRedirect(route('perencanaan.pengadaan.create'));
        $response->assertSessionHasErrors(['items.0.source_usulan_pengadaan_item_ids']);
        $this->assertDatabaseCount('perencanaan_pengadaan', 0);
    }

    public function test_source_usulan_item_cannot_be_reused_in_another_perencanaan(): void
    {
        $user = $this->createPejabatPengadaanUser();
        $usedSourceItem = $this->createApprovedUsulanItem($user, ['unit' => 'buah', 'qty_approved' => 2]);
        $anotherSourceItem = $this->createApprovedUsulanItem($user, ['unit' => 'buah', 'qty_approved' => 3]);

        $existingPerencanaan = PerencanaanPengadaan::query()->create([
            'created_by' => $user->id,
            'judul' => 'Perencanaan Lama',
            'deskripsi' => null,
            'status' => 'draft',
        ]);

        $existingItem = $existingPerencanaan->items()->create([
            'usulan_pengadaan_item_id' => $usedSourceItem->id,
            'nama_barang' => $usedSourceItem->nama_barang,
            'spesifikasi' => $usedSourceItem->spesifikasi,
            'qty' => 2,
            'unit' => 'buah',
            'estimated_price' => 5000,
        ]);
        $existingItem->sourceUsulanItems()->sync([$usedSourceItem->id]);
        $existingPerencanaan->calculateTotal();

        $response = $this->from(route('perencanaan.pengadaan.create'))
            ->actingAs($user)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->post(route('perencanaan.pengadaan.store'), [
                'judul' => 'Perencanaan Baru',
                'items' => [
                    [
                        'usulan_pengadaan_item_id' => $usedSourceItem->id,
                        'source_usulan_pengadaan_item_ids' => [$usedSourceItem->id, $anotherSourceItem->id],
                        'nama_barang' => 'Gabungan Tidak Valid',
                        'spesifikasi' => 'Memakai item yang sudah terpakai',
                        'qty' => 5,
                        'unit' => 'buah',
                        'estimated_price' => 7500,
                    ],
                ],
            ]);

        $response->assertRedirect(route('perencanaan.pengadaan.create'));
        $response->assertSessionHasErrors(['items.0.source_usulan_pengadaan_item_ids']);
        $this->assertDatabaseCount('perencanaan_pengadaan', 1);
    }

    public function test_update_perencanaan_allows_manual_item_without_source_ids(): void
    {
        $user = $this->createPejabatPengadaanUser();
        $sourceItem = $this->createApprovedUsulanItem($user, [
            'nama_barang' => 'Kertas A4',
            'qty_requested' => 2,
            'qty_approved' => 2,
            'unit' => 'rim',
            'estimated_price' => 10000,
        ]);

        $perencanaan = PerencanaanPengadaan::query()->create([
            'created_by' => $user->id,
            'judul' => 'Perencanaan Lama',
            'deskripsi' => null,
            'status' => 'draft',
        ]);

        $existingItem = $perencanaan->items()->create([
            'usulan_pengadaan_item_id' => $sourceItem->id,
            'nama_barang' => $sourceItem->nama_barang,
            'spesifikasi' => $sourceItem->spesifikasi,
            'qty' => 2,
            'unit' => 'rim',
            'estimated_price' => 10000,
        ]);
        $existingItem->sourceUsulanItems()->sync([$sourceItem->id]);

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'Pejabat Pengadaan'])
            ->put(route('perencanaan.pengadaan.update', $perencanaan), [
                'judul' => 'Perencanaan Diperbarui',
                'deskripsi' => 'Tambah item manual',
                'items' => [
                    [
                        'usulan_pengadaan_item_id' => $sourceItem->id,
                        'source_usulan_pengadaan_item_ids' => [$sourceItem->id],
                        'nama_barang' => $sourceItem->nama_barang,
                        'spesifikasi' => $sourceItem->spesifikasi,
                        'qty' => 2,
                        'unit' => 'rim',
                        'estimated_price' => 10000,
                    ],
                    [
                        'nama_barang' => 'Map Arsip',
                        'spesifikasi' => 'Map folio cepat',
                        'qty' => 3,
                        'unit' => 'pak',
                        'estimated_price' => 25000,
                        'source_usulan_pengadaan_item_ids' => [],
                    ],
                ],
            ]);

        $response->assertRedirect(route('perencanaan.pengadaan.show', $perencanaan));
        $response->assertSessionHasNoErrors();

        $updatedPerencanaan = $perencanaan->fresh()->load('items.sourceUsulanItems');

        $this->assertSame('Perencanaan Diperbarui', $updatedPerencanaan->judul);
        $this->assertCount(2, $updatedPerencanaan->items);
        $this->assertDatabaseHas('perencanaan_pengadaan_items', [
            'perencanaan_pengadaan_id' => $updatedPerencanaan->id,
            'nama_barang' => 'Map Arsip',
            'qty' => 3,
            'unit' => 'pak',
            'estimated_price' => '25000.00',
        ]);
    }

    protected function createPejabatPengadaanUser(): User
    {
        $role = Role::query()->firstOrCreate(['name' => 'Pejabat Pengadaan']);
        $user = User::factory()->create();
        $user->roles()->sync([$role->id]);

        return $user;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    protected function createApprovedUsulanItem(User $user, array $attributes = []): UsulanPengadaanItem
    {
        $usulan = UsulanPengadaan::query()->create([
            'user_id' => $user->id,
            'judul' => $attributes['judul'] ?? 'Usulan Pengadaan',
            'keterangan' => $attributes['keterangan'] ?? null,
            'status' => $attributes['usulan_status'] ?? 'reviewed',
        ]);

        return $usulan->items()->create([
            'nama_barang' => $attributes['nama_barang'] ?? 'Barang Uji',
            'spesifikasi' => $attributes['spesifikasi'] ?? 'Spesifikasi uji',
            'qty_requested' => $attributes['qty_requested'] ?? 2,
            'qty_approved' => $attributes['qty_approved'] ?? 2,
            'unit' => $attributes['unit'] ?? 'buah',
            'estimated_price' => $attributes['estimated_price'] ?? 5000,
            'status' => $attributes['status'] ?? 'approved',
        ]);
    }
}
