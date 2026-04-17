<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTransferStokRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'keterangan' => 'nullable|string',
            'submit_for_verification' => 'nullable|boolean',
            'items' => 'required|array|min:1',
            'items.*.pelaksanaan_pengadaan_item_id' => 'required|exists:pelaksanaan_pengadaan_items,id',
            'items.*.persediaan_id' => 'nullable|exists:stok_persediaan,id_barang',
            'items.*.nama_barang' => 'required|string|max:255',
            'items.*.merk' => 'nullable|string|max:255',
            'items.*.jenis' => 'nullable|string|max:255',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.unit' => 'required|string|max:50',
            'items.*.keterangan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Item transfer harus tersedia',
            'items.*.nama_barang.required' => 'Nama barang harus diisi',
            'items.*.qty.required' => 'Jumlah barang harus diisi',
            'items.*.unit.required' => 'Satuan harus diisi',
        ];
    }
}
