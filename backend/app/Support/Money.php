<?php

namespace App\Support;

/** Adds and multiplies MAD amounts in whole centimes, avoiding rounding errors. */
final class Money
{
    public static function cents(string|int|float|null $amount): int
    {
        return (int) round((float) $amount * 100);
    }

    public static function decimal(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }
}
