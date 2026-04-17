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
        Schema::create('pelaksanaan_pengadaan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perencanaan_pengadaan_id')->constrained('perencanaan_pengadaan')->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('status', ['perencanaan', 'pemilihan_penyedia', 'serah_terima', 'completed'])->default('perencanaan');
            $table->string('penyedia_name')->nullable();
            $table->string('contract_number')->nullable();
            $table->date('contract_date')->nullable();
            $table->date('received_date')->nullable();
            $table->decimal('total_value', 15, 2)->default(0);
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pelaksanaan_pengadaan');
    }
};
