<?php

namespace App\Services;

use Hashids\Hashids;

class HashIdService
{
    protected Hashids $hashids;

    public function __construct()
    {
        // Use a secret salt from env, with a fallback
        $salt = config('app.key').'_usulan_hash';
        $minLength = 10;

        $this->hashids = new Hashids($salt, $minLength);
    }

    /**
     * Encode a numeric ID to a hash string.
     */
    public function encode(int $id): string
    {
        return $this->hashids->encode($id);
    }

    /**
     * Decode a hash string back to a numeric ID.
     */
    public function decode(string $hash): ?int
    {
        $decoded = $this->hashids->decode($hash);

        return $decoded[0] ?? null;
    }

    /**
     * Encode multiple IDs.
     *
     * @param  array<int>  $ids
     */
    public function encodeMultiple(array $ids): string
    {
        return $this->hashids->encode(...$ids);
    }

    /**
     * Decode to multiple IDs.
     *
     * @return array<int>
     */
    public function decodeMultiple(string $hash): array
    {
        return $this->hashids->decode($hash);
    }
}
