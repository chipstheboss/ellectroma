<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Product> */
class ProductFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'name_ar' => 'منتج تجريبي',
            'name_fr' => 'Produit de test',
            'name_en' => null,
            'slug' => fake()->unique()->uuid(),
            'specs' => [],
            'price' => fake()->numberBetween(150, 400),
            'cost_price' => fake()->numberBetween(50, 149),
            'stock' => fake()->numberBetween(1, 50),
            'active' => true,
        ];
    }
}
