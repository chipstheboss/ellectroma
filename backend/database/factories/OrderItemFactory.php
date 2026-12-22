<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Pack;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<OrderItem> */
class OrderItemFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'product_id' => Product::factory(),
            'name' => 'Produit de test',
            'unit_price' => 200,
            'unit_cost' => 100,
            'quantity' => 1,
        ];
    }

    public function forPack(): static
    {
        return $this->state(['product_id' => null, 'pack_id' => Pack::factory(), 'name' => 'Pack de test']);
    }
}
