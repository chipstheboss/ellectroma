<?php

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    public function run(): void
    {
        $cities = [
            'Casablanca',
            'Rabat',
            'Marrakech',
            'Fès',
            'Tanger',
            'Agadir',
            'Meknès',
            'Oujda',
            'Kénitra',
            'Tétouan',
        ];

        // Where the English name is not the French one.
        $english = ['Fès' => 'Fez', 'Tanger' => 'Tangier', 'Meknès' => 'Meknes', 'Kénitra' => 'Kenitra', 'Tétouan' => 'Tetouan'];

        foreach ($cities as $nameFr) {
            // Placeholder amounts: replace with your courier's real rates.
            City::firstOrCreate(['name_fr' => $nameFr], [
                'name_en' => $english[$nameFr] ?? $nameFr,
                'delivery_fee' => $nameFr === 'Casablanca' ? 20 : 35,
                'delivery_cost' => 35,
            ]);
        }
    }
}
