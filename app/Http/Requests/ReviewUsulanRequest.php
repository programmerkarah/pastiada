<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReviewUsulanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'catatan_reviewer' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.id' => 'required|exists:usulan_pengadaan_items,id',
            'items.*.action' => 'required|in:approve,reject',
            'items.*.qty_approved' => 'nullable|integer|min:0',
            'items.*.catatan_ppk' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Data item harus ada',
            'items.*.id.required' => 'ID item harus ada',
            'items.*.id.exists' => 'Item tidak ditemukan',
            'items.*.action.required' => 'Action harus dipilih',
            'items.*.action.in' => 'Action harus approve atau reject',
        ];
    }
}
