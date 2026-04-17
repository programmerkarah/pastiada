<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->string('kodefikasi_barang', 50)->after('id_barang');
            $table->string('foto_barang', 255)->nullable()->after('stok_booking');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->dropColumn('kodefikasi_barang');
            $table->dropColumn('foto_barang');
        });
    }
};
