<?php

namespace App\Http\Requests\Persediaan;

use App\Http\Requests\BaseFormRequest;

class UpdateBarangRequest extends BaseFormRequest
{
    public function authorize(): bool
    {
        return in_array($this->session()->get('active_role'), ['Admin', 'Operator', 'Verifikator'], true);
    }

    /**
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'nama_barang' => ['required', 'string', 'max:255'],
            'merk' => ['required', 'string', 'max:255'],
            'kategori' => ['required', 'string', 'max:255'],
            'satuan' => ['required', 'string', 'max:255'],
            'stok_barang' => ['required', 'integer', 'min:0'],
            'kodefikasi_barang' => ['nullable', 'string', 'max:100'],
            'kode_barang' => ['nullable', 'string', 'max:50'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nama_barang.required' => 'Nama barang wajib diisi.',
            'merk.required' => 'Merk barang wajib diisi.',
            'kategori.required' => 'Kategori barang wajib diisi.',
            'satuan.required' => 'Satuan barang wajib diisi.',
            'stok_barang.required' => 'Stok barang wajib diisi.',
            'stok_barang.integer' => 'Stok barang harus berupa angka bulat.',
            'stok_barang.min' => 'Stok barang tidak boleh kurang dari 0.',
        ];
    }
}
