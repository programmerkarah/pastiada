<?php

namespace App\Exports;

use App\Models\FormPermintaan;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class ExportFormPermintaan
{
    protected $permintaan;

    public function __construct(FormPermintaan $permintaan)
    {
        $this->permintaan = $permintaan;
    }

    public function download()
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();

        // Header
        $sheet->setCellValue('A1', 'Nomor Surat');
        $sheet->setCellValue('B1', 'Tim');
        $sheet->setCellValue('C1', 'Status');
        $sheet->setCellValue('D1', 'Tanggal');
        $sheet->setCellValue('A2', $this->permintaan->nomor_surat);
        $sheet->setCellValue('B2', $this->permintaan->tim);
        $sheet->setCellValue('C2', $this->permintaan->status ?? '-');
        $sheet->setCellValue('D2', $this->permintaan->created_at);

        // Table header
        $sheet->setCellValue('A4', 'No');
        $sheet->setCellValue('B4', 'Nama Barang');
        $sheet->setCellValue('C4', 'Jumlah Booking');
        $sheet->setCellValue('D4', 'Jumlah Disetujui');
        $sheet->setCellValue('E4', 'Satuan');

        // Table data
        $row = 5;
        foreach ($this->permintaan->items as $idx => $item) {
            $sheet->setCellValue('A'.$row, $idx + 1);
            $sheet->setCellValue('B'.$row, $item->barang->nama_barang ?? '-');
            $sheet->setCellValue('C'.$row, $item->jumlah_booking);
            $sheet->setCellValue('D'.$row, $item->jumlah_disetujui);
            $sheet->setCellValue('E'.$row, $item->barang->satuan ?? '-');
            $row++;
        }

        $writer = new Xlsx($spreadsheet);

        // Output file as string
        ob_start();
        $writer->save('php://output');
        $excelOutput = ob_get_clean();

        return $excelOutput;
    }
}
