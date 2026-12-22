<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Fingerprint of the request, so a reused key with other content is refused.
            $table->string('idempotency_hash', 64)->nullable();
            // Set once, so stock can never be restored twice.
            $table->timestamp('stock_restored_at')->nullable();
        });

        // Exactly what each order took from stock. Packs can change later; this does not.
        Schema::create('order_stock_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->index()->constrained()->restrictOnDelete();
            $table->integer('quantity');
            $table->timestamps();

            $table->unique(['order_id', 'product_id']);
        });

        Schema::create('review_links', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            // Only a hash is stored, so the database never reveals a working link.
            $table->string('token_hash', 64)->unique();
            $table->timestamp('used_at')->nullable();
            $table->timestamps();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('alter table order_stock_lines add constraint order_stock_lines_quantity_positive check (quantity > 0)');
            DB::statement("alter table orders add constraint orders_phone_valid check (phone ~ '^\\+212[567][0-9]{8}$')");
            DB::statement('alter table order_stock_lines enable row level security');
            DB::statement('alter table review_links enable row level security');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('review_links');
        Schema::dropIfExists('order_stock_lines');

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('alter table orders drop constraint if exists orders_phone_valid');
        }

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['idempotency_hash', 'stock_restored_at']);
        });
    }
};
