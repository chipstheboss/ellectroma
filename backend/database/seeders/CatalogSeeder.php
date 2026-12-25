<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Pack;
use App\Models\Product;
use Illuminate\Database\Seeder;

class CatalogSeeder extends Seeder
{
    /** French => English for the starter texts below. */
    private const ENGLISH = [
        'Écouteurs sans fil' => 'Wireless earbuds',
        'Écouteurs sans fil compacts' => 'Compact wireless earbuds',
        'Écouteurs de sport avec crochet' => 'Sport earbuds with ear hooks',
        'Casques audio' => 'Headphones',
        'Casque sans fil pliable' => 'Foldable wireless headphones',
        'Casque filaire' => 'Wired headphones',
        'Montres connectées' => 'Smartwatches',
        'Montre connectée ronde' => 'Round smartwatch',
        'Montre connectée carrée' => 'Square smartwatch',
        'Batteries externes' => 'Power banks',
        'Batterie externe 10 000 mAh' => '10,000 mAh power bank',
        'Batterie externe 20 000 mAh' => '20,000 mAh power bank',
        'Format' => 'Design',
        'Intra-auriculaire' => 'In-ear',
        'Crochet tour d’oreille' => 'Ear hook',
        'Pliable' => 'Foldable',
        'Connexion' => 'Connection',
        'Filaire' => 'Wired',
        'Forme de l’écran' => 'Screen shape',
        'Ronde' => 'Round',
        'Carrée' => 'Square',
        'Capacité' => 'Capacity',
        '10 000 mAh' => '10,000 mAh',
        '20 000 mAh' => '20,000 mAh',
        'Pack voyage' => 'Travel pack',
        'Pack sport' => 'Sport pack',
    ];

    public function run(): void
    {
        $this->seedProducts();
        $this->seedPacks();
    }

    private function seedProducts(): void
    {
        // Prices and costs are placeholders. Warranty is left empty on purpose.
        $catalog = [
            ['earbuds', 'Écouteurs sans fil', [
                ['compact-earbuds', 'Écouteurs sans fil compacts', 199, 90, 'Format', 'Intra-auriculaire'],
                ['sport-earbuds', 'Écouteurs de sport avec crochet', 249, 120, 'Format', 'Crochet tour d’oreille'],
            ]],
            ['headphones', 'Casques audio', [
                ['folding-headphones', 'Casque sans fil pliable', 299, 150, 'Format', 'Pliable'],
                ['wired-headphones', 'Casque filaire', 179, 80, 'Connexion', 'Filaire'],
            ]],
            ['smartwatches', 'Montres connectées', [
                ['round-smartwatch', 'Montre connectée ronde', 399, 210, 'Forme de l’écran', 'Ronde'],
                ['square-smartwatch', 'Montre connectée carrée', 349, 180, 'Forme de l’écran', 'Carrée'],
            ]],
            ['power-banks', 'Batteries externes', [
                ['power-bank-10000', 'Batterie externe 10 000 mAh', 199, 100, 'Capacité', '10 000 mAh'],
                ['power-bank-20000', 'Batterie externe 20 000 mAh', 299, 160, 'Capacité', '20 000 mAh'],
            ]],
        ];

        foreach ($catalog as $index => [$slug, $nameFr, $products]) {
            $category = Category::firstOrCreate(['slug' => $slug], [
                'name_fr' => $nameFr,
                'name_en' => self::ENGLISH[$nameFr],
                'position' => $index + 1,
            ]);

            foreach ($products as [$productSlug, $productFr, $price, $cost, $labelFr, $valueFr]) {
                Product::firstOrCreate(['slug' => $productSlug], [
                    'category_id' => $category->id,
                    'name_fr' => $productFr,
                    'name_en' => self::ENGLISH[$productFr],
                    'specs' => [[
                        'label_fr' => $labelFr,
                        'label_en' => self::ENGLISH[$labelFr],
                        'value_fr' => $valueFr,
                        'value_en' => self::ENGLISH[$valueFr],
                    ]],
                    'price' => $price,
                    'cost_price' => $cost,
                    'stock' => 0,
                    'active' => true,
                ]);
            }
        }
    }

    private function seedPacks(): void
    {
        $packs = [
            ['travel-pack', 'Pack voyage', 449, ['folding-headphones', 'power-bank-10000']],
            ['sport-pack', 'Pack sport', 549, ['sport-earbuds', 'square-smartwatch']],
        ];

        foreach ($packs as [$slug, $nameFr, $price, $productSlugs]) {
            $pack = Pack::firstOrCreate(['slug' => $slug], [
                'name_fr' => $nameFr,
                'name_en' => self::ENGLISH[$nameFr],
                'price' => $price,
                'active' => true,
            ]);

            if ($pack->wasRecentlyCreated) {
                foreach (Product::whereIn('slug', $productSlugs)->pluck('id') as $productId) {
                    $pack->items()->create(['product_id' => $productId, 'quantity' => 1]);
                }
            }
        }
    }
}
