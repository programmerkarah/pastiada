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
        Schema::table('pelaksanaan_pengadaan_items', function (Blueprint $table) {
            // Check if columns exist before adding
            if (! Schema::hasColumn('pelaksanaan_pengadaan_items', 'qty_received')) {
                $table->integer('qty_received')->default(0)->after('total_price');
            }
            if (! Schema::hasColumn('pelaksanaan_pengadaan_items', 'qty_tally_count')) {
                $table->integer('qty_tally_count')->default(0)->after('qty_received');
            }
            if (! Schema::hasColumn('pelaksanaan_pengadaan_items', 'is_verified')) {
                $table->boolean('is_verified')->default(false)->after('qty_tally_count');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pelaksanaan_pengadaan_items', function (Blueprint $table) {
            if (Schema::hasColumn('pelaksanaan_pengadaan_items', 'qty_received')) {
                $table->dropColumn('qty_received');
            }
            if (Schema::hasColumn('pelaksanaan_pengadaan_items', 'qty_tally_count')) {
                $table->dropColumn('qty_tally_count');
            }
            if (Schema::hasColumn('pelaksanaan_pengadaan_items', 'is_verified')) {
                $table->dropColumn('is_verified');
            }
        });
    }
};
