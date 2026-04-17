<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('perencanaan_pengadaan_item_sources')) {
            Schema::create('perencanaan_pengadaan_item_sources', function (Blueprint $table) {
                $table->id();
                $table->foreignId('perencanaan_pengadaan_item_id');
                $table->foreignId('usulan_pengadaan_item_id');
                $table->timestamps();

                $table->unique(['perencanaan_pengadaan_item_id', 'usulan_pengadaan_item_id'], 'perencanaan_item_source_unique');

                $table->foreign('perencanaan_pengadaan_item_id', 'pp_item_source_pp_item_fk')
                    ->references('id')
                    ->on('perencanaan_pengadaan_items')
                    ->cascadeOnDelete();

                $table->foreign('usulan_pengadaan_item_id', 'pp_item_source_up_item_fk')
                    ->references('id')
                    ->on('usulan_pengadaan_items')
                    ->cascadeOnDelete();
            });

            return;
        }

        $database = DB::getDatabaseName();

        $hasPerencanaanForeignKey = DB::table('information_schema.TABLE_CONSTRAINTS')
            ->where('TABLE_SCHEMA', $database)
            ->where('TABLE_NAME', 'perencanaan_pengadaan_item_sources')
            ->where('CONSTRAINT_TYPE', 'FOREIGN KEY')
            ->where('CONSTRAINT_NAME', 'pp_item_source_pp_item_fk')
            ->exists();

        if (! $hasPerencanaanForeignKey) {
            DB::statement('ALTER TABLE perencanaan_pengadaan_item_sources ADD CONSTRAINT pp_item_source_pp_item_fk FOREIGN KEY (perencanaan_pengadaan_item_id) REFERENCES perencanaan_pengadaan_items(id) ON DELETE CASCADE');
        }

        $hasUsulanForeignKey = DB::table('information_schema.TABLE_CONSTRAINTS')
            ->where('TABLE_SCHEMA', $database)
            ->where('TABLE_NAME', 'perencanaan_pengadaan_item_sources')
            ->where('CONSTRAINT_TYPE', 'FOREIGN KEY')
            ->where('CONSTRAINT_NAME', 'pp_item_source_up_item_fk')
            ->exists();

        if (! $hasUsulanForeignKey) {
            DB::statement('ALTER TABLE perencanaan_pengadaan_item_sources ADD CONSTRAINT pp_item_source_up_item_fk FOREIGN KEY (usulan_pengadaan_item_id) REFERENCES usulan_pengadaan_items(id) ON DELETE CASCADE');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('perencanaan_pengadaan_item_sources');
    }
};
