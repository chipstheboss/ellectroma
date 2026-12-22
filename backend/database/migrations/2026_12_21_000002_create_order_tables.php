<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cities', function (Blueprint $table) {
            $table->id();
            $table->string('name_ar')->unique();
            $table->string('name_fr')->unique();
            $table->decimal('delivery_fee', 10, 2)->comment('Paid by the customer');
            $table->decimal('delivery_cost', 10, 2)->comment('Paid by the store');
            $table->boolean('active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 32)->unique();
            $table->string('customer_name');
            $table->string('phone', 20)->index();
            $table->foreignId('city_id')->index()->constrained()->restrictOnDelete();
            $table->text('address');
            $table->decimal('subtotal', 10, 2);
            $table->decimal('delivery_fee', 10, 2);
            $table->decimal('delivery_cost', 10, 2);
            $table->decimal('total', 10, 2);
            $table->string('status', 20)->default('new');
            $table->text('notes')->nullable();
            // Sent by the checkout, so submitting twice cannot create two orders.
            $table->string('idempotency_key', 64)->unique();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('created_at');
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->index()->constrained()->cascadeOnDelete();
            // Exactly one of these is set. Ordered items cannot be deleted, only deactivated.
            $table->foreignId('product_id')->nullable()->index()->constrained()->restrictOnDelete();
            $table->foreignId('pack_id')->nullable()->index()->constrained()->restrictOnDelete();
            // Copied at order time, so later catalogue changes never alter past orders.
            $table->string('name');
            $table->decimal('unit_price', 10, 2);
            $table->decimal('unit_cost', 10, 2);
            $table->integer('quantity');
            $table->timestamps();
        });

        Schema::create('order_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('status', 20);
            $table->foreignId('user_id')->nullable()->index()->constrained()->nullOnDelete();
            $table->text('note')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['order_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_status_history');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cities');
    }
};
