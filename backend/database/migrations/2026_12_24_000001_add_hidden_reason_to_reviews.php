<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            // A review is waiting, approved, or hidden for one of these reasons. A bad rating is not one.
            $table->string('hidden_reason', 20)->nullable();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("alter table reviews add constraint reviews_hidden_reason_valid check (hidden_reason is null or (hidden_reason in ('spam', 'abuse') and not approved))");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('alter table reviews drop constraint if exists reviews_hidden_reason_valid');
        }

        Schema::table('reviews', function (Blueprint $table) {
            $table->dropColumn('hidden_reason');
        });
    }
};
