<?php

namespace Tests\Feature\Persediaan;

use App\Models\FormPermintaan;
use App\Models\PermintaanItem;
use App\Models\Persediaan;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FormPermintaanRejectedActionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_hide_rejected_request_without_deleting_database_row(): void
    {
        $user = User::factory()->create();
        $this->attachRole($user, 'User');

        $permintaan = FormPermintaan::query()->create([
            'user_id' => $user->id,
            'nomor_surat' => 1,
            'bulan_nomor_surat' => '04',
            'tahun_nomor_surat' => '2026',
            'status' => 'Ditolak',
            'is_hidden_by_user' => false,
        ]);

        $encodedId = base64_encode(json_encode(['id' => $permintaan->id]));

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'User'])
            ->post(route('permintaan.hide', $encodedId));

        $response->assertRedirect(route('permintaan.index'));

        $this->assertDatabaseHas('form_permintaan', [
            'id' => $permintaan->id,
            'status' => 'Ditolak',
            'is_hidden_by_user' => 1,
        ]);
    }

    public function test_admin_can_hide_rejected_request_without_deleting_database_row(): void
    {
        $owner = User::factory()->create();
        $this->attachRole($owner, 'User');

        $admin = User::factory()->create();
        $this->attachRole($admin, 'Admin');

        $permintaan = FormPermintaan::query()->create([
            'user_id' => $owner->id,
            'nomor_surat' => 11,
            'bulan_nomor_surat' => '04',
            'tahun_nomor_surat' => '2026',
            'status' => 'Ditolak',
            'is_hidden_by_user' => false,
        ]);

        $encodedId = base64_encode(json_encode(['id' => $permintaan->id]));

        $response = $this->actingAs($admin)
            ->withSession(['active_role' => 'Admin'])
            ->post(route('permintaan.hide', $encodedId));

        $response->assertRedirect(route('permintaan.index'));

        $this->assertDatabaseHas('form_permintaan', [
            'id' => $permintaan->id,
            'status' => 'Ditolak',
            'is_hidden_by_user' => 1,
        ]);
    }

    public function test_hidden_rejected_request_is_not_returned_in_user_index_payload(): void
    {
        $user = User::factory()->create();
        $this->attachRole($user, 'User');

        $visiblePermintaan = FormPermintaan::query()->create([
            'user_id' => $user->id,
            'nomor_surat' => 1,
            'bulan_nomor_surat' => '04',
            'tahun_nomor_surat' => '2026',
            'status' => 'Ditolak',
            'is_hidden_by_user' => false,
        ]);

        $hiddenPermintaan = FormPermintaan::query()->create([
            'user_id' => $user->id,
            'nomor_surat' => 2,
            'bulan_nomor_surat' => '04',
            'tahun_nomor_surat' => '2026',
            'status' => 'Ditolak',
            'is_hidden_by_user' => true,
        ]);

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'User'])
            ->get(route('permintaan.index'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('persediaan/daftar-permintaan')
            ->where('request', function ($encodedRequest) use ($visiblePermintaan, $hiddenPermintaan) {
                $decoded = json_decode(base64_decode($encodedRequest), true);
                $ids = collect($decoded)->pluck('id');

                return $ids->contains($visiblePermintaan->id) && ! $ids->contains($hiddenPermintaan->id);
            })
        );
    }

    public function test_user_can_resubmit_rejected_request_by_updating_existing_form(): void
    {
        $user = User::factory()->create();
        $this->attachRole($user, 'User');

        $barang = Persediaan::query()->create([
            'kodefikasi_barang' => 'ATK.001',
            'kode_barang' => 'BRG-001',
            'nama_barang' => 'Kertas HVS',
            'merk' => 'Sidu',
            'kategori' => 'ATK',
            'satuan' => 'Rim',
            'stok_barang' => 10,
            'stok_tersedia' => 10,
            'stok_booking' => 0,
            'created_by' => $user->id,
            'updated_by' => $user->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $permintaan = FormPermintaan::query()->create([
            'user_id' => $user->id,
            'nomor_surat' => 3,
            'bulan_nomor_surat' => '04',
            'tahun_nomor_surat' => '2026',
            'status' => 'Ditolak',
        ]);

        PermintaanItem::query()->create([
            'form_permintaan_id' => $permintaan->id,
            'id_barang' => $barang->id_barang,
            'jumlah_booking' => 1,
        ]);

        $payload = base64_encode(json_encode([
            'status' => 'Submit',
            'items' => [
                [
                    'nama_barang' => 'Kertas HVS',
                    'merk' => 'Sidu',
                    'jumlah_booking' => 2,
                ],
            ],
        ]));

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'User'])
            ->put(route('permintaan.update', $permintaan->id), [
                'data' => $payload,
            ]);

        $response->assertRedirect(route('permintaan.index'));

        $this->assertDatabaseHas('form_permintaan', [
            'id' => $permintaan->id,
            'status' => 'Submit',
        ]);

        $this->assertDatabaseHas('permintaan_items', [
            'form_permintaan_id' => $permintaan->id,
            'id_barang' => $barang->id_barang,
            'jumlah_booking' => 2,
        ]);

        $this->assertDatabaseHas('stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'stok_booking' => 2,
            'stok_tersedia' => 8,
        ]);
    }

    public function test_admin_can_delete_draft_request(): void
    {
        $owner = User::factory()->create();
        $this->attachRole($owner, 'User');

        $admin = User::factory()->create();
        $this->attachRole($admin, 'Admin');

        $permintaan = FormPermintaan::query()->create([
            'user_id' => $owner->id,
            'nomor_surat' => 20,
            'bulan_nomor_surat' => '04',
            'tahun_nomor_surat' => '2026',
            'status' => 'Draft',
        ]);

        $encodedId = base64_encode(json_encode(['id' => $permintaan->id]));

        $response = $this->actingAs($admin)
            ->withSession(['active_role' => 'Admin'])
            ->delete(route('permintaan.destroy', $encodedId));

        $response->assertRedirect(route('permintaan.index'));

        $this->assertDatabaseMissing('form_permintaan', [
            'id' => $permintaan->id,
        ]);
    }

    private function attachRole(User $user, string $roleName): void
    {
        $role = Role::query()->where('name', $roleName)->firstOrFail();
        $user->roles()->syncWithoutDetaching([$role->id]);
    }
}
