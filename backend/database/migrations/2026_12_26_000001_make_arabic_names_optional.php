<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** The store is in French and English only. Arabic text already saved stays, but nothing reads it. */
return new class extends Migration
{
    private const TABLES = ['categories', 'products', 'packs', 'cities'];

    public function up(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->string('name_ar')->nullable()->change());
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $table) {
            DB::table($table)->whereNull('name_ar')->update(['name_ar' => DB::raw('name_fr')]);
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->string('name_ar')->nullable(false)->change());
        }
    }
};
