<?php

namespace Database\Factories;

use App\Models\City;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<City> */
class CityFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name_ar' => 'مدينة '.fake()->unique()->numberBetween(1, 1_000_000),
            'name_fr' => 'Ville '.fake()->unique()->numberBetween(1, 1_000_000),
            'delivery_fee' => 30,
            'delivery_cost' => 25,
            'active' => true,
        ];
    }
}
