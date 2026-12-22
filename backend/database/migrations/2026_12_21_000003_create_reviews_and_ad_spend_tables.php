<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            // Required: a review can only come from a real order.
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('customer_name');
            $table->smallInteger('rating');
            $table->text('comment')->nullable();
            $table->boolean('approved')->default(false);
            $table->timestamps();

            $table->unique(['order_id', 'product_id']);
            $table->index(['product_id', 'approved']);
        });

        Schema::create('ad_spend', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->string('platform', 50);
            $table->decimal('amount', 10, 2);
            $table->timestamps();

            $table->unique(['date', 'platform']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ad_spend');
        Schema::dropIfExists('reviews');
    }
};
