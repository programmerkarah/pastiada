<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('calon_penyedia')) {
            return;
        }

        Schema::create('calon_penyedia', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pelaksanaan_pengadaan_id')->constrained('pelaksanaan_pengadaan')->cascadeOnDelete();
            $table->string('nama');
            $table->string('jenis_badan_usaha');
            $table->string('nama_pemilik');
            $table->string('npwp')->nullable();
            $table->string('kontak');
            $table->boolean('is_whatsapp')->default(false);
            $table->string('nomor_rekening')->nullable();
            $table->string('status')->default('kandidat'); // kandidat, negosiasi, terpilih
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calon_penyedia');
    }
};
