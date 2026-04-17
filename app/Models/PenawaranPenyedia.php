<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PenawaranPenyedia extends Model
{
    protected $table = 'penawaran_penyedia';

    protected $fillable = [
        'calon_penyedia_id',
        'pelaksanaan_pengadaan_item_id',
        'harga_penawaran',
        'harga_negosiasi',
    ];

    protected function casts(): array
    {
        return [
            'harga_penawaran' => 'decimal:2',
            'harga_negosiasi' => 'decimal:2',
        ];
    }

    public function calonPenyedia(): BelongsTo
    {
        return $this->belongsTo(CalonPenyedia::class);
    }

    public function pelaksanaanPengadaanItem(): BelongsTo
    {
        return $this->belongsTo(PelaksanaanPengadaanItem::class);
    }
}
