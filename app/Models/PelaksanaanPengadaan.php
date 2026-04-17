<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PelaksanaanPengadaan extends Model
{
    protected $table = 'pelaksanaan_pengadaan';

    protected $fillable = [
        'perencanaan_pengadaan_id',
        'created_by',
        'approved_by',
        'status',
        'mode_pemilihan',
        'tahap_pemilihan',
        'penyedia_name',
        'contract_number',
        'contract_date',
        'received_date',
        'total_value',
        'keterangan',
        'verification_method',
        'verification_document',
        'verification_completed_at',
        'control_sheet_printed_at',
    ];

    protected function casts(): array
    {
        return [
            'contract_date' => 'date',
            'received_date' => 'date',
            'total_value' => 'decimal:2',
            'verification_completed_at' => 'datetime',
            'control_sheet_printed_at' => 'datetime',
        ];
    }

    public function perencanaanPengadaan(): BelongsTo
    {
        return $this->belongsTo(PerencanaanPengadaan::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PelaksanaanPengadaanItem::class);
    }

    public function calonPenyedia(): HasMany
    {
        return $this->hasMany(CalonPenyedia::class);
    }

    public function transferStok(): HasOne
    {
        return $this->hasOne(TransferStok::class);
    }

    public function isPerencanaan(): bool
    {
        return $this->status === 'perencanaan';
    }

    public function isPemilihanPenyedia(): bool
    {
        return $this->status === 'pemilihan_penyedia';
    }

    public function isSerahTerima(): bool
    {
        return $this->status === 'serah_terima';
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function advanceStatus(): bool
    {
        $statusFlow = [
            'perencanaan' => 'pemilihan_penyedia',
            'pemilihan_penyedia' => 'serah_terima',
            'serah_terima' => 'completed',
        ];

        if (! isset($statusFlow[$this->status])) {
            return false;
        }

        $updates = ['status' => $statusFlow[$this->status]];

        // When advancing to pemilihan_penyedia, initialize tahap
        if ($this->status === 'perencanaan') {
            $updates['tahap_pemilihan'] = 'input_penyedia';
        }

        return $this->update($updates);
    }

    public function isPemilihanComplete(): bool
    {
        if ($this->mode_pemilihan === 'tunggal') {
            $calon = $this->calonPenyedia()->first();

            return $calon && $calon->isTerpilih() &&
                   $this->items()->whereNull('unit_price')->count() === 0;
        }

        // kompetitif: must have a terpilih penyedia
        return $this->calonPenyedia()->where('status', 'terpilih')->exists();
    }

    public function calculateTotal(): void
    {
        $total = $this->items()->sum('total_price');
        $this->update(['total_value' => $total]);
    }

    public function allItemsVerified(): bool
    {
        return $this->items()->where('is_verified', false)->count() === 0 &&
               $this->items()->count() > 0;
    }

    public function canCompleteVerification(): bool
    {
        return $this->isSerahTerima() && $this->allItemsVerified();
    }
}
