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
            $table->boolean('flag_ditolak')->default(false)->after('flag_revisi');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->dropColumn('flag_ditolak');
        });
    }
};
