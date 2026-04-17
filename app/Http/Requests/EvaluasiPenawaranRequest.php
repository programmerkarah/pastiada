<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class EvaluasiPenawaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'negosiasi_ids' => 'required|array|min:1',
            'negosiasi_ids.*' => 'required|integer|exists:calon_penyedia,id',
        ];
    }

    public function messages(): array
    {
        return [
            'negosiasi_ids.required' => 'Pilih minimal 1 calon penyedia untuk negosiasi',
            'negosiasi_ids.min' => 'Pilih minimal 1 calon penyedia untuk negosiasi',
        ];
    }
}
