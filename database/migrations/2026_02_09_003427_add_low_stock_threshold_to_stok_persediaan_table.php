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
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->integer('low_stock_threshold')->nullable()->after('stok_booking');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->dropColumn('low_stock_threshold');
        });
    }
};
