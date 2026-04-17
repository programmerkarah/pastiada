<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Persediaan extends Model
{
    use HasFactory;

    protected $table = 'stok_persediaan';

    protected $primaryKey = 'id_barang';

    protected $fillable = [
        'kategori',
        'merk',
        'kode_barang',
        'kodefikasi_barang',
        'satuan',
        'nama_barang',
        'stok_barang',
        'stok_tersedia',
        'stok_booking',
        'low_stock_threshold',
        'foto_barang',
        'created_by',
        'updated_by',
        'approved_by',
        'flag_active',
        'flag_revisi',
        'flag_ditolak',
    ];

    public function barang()
    {
        return $this->belongsTo(DraftStokPersediaan::class, 'id_barang');
    }
}
