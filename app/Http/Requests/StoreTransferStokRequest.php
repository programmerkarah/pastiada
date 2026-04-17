<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreTransferStokRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'pelaksanaan_pengadaan_id' => 'required|exists:pelaksanaan_pengadaan,id',
            'keterangan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'pelaksanaan_pengadaan_id.required' => 'Pelaksanaan pengadaan harus dipilih',
        ];
    }
}
