<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePenawaranRequest extends FormRequest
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
            'penawaran.*.harga_penawaran' => 'required|numeric|min:0',
        ];
    }

    public function messages(): array
    {
        return [
            'penawaran.required' => 'Data penawaran harus diisi',
            'penawaran.*.harga_penawaran.required' => 'Harga penawaran harus diisi',
            'penawaran.*.harga_penawaran.numeric' => 'Harga penawaran harus berupa angka',
            'penawaran.*.harga_penawaran.min' => 'Harga penawaran tidak boleh negatif',
        ];
    }
}
