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
        Schema::table('draft_stok_persediaan', function (Blueprint $table) {
            $table->integer('jumlah_tambahan')->nullable()->after('satuan');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('draft_stok_persediaan', function (Blueprint $table) {
            $table->dropColumn('jumlah_tambahan');
        });
    }
};
