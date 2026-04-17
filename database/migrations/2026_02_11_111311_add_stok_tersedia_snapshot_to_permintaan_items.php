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
        Schema::table('permintaan_items', function (Blueprint $table) {
            $table->integer('stok_tersedia_snapshot')->nullable()->after('jumlah_booking');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('permintaan_items', function (Blueprint $table) {
            $table->dropColumn('stok_tersedia_snapshot');
        });
    }
};
