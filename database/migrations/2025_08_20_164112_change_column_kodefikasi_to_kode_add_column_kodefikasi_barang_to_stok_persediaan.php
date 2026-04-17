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
            // Ubah nama kolom kodefikasi_barang menjadi kode_barang
            if (Schema::hasColumn('stok_persediaan', 'kodefikasi_barang')) {
                $table->renameColumn('kodefikasi_barang', 'kode_barang');
            }
            $table->string('kodefikasi_barang', 100)->nullable()->after('id_barang');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            // Hapus kolom kodefikasi_barang baru
            if (Schema::hasColumn('stok_persediaan', 'kodefikasi_barang')) {
                $table->dropColumn('kodefikasi_barang');
            }
            // Kembalikan nama kolom kode_barang menjadi kodefikasi_barang
            if (Schema::hasColumn('stok_persediaan', 'kode_barang')) {
                $table->renameColumn('kode_barang', 'kodefikasi_barang');
            }

        });
    }
};
