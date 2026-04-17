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
            // Check if columns exist before adding
            if (! Schema::hasColumn('pelaksanaan_pengadaan', 'verification_method')) {
                $table->enum('verification_method', ['system_tally', 'manual'])->nullable()->after('received_date');
            }
            if (! Schema::hasColumn('pelaksanaan_pengadaan', 'verification_document')) {
                $table->string('verification_document')->nullable()->after('verification_method');
            }
            if (! Schema::hasColumn('pelaksanaan_pengadaan', 'verification_completed_at')) {
                $table->timestamp('verification_completed_at')->nullable()->after('verification_document');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pelaksanaan_pengadaan', function (Blueprint $table) {
            if (Schema::hasColumn('pelaksanaan_pengadaan', 'verification_method')) {
                $table->dropColumn('verification_method');
            }
            if (Schema::hasColumn('pelaksanaan_pengadaan', 'verification_document')) {
                $table->dropColumn('verification_document');
            }
            if (Schema::hasColumn('pelaksanaan_pengadaan', 'verification_completed_at')) {
                $table->dropColumn('verification_completed_at');
            }
        });
    }
};
