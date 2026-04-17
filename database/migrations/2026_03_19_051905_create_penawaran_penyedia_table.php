<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('penawaran_penyedia')) {
            return;
        }

        Schema::create('penawaran_penyedia', function (Blueprint $table) {
            $table->id();
            $table->foreignId('calon_penyedia_id')->constrained('calon_penyedia')->cascadeOnDelete();
            $table->foreignId('pelaksanaan_pengadaan_item_id')->constrained('pelaksanaan_pengadaan_items')->cascadeOnDelete();
            $table->decimal('harga_penawaran', 15, 2)->nullable();
            $table->decimal('harga_negosiasi', 15, 2)->nullable();
            $table->timestamps();
            $table->unique(['calon_penyedia_id', 'pelaksanaan_pengadaan_item_id'], 'penawaran_penyedia_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('penawaran_penyedia');
    }
};
