<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Lembar Kontrol Serah Terima - Pelaksanaan Pengadaan {{ $pelaksanaan->id }}</title>
    <style>
        @page {
            margin: 32px;
            background: #ffffff;
        }

        body {
            font-family: Arial, sans-serif;
            font-size: 12px;
            margin: 0;
            padding: 0;
            background: #ffffff !important;
            color: #1e293b;
        }

        .content-wrapper {
            padding: 32px;
        }

        h2 {
            text-align: center;
            margin-bottom: 24px;
            font-size: 18px;
            color: #0c4a6e;
            font-weight: bold;
            text-transform: uppercase;
        }

        .info-section {
            margin-bottom: 20px;
        }

        .info-section table {
            width: 100%;
            border-collapse: collapse;
        }

        .info-section td {
            padding: 4px 0;
            border: none;
        }

        .info-section td:first-child {
            font-weight: bold;
            width: 150px;
        }

        table.main-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }

        th {
            background: #0c4a6e;
            color: #fff;
            font-weight: bold;
            padding: 10px 6px;
            font-size: 12px;
            border: 1px solid #0c4a6e;
            text-align: center;
        }

        td {
            border: 1px solid #333;
            padding: 8px 6px;
            font-size: 11px;
            background: #ffffff;
        }

        td.number {
            text-align: center;
            width: 40px;
        }

        td.qty {
            text-align: center;
            width: 80px;
        }

        td.checkbox {
            text-align: center;
            width: 80px;
            height: 30px;
        }

        .signature-section {
            margin-top: 60px;
            display: table;
            width: 100%;
        }

        .signature-box {
            display: table-cell;
            width: 50%;
            text-align: center;
            padding: 0 20px;
        }

        .signature-box p {
            margin: 4px 0;
        }

        .signature-line {
            margin-top: 80px;
            border-top: 1px solid #000;
            padding-top: 4px;
        }

        .notes-section {
            margin-top: 30px;
            border: 1px solid #333;
            padding: 12px;
            min-height: 80px;
        }

        .notes-section h4 {
            margin: 0 0 8px 0;
            font-size: 12px;
        }

        .instruction-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            padding: 10px;
            margin-bottom: 16px;
            font-size: 11px;
        }

        .instruction-box strong {
            color: #0c4a6e;
        }
    </style>
</head>

<body>
    <div class="content-wrapper">
        <h2>Lembar Kontrol Serah Terima Barang</h2>

        <div class="info-section">
            <table>
                <tr>
                    <td>Nomor Referensi</td>
                    <td>: {{ $pelaksanaan->id }}</td>
                </tr>
                <tr>
                    <td>Judul Perencanaan</td>
                    <td>: {{ $pelaksanaan->perencanaanPengadaan->judul ?? '-' }}</td>
                </tr>
                @if($pelaksanaan->penyedia_name)
                <tr>
                    <td>Nama Penyedia</td>
                    <td>: {{ $pelaksanaan->penyedia_name }}</td>
                </tr>
                <tr>
                    <td>Nomor Kontrak</td>
                    <td>: {{ $pelaksanaan->contract_number ?? '-' }}</td>
                </tr>
                @endif
                <tr>
                    <td>Tanggal Serah Terima</td>
                    <td>: ________________</td>
                </tr>
                <tr>
                    <td>Tanggal Cetak</td>
                    <td>: {{ now()->format('d F Y H:i') }} WIB</td>
                </tr>
            </table>
        </div>

        <div class="instruction-box">
            <strong>Petunjuk Pengisian:</strong><br>
            1. Cek fisik barang yang diterima dan bandingkan dengan daftar di bawah ini<br>
            2. Beri tanda centang (✓) pada kolom "Sesuai" jika jumlah dan kondisi barang sesuai<br>
            3. Beri tanda silang (✗) pada kolom "Tidak Sesuai" jika ada perbedaan<br>
            4. Tuliskan catatan jika ada ketidaksesuaian atau kerusakan pada bagian Catatan di bawah tabel
        </div>

        <table class="main-table">
            <thead>
                <tr>
                    <th class="number">No</th>
                    <th>Nama Barang</th>
                    <th class="qty">Jumlah<br>Seharusnya</th>
                    <th class="qty">Jumlah<br>Diterima</th>
                    <th class="checkbox">Sesuai<br>(✓)</th>
                    <th class="checkbox">Tidak<br>Sesuai (✗)</th>
                </tr>
            </thead>
            <tbody>
                @foreach($pelaksanaan->items as $index => $item)
                <tr>
                    <td class="number">{{ $index + 1 }}</td>
                    <td>{{ $item->perencanaanPengadaanItem->nama_barang ?? '-' }}<br>
                        <small style="color: #64748b;">{{ $item->perencanaanPengadaanItem->unit ?? '' }}</small>
                    </td>
                    <td class="qty">{{ number_format($item->qty, 0, ',', '.') }}</td>
                    <td class="qty">_______</td>
                    <td class="checkbox"></td>
                    <td class="checkbox"></td>
                </tr>
                @endforeach
            </tbody>
        </table>

        <div class="notes-section">
            <h4>Catatan / Keterangan:</h4>
            <p>_____________________________________________________________________________</p>
            <p>_____________________________________________________________________________</p>
            <p>_____________________________________________________________________________</p>
        </div>

        <div class="signature-section">
            <div class="signature-box">
                <p><strong>Penyedia Barang</strong></p>
                <p class="signature-line">{{ $pelaksanaan->penyedia_name ?? '(.......................................)' }}</p>
            </div>
            <div class="signature-box">
                <p><strong>Pejabat Pembuat Komitmen (PPK)</strong></p>
                <p class="signature-line">(..........................................)</p>
            </div>
        </div>
    </div>
</body>

</html>
