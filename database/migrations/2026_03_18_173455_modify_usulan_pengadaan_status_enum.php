<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Update existing data to new status values first
        DB::table('usulan_pengadaan')->where('status', 'submitted')->update(['status' => 'diajukan']);
        DB::table('usulan_pengadaan')->where('status', 'reviewed')->update(['status' => 'direview']);

        // Change column type using Laravel Schema (compatible with MySQL, PostgreSQL, SQLite)
        Schema::table('usulan_pengadaan', function (Blueprint $table) {
            $table->string('status', 50)->default('draft')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revert data
        DB::table('usulan_pengadaan')->where('status', 'diajukan')->update(['status' => 'submitted']);
        DB::table('usulan_pengadaan')->whereIn('status', ['direview', 'disetujui', 'ditolak'])->update(['status' => 'reviewed']);

        Schema::table('usulan_pengadaan', function (Blueprint $table) {
            $table->string('status', 50)->default('draft')->change();
        });
    }
};
