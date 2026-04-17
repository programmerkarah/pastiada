<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddJumlahAkhirToPermintaanItemsTable extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('permintaan_items', function (Blueprint $table) {
            $table->integer('jumlah_akhir')->nullable()->after('jumlah_disetujui');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permintaan_items', function (Blueprint $table) {
            $table->dropColumn('jumlah_akhir');
        });
    }
}
