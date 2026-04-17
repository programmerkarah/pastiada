<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePelaksanaanPengadaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'perencanaan_pengadaan_id' => 'required|exists:perencanaan_pengadaan,id',
            'keterangan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'perencanaan_pengadaan_id.required' => 'Perencanaan harus dipilih',
            'perencanaan_pengadaan_id.exists' => 'Perencanaan tidak ditemukan',
        ];
    }
}
