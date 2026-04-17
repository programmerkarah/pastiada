<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUsulanPengadaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'judul' => 'required|string|max:255',
            'keterangan' => 'nullable|string',
            'submit_immediately' => 'nullable|boolean',
            'items' => 'required|array|min:1',
            'items.*.nama_barang' => 'required|string|max:255',
            'items.*.spesifikasi' => 'nullable|string',
            'items.*.qty_requested' => 'required|integer|min:1',
            'items.*.unit' => 'required|string|max:50',
            'items.*.estimated_price' => 'nullable|numeric|min:0',
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul usulan harus diisi',
            'items.required' => 'Minimal harus ada 1 item barang',
            'items.min' => 'Minimal harus ada 1 item barang',
            'items.*.nama_barang.required' => 'Nama barang harus diisi',
            'items.*.qty_requested.required' => 'Jumlah barang harus diisi',
            'items.*.qty_requested.min' => 'Jumlah minimal 1',
            'items.*.unit.required' => 'Satuan harus diisi',
        ];
    }
}
