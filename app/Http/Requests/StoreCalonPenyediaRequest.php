<?php

namespace App\Http\Requests;

use App\Models\CalonPenyedia;
use Illuminate\Foundation\Http\FormRequest;

class StoreCalonPenyediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $jenisList = implode(',', CalonPenyedia::$jenisBadanUsahaOptions);

        return [
            'nama' => 'required|string|max:255',
            'jenis_badan_usaha' => 'required|string|in:'.$jenisList,
            'nama_pemilik' => 'required|string|max:255',
            'npwp' => 'nullable|string|max:50',
            'kontak' => 'required|string|max:50',
            'is_whatsapp' => 'boolean',
            'nomor_rekening' => 'nullable|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'nama.required' => 'Nama penyedia harus diisi',
            'jenis_badan_usaha.required' => 'Jenis badan usaha harus dipilih',
            'jenis_badan_usaha.in' => 'Jenis badan usaha tidak valid',
            'nama_pemilik.required' => 'Nama pemilik harus diisi',
            'kontak.required' => 'Nomor kontak harus diisi',
        ];
    }
}
