<?php

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    public function run(): void
    {
        $cities = [
            'Casablanca' => 'الدار البيضاء',
            'Rabat' => 'الرباط',
            'Marrakech' => 'مراكش',
            'Fès' => 'فاس',
            'Tanger' => 'طنجة',
            'Agadir' => 'أكادير',
            'Meknès' => 'مكناس',
            'Oujda' => 'وجدة',
            'Kénitra' => 'القنيطرة',
            'Tétouan' => 'تطوان',
        ];

        // Where the English name is not the French one.
        $english = ['Fès' => 'Fez', 'Tanger' => 'Tangier', 'Meknès' => 'Meknes', 'Kénitra' => 'Kenitra', 'Tétouan' => 'Tetouan'];

        foreach ($cities as $nameFr => $nameAr) {
            // Placeholder amounts: replace with your courier's real rates.
            City::firstOrCreate(['name_fr' => $nameFr], [
                'name_ar' => $nameAr,
                'name_en' => $english[$nameFr] ?? $nameFr,
                'delivery_fee' => 35,
                'delivery_cost' => 35,
            ]);
        }
    }
}
