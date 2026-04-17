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
        Schema::table('transfer_stok', function (Blueprint $table) {
            if (! Schema::hasColumn('transfer_stok', 'keterangan')) {
                $table->text('keterangan')->nullable()->after('status');
            }

            if (! Schema::hasColumn('transfer_stok', 'submitted_at')) {
                $table->timestamp('submitted_at')->nullable()->after('keterangan');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transfer_stok', function (Blueprint $table) {
            $table->dropColumn(['keterangan', 'submitted_at']);
        });
    }
};
