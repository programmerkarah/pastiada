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
        Schema::create('perencanaan_pengadaan_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perencanaan_pengadaan_id')->constrained('perencanaan_pengadaan')->cascadeOnDelete();
            $table->foreignId('usulan_pengadaan_item_id')->nullable()->constrained('usulan_pengadaan_items')->nullOnDelete();
            $table->string('nama_barang');
            $table->text('spesifikasi')->nullable();
            $table->integer('qty');
            $table->string('unit');
            $table->decimal('estimated_price', 15, 2);
            $table->decimal('total_estimated_price', 15, 2);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('perencanaan_pengadaan_items');
    }
};
