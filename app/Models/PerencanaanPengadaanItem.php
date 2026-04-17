<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PerencanaanPengadaanItem extends Model
{
    protected $table = 'perencanaan_pengadaan_items';

    protected $fillable = [
        'perencanaan_pengadaan_id',
        'usulan_pengadaan_item_id',
        'nama_barang',
        'spesifikasi',
        'qty',
        'unit',
        'estimated_price',
        'total_estimated_price',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
            'estimated_price' => 'decimal:2',
            'total_estimated_price' => 'decimal:2',
        ];
    }

    public function perencanaanPengadaan(): BelongsTo
    {
        return $this->belongsTo(PerencanaanPengadaan::class);
    }

    public function usulanPengadaanItem(): BelongsTo
    {
        return $this->belongsTo(UsulanPengadaanItem::class);
    }

    public function sourceUsulanItems(): BelongsToMany
    {
        return $this->belongsToMany(
            UsulanPengadaanItem::class,
            'perencanaan_pengadaan_item_sources',
            'perencanaan_pengadaan_item_id',
            'usulan_pengadaan_item_id',
        )->withTimestamps();
    }

    public function pelaksanaanItems(): HasMany
    {
        return $this->hasMany(PelaksanaanPengadaanItem::class);
    }

    protected static function booted(): void
    {
        static::saving(function (PerencanaanPengadaanItem $item) {
            $item->total_estimated_price = $item->qty * $item->estimated_price;
        });
    }
}
