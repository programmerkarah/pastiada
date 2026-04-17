<?php

namespace App\Http\Requests;

use App\Models\ActivityLog;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Base form request class that logs validation failures to activity log.
 *
 * Important business logic form requests should extend this class
 * to automatically track validation errors for admin review.
 */
abstract class BaseFormRequest extends FormRequest
{
    /**
     * Handle a failed validation attempt and log it to activity log.
     */
    protected function failedValidation(Validator $validator): void
    {
        $routeName = $this->route()?->getName();
        $errors = $validator->errors();
        $errorMessages = [];

        // Get first 3 error messages for description
        foreach ($errors->messages() as $field => $messages) {
            foreach ($messages as $message) {
                $errorMessages[] = $message;
                if (count($errorMessages) >= 3) {
                    break 2;
                }
            }
        }

        // Create user-friendly description with actual errors
        $friendlyNames = [
            'persediaan.store' => 'Tambah Barang',
            'persediaan.tambah_stok' => 'Tambah Stok',
            'permintaan.store' => 'Buat Permintaan',
            'usulan.store' => 'Buat Usulan',
            'admin.settings.save' => 'Pengaturan Sistem',
        ];
        $formName = $friendlyNames[$routeName] ?? 'Form';

        $totalErrors = count($errors->messages());
        $errorList = implode(', ', $errorMessages);

        if ($totalErrors > 3) {
            $description = "Form '{$formName}' tidak valid: {$errorList}, dan ".($totalErrors - 3).' kesalahan lainnya';
        } else {
            $description = "Form '{$formName}' tidak valid: {$errorList}";
        }

        // Log validation failure to activity log
        ActivityLog::log(
            action: 'Kesalahan Validasi Form',
            type: 'validation',
            description: $description,
            status: 'warning',
            metadata: [
                'errors' => $validator->errors()->toArray(),
                'input' => $this->except(['password', 'password_confirmation', '_token', '_method']),
                'route' => $routeName,
                'url' => $this->fullUrl(),
                'form_request' => class_basename($this),
            ]
        );

        // Continue with normal validation exception
        parent::failedValidation($validator);
    }
}
