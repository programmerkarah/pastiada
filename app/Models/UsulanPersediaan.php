<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UsulanPersediaan extends Model
{
    protected $table = 'usulan_persediaan';

    protected $fillable = [
        'nama_barang',
        'merk',
        'kategori',
        'satuan',
        'jumlah',
        'user_id',
        // tambahkan field lain jika diperlukan
    ];

    // Relasi ke user (jika ada)
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
