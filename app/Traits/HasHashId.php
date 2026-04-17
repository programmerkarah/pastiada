<?php

namespace App\Traits;

use App\Services\HashIdService;

trait HasHashId
{
    /**
     * Get the hashed ID for this model.
     */
    public function getHashIdAttribute(): string
    {
        return app(HashIdService::class)->encode($this->id);
    }

    /**
     * Resolve the model for a bound value (route model binding).
     *
     * @param  mixed  $value
     * @param  string|null  $field
     * @return \Illuminate\Database\Eloquent\Model|null
     */
    public function resolveRouteBinding($value, $field = null)
    {
        // First try to decode as hash ID
        $hashService = app(HashIdService::class);
        $decodedId = $hashService->decode($value);

        if ($decodedId !== null) {
            return $this->where('id', $decodedId)->firstOrFail();
        }

        // Fallback to regular ID lookup for backward compatibility during transition
        // (can be removed later if desired)
        if (is_numeric($value)) {
            return $this->where('id', $value)->firstOrFail();
        }

        abort(404);
    }

    /**
     * Get the route key for the model.
     */
    public function getRouteKey(): string
    {
        return $this->hash_id;
    }
}
