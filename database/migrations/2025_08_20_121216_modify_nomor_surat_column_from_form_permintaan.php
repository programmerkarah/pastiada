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
        // Urutkan nomor_surat dari 1 sebelum migrasi pecah kolom
        $rows = \DB::table('form_permintaan')->orderBy('id')->get();
        $counter = 1;
        foreach ($rows as $row) {
            \DB::table('form_permintaan')->where('id', $row->id)->update([
                'nomor_surat' => (string) $counter,
            ]);
            $counter++;
        }

        Schema::table('form_permintaan', function (Blueprint $table) {
            // Tambahkan kolom baru
            $table->integer('nomor_surat')->change();
            $table->string('bulan_nomor_surat', 2)->nullable()->after('nomor_surat');
            $table->string('tahun_nomor_surat', 4)->nullable()->after('bulan_nomor_surat');
        });

        // Update data lama: pecah nomor_surat ke 3 kolom (set default bulan dan tahun)
        $rows = \DB::table('form_permintaan')->get();
        foreach ($rows as $row) {
            $nomor = $row->nomor_surat;
            $bulan = '08';
            $tahun = '2025';
            \DB::table('form_permintaan')->where('id', $row->id)->update([
                'nomor_surat' => $nomor,
                'bulan_nomor_surat' => $bulan,
                'tahun_nomor_surat' => $tahun,
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('form_permintaan', function (Blueprint $table) {
            // Gabungkan kembali ke format lama
            $rows = \DB::table('form_permintaan')->get();
            foreach ($rows as $row) {
                $nomorSuratLama = $row->nomor_surat;
                if (! empty($row->bulan_nomor_surat) && ! empty($row->tahun_nomor_surat)) {
                    $nomorSuratLama = $row->nomor_surat.'/'.$row->bulan_nomor_surat.'/'.$row->tahun_nomor_surat;
                }
                \DB::table('form_permintaan')->where('id', $row->id)->update([
                    'nomor_surat' => $nomorSuratLama,
                ]);
            }
            // Hapus kolom baru
            $table->dropColumn(['bulan_nomor_surat', 'tahun_nomor_surat']);
            // Ubah nomor_surat ke varchar 255
            $table->string('nomor_surat', 255)->change();
        });
    }
};
