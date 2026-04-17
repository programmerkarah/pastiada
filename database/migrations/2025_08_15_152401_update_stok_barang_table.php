<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->string('merk')->after('nama_barang');
            $table->foreignId('approved_by')->nullable()->constrained('users')->after('updated_by')->onDelete('set null');
            $table->date('approved_at')->nullable()->after('updated_at')->onDelete('set null');
            $table->boolean('flag_active')->default(false)->after('approved_at');
            $table->boolean('flag_revisi')->default(false)->after('flag_active');
        });
    }

    public function down(): void
    {
        Schema::table('stok_persediaan', function (Blueprint $table) {
            $table->dropColumn(['merk', 'approved_by', 'flag_active', 'flag_revisi']);
        });
    }
};
