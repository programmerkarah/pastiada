<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PelaksanaanPengadaanItem extends Model
{
    protected $table = 'pelaksanaan_pengadaan_items';

    protected $fillable = [
        'pelaksanaan_pengadaan_id',
        'perencanaan_pengadaan_item_id',
        'qty',
        'unit_price',
        'total_price',
        'qty_received',
        'qty_tally_count',
        'is_verified',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
            'unit_price' => 'decimal:2',
            'total_price' => 'decimal:2',
            'qty_received' => 'integer',
            'qty_tally_count' => 'integer',
            'is_verified' => 'boolean',
        ];
    }

    public function pelaksanaanPengadaan(): BelongsTo
    {
        return $this->belongsTo(PelaksanaanPengadaan::class);
    }

    public function perencanaanPengadaanItem(): BelongsTo
    {
        return $this->belongsTo(PerencanaanPengadaanItem::class);
    }

    public function transferStokItems(): HasMany
    {
        return $this->hasMany(TransferStokItem::class);
    }

    protected static function booted(): void
    {
        static::saving(function (PelaksanaanPengadaanItem $item) {
            $item->total_price = $item->qty * $item->unit_price;
        });
    }
}
