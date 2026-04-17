<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TransferStok extends Model
{
    protected $table = 'transfer_stok';

    protected $fillable = [
        'pelaksanaan_pengadaan_id',
        'created_by',
        'verified_by',
        'status',
        'keterangan',
        'submitted_at',
        'verified_at',
        'catatan_verifikator',
        'is_auto_verified',
    ];

    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
            'verified_at' => 'datetime',
            'is_auto_verified' => 'boolean',
        ];
    }

    public function pelaksanaanPengadaan(): BelongsTo
    {
        return $this->belongsTo(PelaksanaanPengadaan::class);
    }

    public function pelaksanaan(): BelongsTo
    {
        return $this->pelaksanaanPengadaan();
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function operator(): BelongsTo
    {
        return $this->creator();
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransferStokItem::class);
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isVerified(): bool
    {
        return $this->status === 'verified';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function verify(User $verifier, ?string $catatan = null): bool
    {
        if (! $this->isPending()) {
            return false;
        }

        $updated = $this->update([
            'status' => 'verified',
            'verified_by' => $verifier->id,
            'verified_at' => now(),
            'catatan_verifikator' => $catatan,
        ]);

        if ($updated) {
            $this->applyToStock();
        }

        return $updated;
    }

    public function reject(User $verifier, ?string $catatan = null): bool
    {
        if (! $this->isPending()) {
            return false;
        }

        return $this->update([
            'status' => 'rejected',
            'verified_by' => $verifier->id,
            'verified_at' => now(),
            'catatan_verifikator' => $catatan,
        ]);
    }

    protected function applyToStock(): void
    {
        foreach ($this->items as $item) {
            if ($item->persediaan_id) {
                $persediaan = Persediaan::find($item->persediaan_id);
                if ($persediaan) {
                    $persediaan->increment('stok_barang', $item->qty);
                    $persediaan->increment('stok_tersedia', $item->qty);
                }

                continue;
            }

            $newPersediaan = Persediaan::query()->create([
                'kode_barang' => '',
                'kodefikasi_barang' => null,
                'nama_barang' => $item->nama_barang,
                'merk' => $item->merk ?: '-',
                'kategori' => $item->jenis ?: 'Lainnya',
                'satuan' => $item->unit,
                'stok_barang' => $item->qty,
                'stok_tersedia' => $item->qty,
                'stok_booking' => 0,
                'created_by' => $this->created_by,
                'updated_by' => $this->created_by,
                'approved_by' => $this->verified_by,
                'approved_at' => now(),
                'flag_active' => 1,
                'flag_revisi' => 0,
                'flag_ditolak' => 0,
            ]);

            $item->update(['persediaan_id' => $newPersediaan->id_barang]);
        }
    }
}
