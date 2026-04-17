<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PersediaanSubKelSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('persediaan_subkel')->insert([
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '01', 'nmsubkel' => 'BAHAN BANGUNAN DAN KONSTRUKSI'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '02', 'nmsubkel' => 'BAHAN KIMIA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '03', 'nmsubkel' => 'BAHAN PELEDAK'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '04', 'nmsubkel' => 'BAHAN BAKAR DAN PELUMAS'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '05', 'nmsubkel' => 'BAHAN BAKU'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '06', 'nmsubkel' => 'BAHAN KIMIA NUKLIR'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '07', 'nmsubkel' => 'BARANG DALAM PROSES'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '01', 'kdsubkel' => '099', 'nmsubkel' => 'BAHAN LAINNYA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '01', 'nmsubkel' => 'SUKU CADANG ALAT ANGKUTAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '02', 'nmsubkel' => 'SUKU CADANG ALAT BESAR'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '03', 'nmsubkel' => 'SUKU CADANG ALAT KEDOKTERAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '04', 'nmsubkel' => 'SUKU CADANG ALAT LABORATORIUM'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '05', 'nmsubkel' => 'SUKU CADANG ALAT PEMANCAR'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '06', 'nmsubkel' => 'SUKU CADANG ALAT STUDIO DAN KOMUNIKASI'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '07', 'nmsubkel' => 'SUKU CADANG ALAT PERTANIAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '08', 'nmsubkel' => 'SUKU CADANG ALAT BENGKEL'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '02', 'kdsubkel' => '099', 'nmsubkel' => 'SUKU CADANG LAINNYA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '01', 'nmsubkel' => 'ALAT TULIS KANTOR'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '02', 'nmsubkel' => 'KERTAS DAN COVER'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '03', 'nmsubkel' => 'BAHAN CETAK'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '04', 'nmsubkel' => 'BAHAN KOMPUTER'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '05', 'nmsubkel' => 'PERABOT KANTOR'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '06', 'nmsubkel' => 'ALAT LISTRIK'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '07', 'nmsubkel' => 'PERLENGKAPAN DINAS'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '08', 'nmsubkel' => 'KAPORLAP DAN PERLENGKAPAN SATWA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '03', 'kdsubkel' => '099', 'nmsubkel' => 'ALAT/BAHAN UNTUK KEGIATAN KANTOR LAINNYA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '04', 'kdsubkel' => '01', 'nmsubkel' => 'OBAT'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '05', 'kdsubkel' => '01', 'nmsubkel' => 'PERSEDIAAN UNTUK DIJUAL/DISERAHKAN KEPADA MASYARAKAT'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '07', 'kdsubkel' => '01', 'nmsubkel' => 'NATURA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '07', 'kdsubkel' => '02', 'nmsubkel' => 'PAKAN'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '07', 'kdsubkel' => '099', 'nmsubkel' => 'NATURA DAN PAKAN LAINNYA'],
            ['kdgol' => '1', 'kdbid' => '01', 'kdkel' => '08', 'kdsubkel' => '01', 'nmsubkel' => 'PERSEDIAAN PENELITIAN BIOLOGI'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'kdsubkel' => '01', 'nmsubkel' => 'KOMPONEN JEMBATAN BAJA'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'kdsubkel' => '02', 'nmsubkel' => 'KOMPONEN JEMBATAN PRATEKAN'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'kdsubkel' => '03', 'nmsubkel' => 'KOMPONEN PERALATAN'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'kdsubkel' => '04', 'nmsubkel' => 'KOMPONEN RAMBU-RAMBU'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'kdsubkel' => '05', 'nmsubkel' => 'ATTACHMENT'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '01', 'kdsubkel' => '099', 'nmsubkel' => 'KOMPONEN LAINNYA'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '01', 'nmsubkel' => 'PIPA AIR BESI TUANG (DCI)'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '02', 'nmsubkel' => 'PIPA ASBES SEMEN (ACP)'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '03', 'nmsubkel' => 'PIPA BAJA'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '04', 'nmsubkel' => 'PIPA BETON PRATEKAN'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '05', 'nmsubkel' => 'PIPA FIBER GLASS'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '06', 'nmsubkel' => 'PIPA PLASTIK PVC (UPVC)'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '02', 'kdsubkel' => '099', 'nmsubkel' => 'P I P A LAINNYA'],
            ['kdgol' => '1', 'kdbid' => '02', 'kdkel' => '03', 'kdsubkel' => '01', 'nmsubkel' => 'RAMBU-RAMBU'],
            ['kdgol' => '1', 'kdbid' => '03', 'kdkel' => '01', 'kdsubkel' => '01', 'nmsubkel' => 'KOMPONEN BEKAS'],
            ['kdgol' => '1', 'kdbid' => '03', 'kdkel' => '01', 'kdsubkel' => '02', 'nmsubkel' => 'PIPA BEKAS'],
            ['kdgol' => '1', 'kdbid' => '03', 'kdkel' => '01', 'kdsubkel' => '099', 'nmsubkel' => 'KOMPONEN BEKAS DAN PIPA BEKAS LAINNYA'],
        ]);
    }
}
