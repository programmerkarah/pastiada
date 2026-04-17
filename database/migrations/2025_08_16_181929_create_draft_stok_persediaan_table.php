<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateDraftStokPersediaanTable extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('draft_stok_persediaan', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('id_barang')->nullable(); // relasi ke stok_persediaan
            $table->string('nama_barang');
            $table->string('merk');
            $table->string('kategori');
            $table->string('satuan');
            $table->integer('jumlah_barang')->default(0);
            $table->unsignedBigInteger('created_by');
            $table->unsignedBigInteger('approved_by')->nullable();
            $table->timestamps();

            // Optional: foreign key
            // $table->foreign('id_barang')->references('id')->on('persediaan')->onDelete('set null');
            // $table->foreign('created_by')->references('id')->on('users')->onDelete('cascade');
            // $table->foreign('approved_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('draft_stok_persediaan');
    }
}
