<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VerifyHandoverRequest extends FormRequest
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
        $rules = [
            'verification_method' => 'required|in:system_tally,manual',
        ];

        // Manual verification requires file upload
        if ($this->input('verification_method') === 'manual') {
            $rules['is_match'] = 'required|boolean';
            $rules['verification_document'] = 'required|file|mimes:pdf,jpg,jpeg,png|max:2048';
        }

        // System tally verification
        if ($this->input('verification_method') === 'system_tally') {
            $rules['items'] = 'required|array';
            $rules['items.*.item_id'] = 'required|exists:pelaksanaan_pengadaan_items,id';
            $rules['items.*.qty_tally_count'] = 'required|integer|min:0';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'verification_method.required' => 'Metode verifikasi harus dipilih',
            'verification_method.in' => 'Metode verifikasi tidak valid',
            'verification_document.required' => 'Dokumen verifikasi harus diunggah untuk metode manual',
            'verification_document.file' => 'Dokumen verifikasi harus berupa file',
            'verification_document.mimes' => 'Dokumen verifikasi harus berformat PDF, JPG, JPEG, atau PNG',
            'is_match.required' => 'Status kesesuaian harus dipilih',
        ];
    }
}
