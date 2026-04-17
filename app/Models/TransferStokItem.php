<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransferStokItem extends Model
{
    protected $table = 'transfer_stok_items';

    protected $fillable = [
        'transfer_stok_id',
        'pelaksanaan_pengadaan_item_id',
        'persediaan_id',
        'nama_barang',
        'merk',
        'jenis',
        'qty',
        'unit',
        'keterangan',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
        ];
    }

    public function transferStok(): BelongsTo
    {
        return $this->belongsTo(TransferStok::class);
    }

    public function pelaksanaanPengadaanItem(): BelongsTo
    {
        return $this->belongsTo(PelaksanaanPengadaanItem::class);
    }

    public function persediaan(): BelongsTo
    {
        return $this->belongsTo(Persediaan::class, 'persediaan_id', 'id_barang');
    }

    public function isNewItem(): bool
    {
        return $this->persediaan_id === null;
    }

    public function isExistingItem(): bool
    {
        return $this->persediaan_id !== null;
    }
}
