<!DOCTYPE html>
<html>
<head>
    <title>Form Permintaan Nomor: {{ $permintaan->nomor_surat }}</title>
    <style>
        table {
            border-collapse: collapse;
            width: 100%;
        }
        th, td {
            border: 1px solid black;
            padding: 8px;
            text-align: left;
        }
    </style>
</head>
<body>
    <h1>Form Permintaan Nomor: {{ $permintaan->nomor_surat }}</h1>
    <table>
        <tr>
            <th>Nomor Surat</th>
            <th>Tim</th>
            <th>Status</th>
        <th>Tanggal</th>
    </tr>
    <tr>
        <td>{{ $permintaan->nomor_surat }}</td>
        <td>{{ $permintaan->tim }}</td>
        <td>{{ $permintaan->status }}</td>
        <td>{{ $permintaan->created_at }}</td>
    </tr>
</table>
<table>
    <tr>
        <th>No</th>
        <th>Nama Barang</th>
        <th>Jumlah Booking</th>
        <th>Jumlah Disetujui</th>
        <th>Satuan</th>
    </tr>
    @foreach($permintaan->items as $idx => $item)
    <tr>
        <td>{{ $idx + 1 }}</td>
        <td>{{ $item->barang->nama_barang ?? '-' }}</td>
        <td>{{ $item->jumlah_booking }}</td>
        <td>{{ $item->jumlah_disetujui }}</td>
        <td>{{ $item->barang->satuan ?? '-' }}</td>
    </tr>
    @endforeach
</table>