<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class InitPemilihanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'mode_pemilihan' => 'required|in:kompetitif,tunggal',
        ];
    }

    public function messages(): array
    {
        return [
            'mode_pemilihan.required' => 'Mode pemilihan harus dipilih',
            'mode_pemilihan.in' => 'Mode pemilihan tidak valid',
        ];
    }
}
