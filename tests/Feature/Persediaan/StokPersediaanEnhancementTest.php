<?php

namespace Tests\Feature\Persediaan;

use App\Models\ActivityLog;
use App\Models\DraftStokPersediaan;
use App\Models\FormPermintaan;
use App\Models\PelaksanaanPengadaan;
use App\Models\PerencanaanPengadaan;
use App\Models\PermintaanItem;
use App\Models\Persediaan;
use App\Models\Role;
use App\Models\TransferStok;
use App\Models\User;
use App\Notifications\BarangBaru;
use App\Notifications\BarangDiverifikasi;
use App\Notifications\BarangMetadataEdit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class StokPersediaanEnhancementTest extends TestCase
{
    use RefreshDatabase;

    public function test_operator_edit_creates_revision_draft(): void
    {
        Notification::fake();

        $operator = User::factory()->create(['username' => 'operator1']);
        $verifikator = User::factory()->create(['username' => 'verifikator1']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();
        $operator->roles()->attach($operatorRole);
        $verifikator->roles()->attach($verifikatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.01',
            'kode_barang' => 'BRG-001',
            'nama_barang' => 'Kertas A4',
            'merk' => 'Sinar Dunia',
            'kategori' => 'ATK',
            'satuan' => 'Rim',
            'stok_barang' => 100,
            'stok_tersedia' => 100,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $response = $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->post(route('persediaan.update_barang', ['id' => $barang->id_barang]), [
                'nama_barang' => 'Kertas A4 Premium',
                'merk' => 'Sinar Dunia',
                'kategori' => 'ATK',
                'satuan' => 'Rim',
                'stok_barang' => 120,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'nama_barang' => 'Kertas A4',
            'flag_revisi' => 1,
        ]);

        $this->assertDatabaseHas('draft_stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'nama_barang' => 'Kertas A4 Premium',
            'jumlah_barang' => 120,
            'status_draft' => 1,
        ]);

        Notification::assertSentTo($verifikator, BarangMetadataEdit::class);
    }

    public function test_admin_edit_updates_barang_directly(): void
    {
        $admin = User::factory()->create(['username' => 'admin1']);
        $adminRole = Role::query()->where('name', 'Admin')->firstOrFail();
        $admin->roles()->attach($adminRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.02',
            'kode_barang' => 'BRG-002',
            'nama_barang' => 'Pulpen',
            'merk' => 'Pilot',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'stok_barang' => 50,
            'stok_tersedia' => 45,
            'stok_booking' => 5,
            'created_by' => $admin->id,
            'updated_by' => $admin->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $response = $this->actingAs($admin)
            ->withSession(['active_role' => 'Admin'])
            ->post(route('persediaan.update_barang', ['id' => $barang->id_barang]), [
                'nama_barang' => 'Pulpen Gel',
                'merk' => 'Pilot',
                'kategori' => 'ATK',
                'satuan' => 'Box',
                'stok_barang' => 80,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'nama_barang' => 'Pulpen Gel',
            'satuan' => 'Box',
            'stok_barang' => 80,
            'stok_tersedia' => 75,
            'flag_revisi' => 0,
        ]);

        $this->assertDatabaseMissing('draft_stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'status_draft' => 1,
        ]);
    }

    public function test_operator_can_submit_new_revision_after_admin_updates_same_item(): void
    {
        Notification::fake();

        $admin = User::factory()->create(['username' => 'admin-clear-draft']);
        $operator = User::factory()->create(['username' => 'operator-after-admin']);
        $verifikator = User::factory()->create(['username' => 'verifikator-after-admin']);

        $adminRole = Role::query()->where('name', 'Admin')->firstOrFail();
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();

        $admin->roles()->attach($adminRole);
        $operator->roles()->attach($operatorRole);
        $verifikator->roles()->attach($verifikatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.07',
            'kode_barang' => 'BRG-007',
            'nama_barang' => 'Ordner',
            'merk' => 'Bantex',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'stok_barang' => 40,
            'stok_tersedia' => 40,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 1,
            'flag_ditolak' => 0,
        ]);

        DraftStokPersediaan::create([
            'id_barang' => $barang->id_barang,
            'nama_barang' => 'Ordner Pending',
            'merk' => 'Bantex',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'jumlah_barang' => 45,
            'created_by' => $operator->id,
            'approved_by' => null,
            'status_draft' => 1,
        ]);

        $this->actingAs($admin)
            ->withSession(['active_role' => 'Admin'])
            ->post(route('persediaan.update_barang', ['id' => $barang->id_barang]), [
                'nama_barang' => 'Ordner Admin Update',
                'merk' => 'Bantex',
                'kategori' => 'ATK',
                'satuan' => 'Pcs',
                'stok_barang' => 50,
            ])
            ->assertRedirect();

        $this->assertDatabaseMissing('draft_stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'status_draft' => 1,
        ]);

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->post(route('persediaan.update_barang', ['id' => $barang->id_barang]), [
                'nama_barang' => 'Ordner Operator Revisi',
                'merk' => 'Bantex',
                'kategori' => 'ATK',
                'satuan' => 'Pcs',
                'stok_barang' => 55,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('draft_stok_persediaan', [
            'id_barang' => $barang->id_barang,
            'nama_barang' => 'Ordner Operator Revisi',
            'status_draft' => 1,
        ]);

        Notification::assertSentTo($verifikator, BarangMetadataEdit::class);
    }

    public function test_verifikator_can_open_master_kodefikasi_page(): void
    {
        $verifikator = User::factory()->create(['username' => 'verifikator1']);
        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();
        $verifikator->roles()->attach($verifikatorRole);

        DB::table('persediaan_bid')->insert([
            'kdgol' => 1,
            'kdbid' => '01',
            'nmbid' => 'Alat Tulis',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('persediaan_kel')->insert([
            'kdgol' => 1,
            'kdbid' => '01',
            'kdkel' => '02',
            'nmkel' => 'Kertas',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('persediaan_subkel')->insert([
            'kdgol' => 1,
            'kdbid' => '01',
            'kdkel' => '02',
            'kdsubkel' => '003',
            'nmsubkel' => 'HVS',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('persediaan_subsubkel')->insert([
            'kdgol' => 1,
            'kdbid' => '01',
            'kdkel' => '02',
            'kdsubkel' => '003',
            'kdsubsubkel' => '004',
            'nmsubsubkel' => 'A4 75gr',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Verifikator'])
            ->get(route('persediaan.master-kodefikasi'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('persediaan/MasterKodefikasiBarang')
            ->where('summary.total_bidang', 1)
            ->where('summary.total_kelompok', 1)
            ->where('summary.total_subkelompok', 1)
            ->where('summary.total_subsubkelompok', 1)
            ->where('bidang.0.kdbid', '01')
            ->where('kelompok.0.nmkel', 'Kertas')
            ->where('subkelompok.0.nmsubkel', 'HVS')
            ->where('subsubkelompok.0.nmsubsubkel', 'A4 75gr')
        );
    }

    public function test_admin_cannot_open_master_kodefikasi_page(): void
    {
        $admin = User::factory()->create(['username' => 'admin-master']);
        $adminRole = Role::query()->where('name', 'Admin')->firstOrFail();
        $admin->roles()->attach($adminRole);

        $this->actingAs($admin)
            ->withSession(['active_role' => 'Admin'])
            ->get(route('persediaan.master-kodefikasi'))
            ->assertRedirect(route('dashboard', absolute: false));
    }

    public function test_mark_read_endpoint_marks_notification_as_read(): void
    {
        $user = User::factory()->create();

        $notification = $user->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\TestNotification',
            'data' => [
                'title' => 'Tes Notifikasi',
                'message' => 'Belum dibaca',
                'url' => '/stok-barang',
                'type' => 'general',
            ],
        ]);

        $this->actingAs($user)
            ->post(route('notifications.read', ['id' => $notification->id]))
            ->assertRedirect('/stok-barang');

        $this->assertNotNull($notification->fresh()?->read_at);
    }

    public function test_mark_read_switches_active_role_based_on_notification_type(): void
    {
        $user = User::factory()->create();
        $userRole = Role::query()->where('name', 'User')->firstOrFail();
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();

        $user->roles()->sync([$userRole->id, $operatorRole->id]);

        $encodedId = base64_encode(json_encode(['id' => 47]));

        $notification = $user->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\FormPermintaanDikirim',
            'data' => [
                'title' => 'Form Permintaan Baru',
                'message' => 'Menunggu verifikasi operator',
                'url' => '/permintaan/'.$encodedId,
                'type' => 'form_permintaan',
            ],
        ]);

        $this->actingAs($user)
            ->withSession(['active_role' => 'User'])
            ->post(route('notifications.read', ['id' => $notification->id]))
            ->assertRedirect('/permintaan/'.$encodedId)
            ->assertSessionHas('active_role', 'Operator');
    }

    public function test_verifikasi_tambah_lists_pending_new_item_draft(): void
    {
        $verifikator = User::factory()->create(['username' => 'verifikator-list']);
        $operator = User::factory()->create(['username' => 'operator-list']);

        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();

        $verifikator->roles()->attach($verifikatorRole);
        $operator->roles()->attach($operatorRole);

        $stok = Persediaan::create([
            'kodefikasi_barang' => '',
            'kode_barang' => '',
            'nama_barang' => '',
            'merk' => '',
            'kategori' => '',
            'satuan' => '',
            'stok_barang' => 0,
            'stok_tersedia' => 0,
            'stok_booking' => 0,
            'flag_active' => 0,
            'flag_revisi' => 1,
            'flag_ditolak' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
        ]);

        DraftStokPersediaan::create([
            'id_barang' => $stok->id_barang,
            'nama_barang' => 'Barang Draft Pending',
            'merk' => 'Merk Uji',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'jumlah_barang' => 7,
            'created_by' => $operator->id,
            'status_draft' => 1,
        ]);

        $this->actingAs($verifikator)
            ->withSession(['active_role' => 'Verifikator'])
            ->get(route('persediaan.verifikasi_tambah'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('persediaan/VerifikasiTambahBarang')
                ->has('drafts', 1)
                ->where('drafts.0.nama_barang', 'Barang Draft Pending')
            );
    }

    public function test_rejected_barang_notification_uses_safe_corrective_action_route(): void
    {
        $draft = DraftStokPersediaan::create([
            'id_barang' => 123,
            'nama_barang' => 'Barang Ditolak',
            'merk' => 'Merk Tes',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'jumlah_barang' => 5,
            'created_by' => 1,
            'status_draft' => 5,
        ]);

        $notification = new BarangDiverifikasi($draft, 'ditolak');
        $payload = $notification->toArray(User::factory()->make());

        $this->assertSame('/stok-barang/ditolak/123/tindakan', $payload['url']);
    }

    public function test_rejected_action_route_provides_target_item_to_stok_page(): void
    {
        $operator = User::factory()->create(['username' => 'operator-rejected-action']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $operator->roles()->attach($operatorRole);

        $stok = Persediaan::create([
            'kodefikasi_barang' => '',
            'kode_barang' => '',
            'nama_barang' => '',
            'merk' => '',
            'kategori' => '',
            'satuan' => '',
            'stok_barang' => 0,
            'stok_tersedia' => 0,
            'stok_booking' => 0,
            'flag_active' => 0,
            'flag_revisi' => 1,
            'flag_ditolak' => 1,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
        ]);

        DraftStokPersediaan::create([
            'id_barang' => $stok->id_barang,
            'nama_barang' => 'Barang Ditolak Target',
            'merk' => 'Merk Target',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'jumlah_barang' => 9,
            'created_by' => $operator->id,
            'status_draft' => 5,
        ]);

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->get(route('persediaan.rejected_action', ['notificationRejectedItemId' => $stok->id_barang]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('persediaan/StokPersediaan')
                ->where('notificationRejectedItem.id_barang', $stok->id_barang)
                ->where('notificationRejectedItem.nama_barang', 'Barang Ditolak Target')
            );
    }

    public function test_resubmit_rejected_new_item_sends_barang_baru_notification(): void
    {
        Notification::fake();

        $operator = User::factory()->create(['username' => 'operator-notif']);
        $verifikator = User::factory()->create(['username' => 'verifikator-notif']);

        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();

        $operator->roles()->attach($operatorRole);
        $verifikator->roles()->attach($verifikatorRole);

        $barangDitolak = Persediaan::create([
            'kodefikasi_barang' => '',
            'kode_barang' => '',
            'nama_barang' => 'Barang Draft Lama',
            'merk' => 'Merk Lama',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'stok_barang' => 5,
            'stok_tersedia' => 5,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 0,
            'flag_revisi' => 0,
            'flag_ditolak' => 1,
        ]);

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->post(route('persediaan.update_draft_ditolak'), [
                'id_barang' => $barangDitolak->id_barang,
                'nama_barang' => 'Barang Draft Baru',
                'merk' => 'Merk Baru',
                'kategori' => 'ATK',
                'satuan' => 'Box',
                'stok_barang' => 15,
            ])
            ->assertRedirect();

        Notification::assertSentTo($verifikator, BarangBaru::class);
        Notification::assertNotSentTo($verifikator, BarangMetadataEdit::class);
    }

    public function test_resubmit_rejected_new_item_redirects_to_stok_index(): void
    {
        Notification::fake();

        $operator = User::factory()->create(['username' => 'operator-redirect']);
        $verifikator = User::factory()->create(['username' => 'verifikator-redirect']);

        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();

        $operator->roles()->attach($operatorRole);
        $verifikator->roles()->attach($verifikatorRole);

        $barangDitolak = Persediaan::create([
            'kodefikasi_barang' => '',
            'kode_barang' => '',
            'nama_barang' => 'Barang Ditolak Redirect',
            'merk' => 'Merk Redirect',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'stok_barang' => 5,
            'stok_tersedia' => 5,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 0,
            'flag_revisi' => 0,
            'flag_ditolak' => 1,
        ]);

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->from(route('persediaan.rejected_action', ['notificationRejectedItemId' => $barangDitolak->id_barang]))
            ->post(route('persediaan.update_draft_ditolak'), [
                'id_barang' => $barangDitolak->id_barang,
                'nama_barang' => 'Barang Ditolak Redirect Baru',
                'merk' => 'Merk Redirect Baru',
                'kategori' => 'ATK',
                'satuan' => 'Box',
                'stok_barang' => 15,
            ])
            ->assertRedirect(route('persediaan.index', absolute: false));
    }

    public function test_create_form_submission_sends_barang_baru_notification_with_draft_data(): void
    {
        Notification::fake();

        $operator = User::factory()->create(['username' => 'operator-create']);
        $verifikator = User::factory()->create(['username' => 'verifikator-create']);

        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $verifikatorRole = Role::query()->where('name', 'Verifikator')->firstOrFail();

        $operator->roles()->attach($operatorRole);
        $verifikator->roles()->attach($verifikatorRole);

        $payload = [
            'nama_barang' => 'Stapler Besar',
            'merk' => 'Kenko',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'stok_barang' => 25,
        ];

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->post(route('persediaan.store'), [
                'data' => base64_encode(json_encode($payload)),
            ])
            ->assertRedirect(route('persediaan.index', absolute: false));

        $this->assertDatabaseHas('draft_stok_persediaan', [
            'nama_barang' => 'Stapler Besar',
            'merk' => 'Kenko',
            'kategori' => 'ATK',
            'satuan' => 'Unit',
            'jumlah_barang' => 25,
            'status_draft' => 1,
        ]);

        Notification::assertSentTo(
            $verifikator,
            BarangBaru::class,
            function (BarangBaru $notification): bool {
                return $notification->barang->nama_barang === 'Stapler Besar'
                    && $notification->barang->merk === 'Kenko'
                    && (int) $notification->barang->jumlah_barang === 25;
            }
        );
    }

    public function test_upload_foto_rejects_file_over_8mb(): void
    {
        Storage::fake('public');

        $operator = User::factory()->create(['username' => 'operator2']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $operator->roles()->attach($operatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.03',
            'kode_barang' => 'BRG-003',
            'nama_barang' => 'Map Arsip',
            'merk' => 'F4',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'stok_barang' => 20,
            'stok_tersedia' => 20,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $response = $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->post(route('persediaan.upload_foto'), [
                'id_barang' => $barang->id_barang,
                'foto' => UploadedFile::fake()->image('barang.jpg')->size(9000),
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
            ]);
    }

    public function test_operator_upload_foto_creates_activity_log(): void
    {
        Storage::fake('public');

        $operator = User::factory()->create(['username' => 'operatorfoto']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $operator->roles()->attach($operatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.05',
            'kode_barang' => 'BRG-005',
            'nama_barang' => 'Buku Tulis',
            'merk' => 'Sidu',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'stok_barang' => 30,
            'stok_tersedia' => 30,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $response = $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->post(route('persediaan.upload_foto'), [
                'id_barang' => $barang->id_barang,
                'foto' => UploadedFile::fake()->image('barang-baru.jpg'),
            ]);

        $response->assertOk()
            ->assertJson(['success' => true]);

        $path = $response->json('path');
        $this->assertTrue(Storage::disk('public')->exists($path));

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $operator->id,
            'action' => 'Pembaruan Foto Barang',
            'type' => 'barang',
            'status' => 'success',
        ]);

        $this->assertSame(1, ActivityLog::query()->where('action', 'Pembaruan Foto Barang')->count());
    }

    public function test_upload_foto_returns_json_when_role_invalid(): void
    {
        Storage::fake('public');

        $operator = User::factory()->create(['username' => 'operatorjson']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $operator->roles()->attach($operatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.06',
            'kode_barang' => 'BRG-006',
            'nama_barang' => 'Map Kertas',
            'merk' => 'Biasa',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'stok_barang' => 12,
            'stok_tersedia' => 12,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $response = $this->actingAs($operator)
            ->withHeader('Accept', 'application/json')
            ->withHeader('X-Requested-With', 'XMLHttpRequest')
            ->post(route('persediaan.upload_foto'), [
                'id_barang' => $barang->id_barang,
                'foto' => UploadedFile::fake()->image('barang.jpg'),
            ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => 'Anda tidak memiliki akses ke halaman ini.',
            ]);
    }

    public function test_monthly_stock_report_and_export_can_be_accessed_by_operator(): void
    {
        $operator = User::factory()->create(['username' => 'operator3']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $operator->roles()->attach($operatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'ABC.04',
            'kode_barang' => 'BRG-004',
            'nama_barang' => 'Spidol',
            'merk' => 'Snowman',
            'kategori' => 'ATK',
            'satuan' => 'Pcs',
            'stok_barang' => 40,
            'stok_tersedia' => 35,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $form = FormPermintaan::create([
            'user_id' => $operator->id,
            'nomor_surat' => 1,
            'bulan_nomor_surat' => '02',
            'tahun_nomor_surat' => '2026',
            'tim' => 'A',
            'status' => 'Approved',
            'operator_approved_by' => $operator->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        PermintaanItem::create([
            'form_permintaan_id' => $form->id,
            'id_barang' => $barang->id_barang,
            'jumlah_booking' => 5,
            'jumlah_disetujui' => 5,
            'stok_tersedia_snapshot' => 40,
            'jumlah_akhir' => 35,
        ]);

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->get(route('persediaan.monthly-stock-report', [
                'bulan' => now()->format('Y-m'),
                'search' => 'Spidol',
                'per_page' => 10,
            ]))
            ->assertOk();

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->get(route('persediaan.monthly-stock-export', ['bulan' => now()->format('Y-m')]))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

        $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->get(route('persediaan.monthly-stock-export', ['bulan' => '2025-12']))
            ->assertOk()
            ->assertHeader('content-disposition', 'attachment; filename="laporan_stok_bulanan_'.now()->format('Y-m').'.xlsx"');
    }

    public function test_monthly_stock_report_counts_verified_transfer_stok_as_incoming(): void
    {
        $operator = User::factory()->create(['username' => 'operator-transfer-report']);
        $operatorRole = Role::query()->where('name', 'Operator')->firstOrFail();
        $operator->roles()->attach($operatorRole);

        $barang = Persediaan::create([
            'kodefikasi_barang' => 'TRF.01',
            'kode_barang' => 'TRF-001',
            'nama_barang' => 'Kertas HVS A4 75gr',
            'merk' => 'Sinar Dunia',
            'kategori' => 'ATK',
            'satuan' => 'Rim',
            'stok_barang' => 15,
            'stok_tersedia' => 15,
            'stok_booking' => 0,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'flag_active' => 1,
            'flag_revisi' => 0,
            'flag_ditolak' => 0,
        ]);

        $perencanaan = PerencanaanPengadaan::query()->create([
            'created_by' => $operator->id,
            'judul' => 'Perencanaan Uji Transfer Laporan',
            'status' => 'approved',
        ]);

        $perencanaanItem = $perencanaan->items()->create([
            'nama_barang' => $barang->nama_barang,
            'spesifikasi' => 'Uji transfer bulanan',
            'qty' => 5,
            'unit' => $barang->satuan,
            'estimated_price' => 10000,
        ]);

        $pelaksanaan = PelaksanaanPengadaan::query()->create([
            'perencanaan_pengadaan_id' => $perencanaan->id,
            'created_by' => $operator->id,
            'status' => 'completed',
        ]);

        $pelaksanaanItem = $pelaksanaan->items()->create([
            'perencanaan_pengadaan_item_id' => $perencanaanItem->id,
            'qty' => 5,
            'unit_price' => 10000,
            'qty_received' => 5,
            'is_verified' => true,
        ]);

        $transfer = TransferStok::query()->create([
            'pelaksanaan_pengadaan_id' => $pelaksanaan->id,
            'created_by' => $operator->id,
            'status' => 'verified',
            'verified_by' => $operator->id,
            'verified_at' => now()->startOfMonth()->addDays(3),
        ]);

        $transfer->items()->create([
            'pelaksanaan_pengadaan_item_id' => $pelaksanaanItem->id,
            'persediaan_id' => $barang->id_barang,
            'nama_barang' => $barang->nama_barang,
            'merk' => $barang->merk,
            'jenis' => $barang->kategori,
            'qty' => 5,
            'unit' => $barang->satuan,
        ]);

        $response = $this->actingAs($operator)
            ->withSession(['active_role' => 'Operator'])
            ->get(route('persediaan.monthly-stock-report', [
                'bulan' => now()->format('Y-m'),
                'search' => 'Kertas HVS A4 75gr',
                'per_page' => 10,
            ]));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->where('rows.0.nama_barang', 'Kertas HVS A4 75gr')
            ->where('rows.0.jumlah_masuk', 5)
            ->where('summary.total_masuk', 5)
        );
    }
}
