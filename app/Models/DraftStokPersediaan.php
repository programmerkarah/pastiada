<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DraftStokPersediaan extends Model
{
    protected $table = 'draft_stok_persediaan';

    protected $fillable = [
        'id_barang',
        'nama_barang',
        'merk',
        'kategori',
        'satuan',
        'jumlah_tambahan',
        'jumlah_barang',
        'created_by',
        'approved_by',
        'status_draft',
    ];
}
