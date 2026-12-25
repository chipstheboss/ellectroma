<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** English is optional, because existing products do not have it yet. Specs hold theirs in JSON. */
return new class extends Migration
{
    private const NAMES = ['categories' => ['name_en'], 'cities' => ['name_en'], 'product_images' => ['alt_en'], 'products' => ['name_en'], 'packs' => ['name_en']];

    private const TEXTS = ['products' => ['description_en', 'box_contents_en'], 'packs' => ['description_en']];

    public function up(): void
    {
        foreach (self::NAMES as $table => $columns) {
            Schema::table($table, function (Blueprint $blueprint) use ($table, $columns) {
                foreach ($columns as $column) {
                    $blueprint->string($column)->nullable();
                }
                foreach (self::TEXTS[$table] ?? [] as $column) {
                    $blueprint->text($column)->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        foreach (self::NAMES as $table => $columns) {
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->dropColumn([...$columns, ...self::TEXTS[$table] ?? []]));
        }
    }
};
