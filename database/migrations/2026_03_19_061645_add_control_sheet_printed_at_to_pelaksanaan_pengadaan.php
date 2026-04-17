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
        Schema::table('pelaksanaan_pengadaan', function (Blueprint $table) {
            if (! Schema::hasColumn('pelaksanaan_pengadaan', 'control_sheet_printed_at')) {
                $table->timestamp('control_sheet_printed_at')->nullable()->after('verification_completed_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pelaksanaan_pengadaan', function (Blueprint $table) {
            $table->dropColumn('control_sheet_printed_at');
        });
    }
};
