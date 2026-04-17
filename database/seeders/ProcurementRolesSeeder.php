<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class ProcurementRolesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Ensure PPK and Pejabat Pengadaan roles exist
        $ppkRole = Role::firstOrCreate(['name' => 'PPK']);
        $pejabatRole = Role::firstOrCreate(['name' => 'Pejabat Pengadaan']);

        // Create PPK test user
        $ppkUser = User::firstOrCreate(
            ['email' => 'ppk@test.com'],
            [
                'name' => 'PPK Test User',
                'username' => 'ppk',
                'password' => Hash::make('password'),
            ]
        );
        $ppkUser->roles()->syncWithoutDetaching([$ppkRole->id]);

        // Create Pejabat Pengadaan test user
        $pejabatUser = User::firstOrCreate(
            ['email' => 'pejabat@test.com'],
            [
                'name' => 'Pejabat Pengadaan Test User',
                'username' => 'pejabat',
                'password' => Hash::make('password'),
            ]
        );
        $pejabatUser->roles()->syncWithoutDetaching([$pejabatRole->id]);

        $this->command->info('PPK and Pejabat Pengadaan test users created successfully');
        $this->command->info('PPK Login: ppk@test.com / password');
        $this->command->info('Pejabat Pengadaan Login: pejabat@test.com / password');
    }
}
