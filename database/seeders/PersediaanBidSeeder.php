<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PersediaanBidSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('persediaan_bid')->insert([
            ['kdgol' => '1', 'kdbid' => '01', 'nmbid' => 'BARANG PAKAI HABIS'],
            ['kdgol' => '1', 'kdbid' => '02', 'nmbid' => 'BARANG TAK HABIS PAKAI'],
            ['kdgol' => '1', 'kdbid' => '03', 'nmbid' => 'BARANG BEKAS DIPAKAI'],
        ]);
    }
}
