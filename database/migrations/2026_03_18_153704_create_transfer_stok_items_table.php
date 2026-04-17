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
        Schema::create('transfer_stok_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transfer_stok_id')->constrained('transfer_stok')->cascadeOnDelete();
            $table->unsignedBigInteger('pelaksanaan_pengadaan_item_id');
            $table->foreign('pelaksanaan_pengadaan_item_id', 'fk_transfer_items')->references('id')->on('pelaksanaan_pengadaan_items')->cascadeOnDelete();
            $table->unsignedBigInteger('persediaan_id')->nullable();
            $table->foreign('persediaan_id')->references('id_barang')->on('stok_persediaan')->nullOnDelete();
            $table->string('nama_barang');
            $table->string('merk')->nullable();
            $table->string('jenis')->nullable();
            $table->integer('qty');
            $table->string('unit');
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transfer_stok_items');
    }
};
