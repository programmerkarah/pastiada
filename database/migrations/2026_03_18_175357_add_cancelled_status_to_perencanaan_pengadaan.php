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
        // Change column to string to support 'cancelled' status (compatible with MySQL, PostgreSQL, SQLite)
        Schema::table('perencanaan_pengadaan', function (Blueprint $table) {
            $table->string('status', 50)->default('draft')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('perencanaan_pengadaan', function (Blueprint $table) {
            $table->string('status', 50)->default('draft')->change();
        });
    }
};
