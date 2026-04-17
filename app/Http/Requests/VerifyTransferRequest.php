<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VerifyTransferRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'action' => 'required|in:approve,reject',
            'catatan_verifikator' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'action.required' => 'Action harus dipilih',
            'action.in' => 'Action harus approve atau reject',
        ];
    }
}
