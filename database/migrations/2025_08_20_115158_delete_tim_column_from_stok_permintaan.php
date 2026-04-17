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
        Schema::table('form_permintaan', function (Blueprint $table) {
            // Schema::dropColumn('tim');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('form_permintaan', function (Blueprint $table) {
            $table->string('tim')->nullable()->after('nomor_surat');
        });
    }
};
