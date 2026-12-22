<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Lock every table, including Laravel's own, with no policies.
 *
 * Supabase's public API roles then see no rows. Laravel still works because it
 * connects as the owner of the tables, which row level security does not limit.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->alterEveryTable('enable');
    }

    public function down(): void
    {
        $this->alterEveryTable('disable');
    }

    private function alterEveryTable(string $action): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $tables = DB::table('pg_tables')
            ->whereRaw('schemaname = current_schema()')
            ->pluck('tablename');

        foreach ($tables as $table) {
            DB::statement("alter table \"{$table}\" {$action} row level security");
        }
    }
};
