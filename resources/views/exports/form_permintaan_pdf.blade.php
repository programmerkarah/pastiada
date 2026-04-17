<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Form Permintaan {{ $permintaan->nomor_surat }}</title>
    <style>
        @page {
            margin: 32px;
            background: #ffffff;
        }

        html,
        body {
            height: 100%;
            width: 100%;
            margin: 0;
            padding: 0;
            background: #ffffff !important;
            box-sizing: border-box;
        }

        body.full-bg {
            min-height: 100vh;
            min-width: 100vw;
            background: #ffffff !important;
        }

        body {
            font-family: Arial, sans-serif;
            font-size: 12px;
            margin: 0;
            padding: 0;
            background: #ffffff !important;
            color: #1e293b;
            box-sizing: border-box;
        }

        .content-wrapper {
            padding-left: 32px;
            padding-right: 32px;
            padding-top: 32px;
            /* padding-bottom: 8px; */
        }

        h2 {
            text-align: center;
            margin-bottom: 10px;
            font-size: 16px;
            color: #0c4a6e;
            font-weight: bold;
        }

        .header-table {
            width: 100%;
            margin-bottom: 10px;
        }

        .header-table td {
            border: none;
            vertical-align: middle;
        }

        .logo-left,
        .logo-right {
            width: 80px;
        }

        .logo-right {
            text-align: right;
        }

        table.main-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            background: #e0f2fe;
            border-radius: 8px;
            overflow: hidden;
        }

        th {
            background: #0c4a6e;
            color: #fff;
            font-weight: bold;
            padding: 6px;
            font-size: 12px;
            border: 1px solid #0c4a6e;
        }

        td {
            border: 1px solid #94a3b8;
            padding: 5px;
            font-size: 12px;
            background: #ffffff;
        }

        .footer-table {
            width: 100%;
            margin-top: 40px;
        }

        .footer-table td {
            border: none;
            vertical-align: bottom;
            text-align: center;
            padding: 0 10px;
            font-size: 12px;
        }

        .footer-title {
            font-weight: bold;
            margin-bottom: 0;
            font-size: 12px;
            color: #0c4a6e;
        }

        .footer-ttd {
            margin-top: 40px;
            margin-bottom: 40px;
            font-size: 12px;
        }

        .footer-name {
            font-weight: bold;
            margin-top: 0;
            font-size: 12px;
            color: #166534;
        }

        .page-footer {
            position: fixed;
            left: 0;
            bottom: 2px;
            width: 100%;
            text-align: center;
            font-size: 11px;
            color: #444;
            background: #e0f2fe;
            padding: 4px 0;
            border-top: 1px solid #94a3b8;
        }

        p {
            margin: 4px 0;
        }

        .info-label {
            color: #0c4a6e;
            font-weight: bold;
        }

        .status-badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: bold;
            background: #fef9c3;
            color: #ca8a04;
        }

        .status-badge.approved {
            background: #d1fae5;
            color: #166534;
        }

        .status-badge.draft {
            background: #fee2e2;
            color: #b91c1c;
        }
    </style>
</head>

<body class="full-bg">
    <div class="content-wrapper">
        <table class="header-table">
            <tr>
                <td class="logo-left">
                    @php
                    $isPdf = isset($isPdf) ? $isPdf : (request()->route() && str_contains(request()->route()->getName(), 'print'));
                    $logoBpsPath = $isPdf ? public_path('logoBPS.png') : asset('logoBPS.png');
                    $logoSensusPath = $isPdf ? public_path('logoSensus.png') : asset('logoSensus.png');
                    @endphp
                    <img src="{{ $logoBpsPath }}" alt="Logo BPS" style="height:60px;">
                </td>
                <td style="text-align: center;">
                    <!-- Kosong, untuk judul di bawah -->
                </td>
                <td class="logo-right">
                    <img src="{{ $logoSensusPath }}" alt="Logo Sensus" style="height:60px;">
                </td>
            </tr>
        </table>
        <h2>Form Permintaan Barang Persediaan</h2>
        @php
        use Carbon\Carbon;
        Carbon::setLocale('id');
        $tanggal = $permintaan->created_at ? Carbon::parse($permintaan->created_at)->translatedFormat('d F Y') : '-';
        $footerTanggal = $permintaan->updated_at ? Carbon::parse($permintaan->updated_at)->translatedFormat('d F Y') : '-';
        $statusClass = $permintaan->status === 'Approved' ? 'approved' : ($permintaan->status === 'Draft' ? 'draft' : '');
        $statusLabel = $permintaan->status === 'Approved' ? 'Disetujui' : ($permintaan->status === 'Draft' ? 'Draft' : 'Draft');
        @endphp
        <p><span class="info-label">Nomor Permintaan:</span> {{ $permintaan->nomor_surat . '/' . $permintaan->bulan_nomor_surat . '/' . $permintaan->tahun_nomor_surat }}</p>
        <p>
            <span class="info-label">Status:</span>
            <span class="status-badge {{ $statusClass }}">{{ $statusLabel }}</span>
        </p>
        <p><span class="info-label">Tanggal:</span> {{ $tanggal }}</p>
        <table class="main-table">
            <thead>
                <tr>
                    <th>No</th>
                    <th>Nama Barang</th>
                    <th>Merk</th>
                    <th>Jumlah Booking</th>
                    <th>Jumlah Disetujui</th>
                    <th>Satuan</th>
                </tr>
            </thead>
            <tbody>
                @foreach($permintaan->items as $idx => $item)
                <tr>
                    <td>{{ $idx + 1 }}</td>
                    <td>{{ $item->barang->nama_barang ?? '-' }}</td>
                    <td>{{ $item->barang->merk ?? '-' }}</td>
                    <td>{{ $item->jumlah_booking }}</td>
                    <td>{{ $item->jumlah_disetujui }}</td>
                    <td>{{ $item->barang->satuan ?? '-' }}</td>
                </tr>
                @endforeach
            </tbody>
        </table>
        <table class="footer-table">
            <tr>
                <td>
                    <div class="footer-title">Mengetahui,<br>Kepala Subbagian Umum</div>
                    <div class="footer-ttd"></div>
                    <div class="footer-name">Lyra Ornila</div>
                </td>

                <td>
                    <div class="footer-title">Sawahlunto, {{ $footerTanggal }}<br>Pemohon</div>
                    <div class="footer-ttd"></div>
                    <div class="footer-name">{{ $permintaan->user->name ?? '-' }}</div>
                </td>
            </tr>
            <br>
            <tr>
                <td>
                    <div class="footer-title">Operator BMN</div>
                    <div class="footer-ttd"></div>
                    <div class="footer-name">Ichlisa Amalia Andri.</div>
                </td>
                <td>
                    <div class="footer-title">Menyetujui<br>Kepala Badan Pusat Statistik<br>Kota Sawahlunto</div>
                    <div class="footer-ttd"></div>
                    <div class="footer-name">Arieswaty</div>
                </td>
            </tr>
        </table>
        <div class="page-footer">
            Badan Pusat Statistik Kota Sawahlunto. Jl. Bagindo Aziz Chan, Kel. Aur Mulyo, Kec. Lembah Segar, Kota Sawahlunto.<br>
            Telepon: (0754) 61049 Pos-el sawahlunto@bps.go.id
        </div>
    </div>
</body>

</html>