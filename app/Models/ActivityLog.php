<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

class ActivityLog extends Model
{
    protected $fillable = [
        'user_id',
        'user_name',
        'action',
        'type',
        'description',
        'status',
        'ip_address',
        'user_agent',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Log activity helper method
     */
    public static function log(string $action, string $type, string $description, string $status = 'success', ?array $metadata = null): void
    {
        /** @var \App\Models\User|null $user */
        $user = Auth::user();

        $payload = [
            'user_id' => $user?->id,
            'user_name' => $user?->name ?? 'System',
            'action' => $action,
            'type' => $type,
            'description' => $description,
            'status' => $status,
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'metadata' => $metadata,
        ];

        try {
            self::create($payload);
        } catch (Throwable $exception) {
            Log::error('Failed to persist activity log', [
                'activity_log_payload' => $payload,
                'activity_log_exception' => $exception->getMessage(),
                'activity_log_exception_class' => $exception::class,
            ]);
        }
    }
}
