<?php

namespace App\Support;

final class MoroccanPhone
{
    public const PATTERN = '/^\+212[567]\d{8}$/D';

    /** Turn 06 12 34 56 78 or +212 612345678 into +212612345678. Anything else is returned as is. */
    public static function normalize(mixed $phone): mixed
    {
        if (! is_string($phone)) {
            return $phone;
        }

        $compact = preg_replace('/[\s.\-()]+/', '', $phone);

        return preg_match('/^(?:0|\+212)([567]\d{8})$/D', (string) $compact, $matches)
            ? '+212'.$matches[1]
            : $phone;
    }
}
