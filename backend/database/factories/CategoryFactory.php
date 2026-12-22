<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Category> */
class CategoryFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name_ar' => 'فئة تجريبية',
            'name_fr' => 'Catégorie de test',
            'slug' => fake()->unique()->uuid(),
            'position' => 0,
        ];
    }
}
