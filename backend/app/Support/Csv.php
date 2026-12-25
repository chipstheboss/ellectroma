<?php

namespace App\Support;

/** Writes CSV that Excel opens directly with French or Moroccan settings. */
final class Csv
{
    /** @param  resource  $output */
    public function __construct(private $output)
    {
        // Tells Excel the file is UTF-8, otherwise Arabic is unreadable.
        fwrite($output, "\xEF\xBB\xBF");
    }

    /** @param  list<string|int|null>  $values */
    public function line(array $values): void
    {
        // Customers type some of these values. A quote stops Excel from running one as a formula.
        $values = array_map(
            fn ($value) => preg_match('/^\s*[=+\-@]/', (string) $value) && ! preg_match('/^-\d+(,\d+)?$/D', (string) $value)
                ? "'{$value}"
                : (string) $value,
            $values,
        );

        fputcsv($this->output, $values, ';', '"', '');
    }

    /** With a decimal comma. */
    public static function number(string|float|null $number): string
    {
        return str_replace('.', ',', (string) $number);
    }
}
