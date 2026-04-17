<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PersediaanKelSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('persediaan_kel')->insert([
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'nmkel' => 'BAHAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'nmkel' => 'SUKU CADANG'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'nmkel' => 'ALAT/BAHAN UNTUK KEGIATAN KANTOR'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '04', 'nmkel' => 'OBAT-OBATAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '05', 'nmkel' => 'PERSEDIAAN UNTUK DIJUAL/DISERAHKAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '06', 'nmkel' => 'PERSEDIAAN UNTUK TUJUAN STRATEGIS/BERJAGA-JAGA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '07', 'nmkel' => 'NATURA DAN PAKAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '08', 'nmkel' => 'PERSEDIAAN PENELITIAN BIOLOGI'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'nmkel' => 'KOMPONEN'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'nmkel' => 'P I P A'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '03', 'nmkel' => 'RAMBU-RAMBU'],
            ['kdgol' => '1', 'kdbid' => '03', 'kdkel' => '01', 'nmkel' => 'KOMPONEN BEKAS DAN PIPA BEKAS'],

        ]);
    }
}
