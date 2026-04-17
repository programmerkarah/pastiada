<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TetapkanPenyediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'calon_penyedia_id' => 'required|integer|exists:calon_penyedia,id',
            'contract_number' => 'required|string|max:255|unique:pelaksanaan_pengadaan,contract_number',
            'contract_date' => 'required|date',
            'keterangan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'calon_penyedia_id.required' => 'Penyedia harus dipilih',
            'contract_number.required' => 'Nomor kontrak harus diisi',
            'contract_number.unique' => 'Nomor kontrak sudah digunakan pada pelaksanaan lain',
            'contract_date.required' => 'Tanggal kontrak harus diisi',
        ];
    }
}
