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
        Schema::create('usulan_persediaan', function (Blueprint $table) {
            $table->id();
            $table->string('nama_barang');
            $table->string('merk')->nullable();
            $table->string('kategori')->nullable();
            $table->string('satuan')->nullable();
            $table->integer('jumlah')->default(0);
            $table->string('status')->default('Diajukan'); // Diajukan, Diperiksa, Diverifikasi, Ditolak
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('operator_id')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('usulan_persediaans');
    }
};
