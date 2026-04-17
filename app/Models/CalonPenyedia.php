<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CalonPenyedia extends Model
{
    protected $table = 'calon_penyedia';

    protected $fillable = [
        'pelaksanaan_pengadaan_id',
        'nama',
        'jenis_badan_usaha',
        'nama_pemilik',
        'npwp',
        'kontak',
        'is_whatsapp',
        'nomor_rekening',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'is_whatsapp' => 'boolean',
        ];
    }

    public static array $jenisBadanUsahaOptions = [
        'Perorangan',
        'CV',
        'PT',
        'Firma',
        'PT Perorangan',
        'BUMN',
        'BUMD',
        'BUMDes',
        'Koperasi',
    ];

    public function pelaksanaanPengadaan(): BelongsTo
    {
        return $this->belongsTo(PelaksanaanPengadaan::class);
    }

    public function penawaran(): HasMany
    {
        return $this->hasMany(PenawaranPenyedia::class);
    }

    public function isKandidat(): bool
    {
        return $this->status === 'kandidat';
    }

    public function isNegosiasi(): bool
    {
        return $this->status === 'negosiasi';
    }

    public function isTerpilih(): bool
    {
        return $this->status === 'terpilih';
    }
}
