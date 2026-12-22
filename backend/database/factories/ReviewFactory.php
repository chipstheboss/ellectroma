<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * For automated tests only. Never use it to fill the store with reviews.
 *
 * @extends Factory<Review>
 */
class ReviewFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'order_id' => Order::factory(),
            'customer_name' => 'Client de test',
            'rating' => fake()->numberBetween(1, 5),
            'comment' => 'Avis de test',
            'approved' => false,
        ];
    }
}
