<?php

namespace App\Traits;

use App\Models\ActivityLog;

/**
 * Trait LogsActivity
 *
 * Tambahkan trait ini pada model Eloquent untuk mendapatkan activity logging
 * otomatis pada setiap operasi CREATE, UPDATE, dan DELETE.
 *
 * Contoh penggunaan:
 *   class MyModel extends Model {
 *       use LogsActivity;
 *   }
 */
trait LogsActivity
{
    public static function bootLogsActivity(): void
    {
        static::created(function ($model) {
            ActivityLog::log(
                'Create '.class_basename($model),
                strtolower(class_basename($model)),
                class_basename($model).' baru dibuat (ID: '.$model->getKey().')',
                'success',
                ['model' => class_basename($model), 'id' => $model->getKey()]
            );
        });

        static::updated(function ($model) {
            $dirty = $model->getDirty();
            // Jangan log jika hanya updated_at yang berubah
            if (array_keys($dirty) === ['updated_at']) {
                return;
            }

            ActivityLog::log(
                'Update '.class_basename($model),
                strtolower(class_basename($model)),
                class_basename($model).' diperbarui (ID: '.$model->getKey().')',
                'success',
                ['model' => class_basename($model), 'id' => $model->getKey(), 'fields_changed' => array_keys($dirty)]
            );
        });

        static::deleted(function ($model) {
            ActivityLog::log(
                'Delete '.class_basename($model),
                strtolower(class_basename($model)),
                class_basename($model).' dihapus (ID: '.$model->getKey().')',
                'warning',
                ['model' => class_basename($model), 'id' => $model->getKey()]
            );
        });
    }
}
