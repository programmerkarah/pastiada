<?php

namespace Tests\Feature\Admin;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class SettingsMaintenanceMessageTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_maintenance_message_is_saved_when_enabling_maintenance_mode(): void
    {
        $defaultMessage = 'Sistem akan kembali aktif dalam waktu dekat. Terima kasih atas pengertian dan kesabaran Anda.';
        $envPath = base_path('.env');
        $originalEnv = file_exists($envPath) ? file_get_contents($envPath) : null;

        $adminRole = Role::query()->where('name', 'Admin')->firstOrFail();
        $user = User::factory()->create([
            'username' => 'admin.test',
        ]);
        $user->roles()->attach($adminRole->id);

        try {
            $response = $this->actingAs($user)->withSession(['active_role' => 'Admin'])->post('/admin/settings', [
                'app_name' => 'Manajemen Persediaan',
                'app_description' => 'Sistem Manajemen Persediaan Barang',
                'items_per_page' => '10',
                'enable_notifications' => true,
                'enable_2fa' => false,
                'maintenance_mode' => true,
                'maintenance_message' => '',
            ]);

            $response->assertRedirect();
            $this->assertNotNull($originalEnv);
            $updatedEnv = file_get_contents($envPath);
            $this->assertStringContainsString('APP_MAINTENANCE_MESSAGE="'.$defaultMessage.'"', $updatedEnv);
        } finally {
            Artisan::call('up');

            if ($originalEnv !== null) {
                file_put_contents($envPath, $originalEnv);
            }
        }
    }
}
