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
        Schema::create('pelaksanaan_pengadaan_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pelaksanaan_pengadaan_id')->constrained('pelaksanaan_pengadaan')->cascadeOnDelete();
            $table->unsignedBigInteger('perencanaan_pengadaan_item_id');
            $table->foreign('perencanaan_pengadaan_item_id', 'fk_pelaksanaan_items')->references('id')->on('perencanaan_pengadaan_items')->cascadeOnDelete();
            $table->integer('qty');
            $table->decimal('unit_price', 15, 2);
            $table->decimal('total_price', 15, 2);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pelaksanaan_pengadaan_items');
    }
};
