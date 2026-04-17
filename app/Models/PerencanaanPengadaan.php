<?php

namespace App\Models;

use App\Traits\HasHashId;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PerencanaanPengadaan extends Model
{
    use HasHashId;

    protected $table = 'perencanaan_pengadaan';

    protected $appends = ['hash_id'];

    protected $fillable = [
        'created_by',
        'judul',
        'deskripsi',
        'status',
        'approved_by',
        'approved_at',
        'catatan_ppk',
        'total_estimated_value',
    ];

    protected function casts(): array
    {
        return [
            'approved_at' => 'datetime',
            'total_estimated_value' => 'decimal:2',
        ];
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
        return $this->hasMany(PerencanaanPengadaanItem::class);
    }

    public function pelaksanaan(): HasOne
    {
        return $this->hasOne(PelaksanaanPengadaan::class);
    }

    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isSubmitted(): bool
    {
        return $this->status === 'submitted';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }

    public function submit(): bool
    {
        if (! $this->isDraft()) {
            return false;
        }

        return $this->update(['status' => 'submitted']);
    }

    public function approve(User $approver, ?string $catatan = null): bool
    {
        if (! $this->isSubmitted()) {
            return false;
        }

        return $this->update([
            'status' => 'approved',
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'catatan_ppk' => $catatan,
        ]);
    }

    public function reject(User $approver, ?string $catatan = null): bool
    {
        if (! $this->isSubmitted()) {
            return false;
        }

        return $this->update([
            'status' => 'rejected',
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'catatan_ppk' => $catatan,
        ]);
    }

    public function cancel(): bool
    {
        // Can cancel if draft, submitted, or rejected (being revised)
        if ($this->isApproved() || $this->isCancelled()) {
            return false;
        }

        return $this->update(['status' => 'cancelled']);
    }

    public function reopen(): bool
    {
        // Can reopen if rejected - goes back to draft for revision
        if (! $this->isRejected()) {
            return false;
        }

        return $this->update([
            'status' => 'draft',
            'approved_by' => null,
            'approved_at' => null,
            'catatan_ppk' => null,
        ]);
    }

    public function calculateTotal(): void
    {
        $total = $this->items()->sum('total_estimated_price');
        $this->update(['total_estimated_value' => $total]);
    }
}
