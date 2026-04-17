<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pelaksanaan_pengadaan', function (Blueprint $table) {
            if (! Schema::hasColumn('pelaksanaan_pengadaan', 'mode_pemilihan')) {
                $table->string('mode_pemilihan')->nullable()->after('status'); // kompetitif, tunggal
            }

            if (! Schema::hasColumn('pelaksanaan_pengadaan', 'tahap_pemilihan')) {
                $table->string('tahap_pemilihan')->nullable()->after('mode_pemilihan'); // input_penyedia, input_penawaran, evaluasi, penetapan, input_harga
            }
        });
    }

    public function down(): void
    {
        Schema::table('pelaksanaan_pengadaan', function (Blueprint $table) {
            $table->dropColumn(['mode_pemilihan', 'tahap_pemilihan']);
        });
    }
};
