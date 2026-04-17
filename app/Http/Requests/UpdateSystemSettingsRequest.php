<?php

namespace App\Http\Requests;

/**
 * Form request for updating system settings.
 *
 * Extends BaseFormRequest to automatically log validation failures
 * for admin review and troubleshooting.
 */
class UpdateSystemSettingsRequest extends BaseFormRequest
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
            'app_name' => ['required', 'string', 'max:255'],
            'app_description' => ['required', 'string', 'max:1000'],
            'items_per_page' => ['required', 'in:10,25,50,100'],
            'enable_notifications' => ['boolean'],
            'enable_2fa' => ['boolean'],
            'maintenance_mode' => ['boolean'],
            'maintenance_message' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * Get custom error messages for validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'app_name.required' => 'Nama aplikasi wajib diisi.',
            'app_name.max' => 'Nama aplikasi maksimal 255 karakter.',
            'app_description.required' => 'Deskripsi aplikasi wajib diisi.',
            'app_description.max' => 'Deskripsi aplikasi maksimal 1000 karakter.',
            'items_per_page.required' => 'Items per page wajib dipilih.',
            'items_per_page.in' => 'Items per page tidak valid.',
            'maintenance_message.max' => 'Informasi maintenance maksimal 1000 karakter.',
        ];
    }
}
