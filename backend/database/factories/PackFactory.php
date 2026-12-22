<?php

namespace Database\Factories;

use App\Models\Pack;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Pack> */
class PackFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name_ar' => 'حزمة تجريبية',
            'name_fr' => 'Pack de test',
            'slug' => fake()->unique()->uuid(),
            'price' => fake()->numberBetween(300, 600),
            'active' => true,
        ];
    }
}
