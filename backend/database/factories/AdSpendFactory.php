<?php

namespace Database\Factories;

use App\Models\AdSpend;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<AdSpend> */
class AdSpendFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'date' => fake()->unique()->date(),
            'platform' => 'test',
            'amount' => fake()->numberBetween(0, 500),
        ];
    }
}
