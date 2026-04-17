<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FormPermintaan extends Model
{
    use HasFactory;

    protected $table = 'form_permintaan';

    protected $fillable = [
        'user_id',
        'nomor_surat',
        'bulan_nomor_surat',
        'tahun_nomor_surat',
        'tim',
        'jumlah_booking',
        'operator_approved_by',
        'status',
        'is_hidden_by_user',
    ];

    protected function casts(): array
    {
        return [
            'is_hidden_by_user' => 'boolean',
        ];
    }

    // 🔗 Relasi ke User yang membuat permintaan
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // 🔗 Relasi ke Barang yang diminta
    public function barang()
    {
        return $this->belongsTo(Persediaan::class, 'id_barang');
    }

    // 🔗 Relasi ke Operator yang menyetujui
    public function operator()
    {
        return $this->belongsTo(User::class, 'operator_approved_by');
    }

    public function items()
    {
        return $this->hasMany(PermintaanItem::class, 'form_permintaan_id', 'id');
    }

    public function generateNomor()
    {
        $bulan = now()->format('m');
        $tahun = now()->format('Y');

        // Get the last nomor_surat for this month and year
        $last = self::where('bulan_nomor_surat', $bulan)
            ->where('tahun_nomor_surat', $tahun)
            ->orderBy('nomor_surat', 'desc')
            ->lockForUpdate()
            ->first();

        if ($last) {
            return $last->nomor_surat + 1;
        }

        return 1;
    }
}
