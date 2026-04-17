<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $roles = [
            [
                'name' => 'PPK',
                'slug' => 'ppk',
                'description' => 'Pejabat Pembuat Komitmen',
            ],
            [
                'name' => 'Pejabat Pengadaan',
                'slug' => 'pejabat-pengadaan',
                'description' => 'Pejabat Pengadaan Barang dan Jasa',
            ],
        ];

        foreach ($roles as $role) {
            DB::table('roles')->updateOrInsert(
                ['slug' => $role['slug']],
                array_merge($role, [
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('roles')->whereIn('slug', ['ppk', 'pejabat-pengadaan'])->delete();
    }
};
