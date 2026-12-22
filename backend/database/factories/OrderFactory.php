<?php

namespace Database\Factories;

use App\Enums\OrderStatus;
use App\Models\City;
use App\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Order> */
class OrderFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'number' => 'TEST-'.Str::upper(Str::random(12)),
            'customer_name' => 'Client de test',
            'phone' => '+212600000000',
            'city_id' => City::factory(),
            'address' => 'Adresse de test',
            'subtotal' => 200,
            'delivery_fee' => 30,
            'delivery_cost' => 25,
            'total' => 230,
            'status' => OrderStatus::New,
            'idempotency_key' => (string) Str::uuid(),
        ];
    }
}
