<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SetHargaNegosiasiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'contract_number' => 'required|string|max:255|unique:pelaksanaan_pengadaan,contract_number',
            'contract_date' => 'required|date',
            'keterangan' => 'nullable|string',
            'harga' => 'required|array',
            'harga.*.pelaksanaan_pengadaan_item_id' => 'required|integer|exists:pelaksanaan_pengadaan_items,id',
            'harga.*.harga_negosiasi' => 'required|numeric|min:0',
        ];
    }

    public function messages(): array
    {
        return [
            'contract_number.required' => 'Nomor kontrak harus diisi',
            'contract_number.unique' => 'Nomor kontrak sudah digunakan pada pelaksanaan lain',
            'contract_date.required' => 'Tanggal kontrak harus diisi',
            'harga.required' => 'Harga negosiasi harus diisi',
            'harga.*.harga_negosiasi.required' => 'Harga negosiasi untuk setiap barang harus diisi',
            'harga.*.harga_negosiasi.numeric' => 'Harga negosiasi harus berupa angka',
            'harga.*.harga_negosiasi.min' => 'Harga negosiasi tidak boleh negatif',
        ];
    }
}
