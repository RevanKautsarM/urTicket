<?php

namespace App\Services;

class TotpService
{
    /**
     * Generate an 8-character TOTP token using HMAC-SHA256.
     */
    public static function generateToken(string $secretKey, int $timeWindow): string
    {
        return substr(hash_hmac('sha256', (string) $timeWindow, $secretKey), 0, 8);
    }

    /**
     * Get the current time window for a given interval (default 30s).
     */
    public static function getCurrentWindow(int $interval = 30): int
    {
        return (int) floor(time() / $interval);
    }
}
