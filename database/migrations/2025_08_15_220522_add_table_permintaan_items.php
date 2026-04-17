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
        Schema::create('permintaan_items', function (Blueprint $table) {
            $table->id('id_booking');
            $table->foreignId('form_permintaan_id')
                ->constrained('form_permintaan')
                ->cascadeOnDelete();
            $table->unsignedBigInteger('id_barang');
            $table->integer('jumlah_booking')->default(1);
            $table->timestamps();

            // FK ke stok_persediaan.id_barang
            $table->foreign('id_barang')
                ->references('id_barang')
                ->on('stok_persediaan')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('permintaan_items');
    }
};
