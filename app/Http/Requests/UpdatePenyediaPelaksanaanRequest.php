<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePenyediaPelaksanaanRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'penyedia_name' => 'required|string|max:255',
            'contract_number' => 'required|string|max:255',
            'contract_date' => 'required|date',
            'keterangan' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'penyedia_name.required' => 'Nama penyedia harus diisi',
            'contract_number.required' => 'Nomor kontrak harus diisi',
            'contract_date.required' => 'Tanggal kontrak harus diisi',
        ];
    }
}
