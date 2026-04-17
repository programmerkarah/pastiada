<?php

namespace App\Models;

use App\Traits\HasHashId;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsulanPengadaan extends Model
{
    use HasHashId;

    protected $table = 'usulan_pengadaan';

    protected $fillable = [
        'user_id',
        'judul',
        'keterangan',
        'status',
        'submitted_at',
        'reviewed_by',
        'reviewed_at',
        'catatan_reviewer',
    ];

    /**
     * The accessors to append to the model's array form.
     *
     * @var array<string>
     */
    protected $appends = ['hash_id'];

    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(UsulanPengadaanItem::class);
    }

    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isSubmitted(): bool
    {
        return $this->status === 'diajukan';
    }

    public function isReviewed(): bool
    {
        return in_array($this->status, ['direview', 'disetujui', 'ditolak']);
    }

    public function submit(): bool
    {
        if (! $this->isDraft()) {
            return false;
        }

        return $this->update([
            'status' => 'diajukan',
            'submitted_at' => now(),
        ]);
    }

    public function markAsReviewed(User $reviewer, ?string $catatan = null): bool
    {
        if (! $this->isSubmitted()) {
            return false;
        }

        // Determine final status based on items
        $items = $this->items;
        $allApproved = $items->every(fn ($item) => $item->status === 'approved');
        $allRejected = $items->every(fn ($item) => $item->status === 'rejected');

        $status = match (true) {
            $allApproved => 'disetujui',
            $allRejected => 'ditolak',
            default => 'direview', // partial
        };

        return $this->update([
            'status' => $status,
            'reviewed_by' => $reviewer->id,
            'reviewed_at' => now(),
            'catatan_reviewer' => $catatan,
        ]);
    }
}
