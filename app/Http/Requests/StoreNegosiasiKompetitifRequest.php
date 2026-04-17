<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreNegosiasiKompetitifRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'penawaran' => 'required|array',
            'penawaran.*.calon_penyedia_id' => 'required|integer|exists:calon_penyedia,id',
            'penawaran.*.pelaksanaan_pengadaan_item_id' => 'required|integer|exists:pelaksanaan_pengadaan_items,id',
            'penawaran.*.harga_negosiasi' => 'required|numeric|min:0',
        ];
    }

    public function messages(): array
    {
        return [
            'penawaran.required' => 'Data harga negosiasi harus diisi',
            'penawaran.*.harga_negosiasi.required' => 'Harga negosiasi harus diisi',
            'penawaran.*.harga_negosiasi.numeric' => 'Harga negosiasi harus berupa angka',
            'penawaran.*.harga_negosiasi.min' => 'Harga negosiasi tidak boleh negatif',
        ];
    }
}
