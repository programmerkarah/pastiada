<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PermintaanItem extends Model
{
    use HasFactory;

    protected $table = 'permintaan_items';

    protected $primaryKey = 'id_booking';

    protected $fillable = [
        'form_permintaan_id',
        'id_barang',
        'jumlah_booking',
        'stok_tersedia_snapshot',
        'jumlah_disetujui',
        'jumlah_akhir',
    ];

    public function form()
    {
        return $this->belongsTo(FormPermintaan::class, 'form_permintaan_id');
    }

    public function barang()
    {
        return $this->belongsTo(Persediaan::class, 'id_barang', 'id_barang');
    }
}
