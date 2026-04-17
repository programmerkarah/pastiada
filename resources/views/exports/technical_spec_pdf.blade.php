<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Spesifikasi Teknis - Pelaksanaan Pengadaan {{ $pelaksanaan->id }}</title>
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
            background: #e0f2fe;
        }

        th {
            background: #0c4a6e;
            color: #fff;
            font-weight: bold;
            padding: 8px 6px;
            font-size: 12px;
            border: 1px solid #0c4a6e;
            text-align: left;
        }

        td {
            border: 1px solid #94a3b8;
            padding: 6px;
            font-size: 11px;
            background: #ffffff;
        }

        td.number {
            text-align: center;
            width: 40px;
        }

        td.qty {
            text-align: center;
            width: 60px;
        }

        td.unit {
            text-align: center;
            width: 60px;
        }

        td.price {
            text-align: right;
            width: 120px;
        }

        td.specification {
            white-space: pre-wrap;
        }

        .footer-section {
            margin-top: 40px;
            text-align: left;
        }

        .footer-section p {
            margin: 4px 0;
            font-size: 11px;
        }

        .total-row {
            font-weight: bold;
            background: #f1f5f9 !important;
        }
    </style>
</head>

<body>
    <div class="content-wrapper">
        <h2>Spesifikasi Teknis Pengadaan</h2>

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
                <tr>
                    <td>Tanggal Kontrak</td>
                    <td>: {{ $pelaksanaan->contract_date ? $pelaksanaan->contract_date->format('d F Y') : '-' }}</td>
                </tr>
                @endif
                <tr>
                    <td>Tanggal Cetak</td>
                    <td>: {{ now()->format('d F Y H:i') }} WIB</td>
                </tr>
            </table>
        </div>

        <table class="main-table">
            <thead>
                <tr>
                    <th class="number">No</th>
                    <th>Nama Barang</th>
                    <th class="qty">Volume</th>
                    <th class="unit">Satuan</th>
                    <th class="price">Harga Satuan (Rp)</th>
                    <th>Spesifikasi</th>
                </tr>
            </thead>
            <tbody>
                @foreach($pelaksanaan->items as $index => $item)
                <tr>
                    <td class="number">{{ $index + 1 }}</td>
                    <td>{{ $item->perencanaanPengadaanItem->nama_barang ?? '-' }}</td>
                    <td class="qty">{{ number_format($item->qty, 0, ',', '.') }}</td>
                    <td class="unit">{{ $item->perencanaanPengadaanItem->unit ?? '-' }}</td>
                    <td class="price">{{ number_format($item->unit_price, 0, ',', '.') }}</td>
                    <td class="specification">{!! nl2br(e($item->perencanaanPengadaanItem->spesifikasi ?? '-')) !!}</td>
                </tr>
                @endforeach
                <tr class="total-row">
                    <td colspan="4" style="text-align: right; padding-right: 10px;">TOTAL NILAI</td>
                    <td class="price">{{ number_format($pelaksanaan->total_value, 0, ',', '.') }}</td>
                    <td></td>
                </tr>
            </tbody>
        </table>

        <div class="footer-section">
            <p><strong>Catatan:</strong></p>
            <p>{{ $pelaksanaan->keterangan ?? 'Tidak ada catatan khusus.' }}</p>
        </div>
    </div>
</body>

</html>
