<?php

namespace App\Services;

use App\Support\Csv;

/** Writes one table of the sales report as CSV. It contains costs, so it is only for the store. */
class ReportExportService
{
    private const COLUMNS = [
        'timeline' => ['from', 'to', 'orders', 'delivered', 'revenue', 'profit'],
        'items' => ['name', 'type', 'units', 'sales', 'cost', 'margin', 'margin_rate'],
        'cities' => ['city', 'orders', 'delivered', 'delivery_rate', 'revenue'],
    ];

    public const TABLES = ['timeline', 'items', 'cities'];

    /**
     * @param  array<string, mixed>  $report
     * @param  resource  $output
     */
    public function write(array $report, string $table, $output): void
    {
        $csv = new Csv($output);
        $csv->line(array_map(fn (string $column) => __("export.report.{$column}"), self::COLUMNS[$table]));

        foreach ($report[$table] as $row) {
            $csv->line(array_map(fn (string $column) => match ($column) {
                'name', 'city' => $row['name_fr'],
                'type' => __("export.types.{$row['type']}"),
                'from', 'to' => $row[$column],
                default => Csv::number($row[$column]),
            }, self::COLUMNS[$table]));
        }
    }
}
