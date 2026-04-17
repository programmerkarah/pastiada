<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Tabel persediaan_bid
        Schema::create('persediaan_bid', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('kdgol')->default(1);
            $table->string('kdbid', 2);
            $table->string('nmbid', 100);
            $table->timestamps();
        });

        // Tabel persediaan_kel
        Schema::create('persediaan_kel', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('kdgol')->default(1);
            $table->string('kdbid', 2);
            $table->string('kdkel', 2);
            $table->string('nmkel', 100);
            $table->timestamps();
        });

        // Tabel persediaan_subkel
        Schema::create('persediaan_subkel', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('kdgol')->default(1);
            $table->string('kdbid', 2);
            $table->string('kdkel', 2);
            $table->string('kdsubkel', 3);
            $table->string('nmsubkel', 100);
            $table->timestamps();
        });

        // Tabel persediaan_subsubkel
        Schema::create('persediaan_subsubkel', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('kdgol')->default(1);
            $table->string('kdbid', 2);
            $table->string('kdkel', 2);
            $table->string('kdsubkel', 3);
            $table->string('kdsubsubkel', 3);
            $table->string('nmsubsubkel', 100);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('persediaan_subsubkel');
        Schema::dropIfExists('persediaan_subkel');
        Schema::dropIfExists('persediaan_kel');
        Schema::dropIfExists('persediaan_bid');
    }
};
