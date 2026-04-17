<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsulanPengadaanItem extends Model
{
    protected $table = 'usulan_pengadaan_items';

    protected $fillable = [
        'usulan_pengadaan_id',
        'nama_barang',
        'spesifikasi',
        'qty_requested',
        'qty_approved',
        'unit',
        'estimated_price',
        'status',
        'catatan_ppk',
    ];

    protected function casts(): array
    {
        return [
            'qty_requested' => 'integer',
            'qty_approved' => 'integer',
            'estimated_price' => 'decimal:2',
        ];
    }

    public function usulanPengadaan(): BelongsTo
    {
        return $this->belongsTo(UsulanPengadaan::class);
    }

    public function perencanaanItems(): HasMany
    {
        return $this->hasMany(PerencanaanPengadaanItem::class);
    }

    public function sourcePerencanaanItems(): BelongsToMany
    {
        return $this->belongsToMany(
            PerencanaanPengadaanItem::class,
            'perencanaan_pengadaan_item_sources',
            'usulan_pengadaan_item_id',
            'perencanaan_pengadaan_item_id',
        )->withTimestamps();
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isPartial(): bool
    {
        return $this->status === 'partial';
    }

    public function approve(?int $qty = null, ?string $catatan = null): bool
    {
        $approved_qty = $qty ?? $this->qty_requested;

        return $this->update([
            'qty_approved' => $approved_qty,
            'status' => $approved_qty >= $this->qty_requested ? 'approved' : 'partial',
            'catatan_ppk' => $catatan,
        ]);
    }

    public function reject(?string $catatan = null): bool
    {
        return $this->update([
            'qty_approved' => 0,
            'status' => 'rejected',
            'catatan_ppk' => $catatan,
        ]);
    }
}
