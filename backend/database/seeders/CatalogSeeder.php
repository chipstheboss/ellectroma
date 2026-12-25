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
            ['earbuds', 'سماعات أذن لاسلكية', 'Écouteurs sans fil', [
                ['compact-earbuds', 'سماعات أذن لاسلكية صغيرة الحجم', 'Écouteurs sans fil compacts', 199, 90, 'التصميم', 'Format', 'داخل الأذن', 'Intra-auriculaire'],
                ['sport-earbuds', 'سماعات أذن رياضية بخطاف', 'Écouteurs de sport avec crochet', 249, 120, 'التصميم', 'Format', 'خطاف حول الأذن', 'Crochet tour d’oreille'],
            ]],
            ['headphones', 'سماعات رأس', 'Casques audio', [
                ['folding-headphones', 'سماعات رأس لاسلكية قابلة للطي', 'Casque sans fil pliable', 299, 150, 'التصميم', 'Format', 'قابلة للطي', 'Pliable'],
                ['wired-headphones', 'سماعات رأس سلكية', 'Casque filaire', 179, 80, 'التوصيل', 'Connexion', 'سلكي', 'Filaire'],
            ]],
            ['smartwatches', 'ساعات ذكية', 'Montres connectées', [
                ['round-smartwatch', 'ساعة ذكية دائرية', 'Montre connectée ronde', 399, 210, 'شكل الشاشة', 'Forme de l’écran', 'دائرية', 'Ronde'],
                ['square-smartwatch', 'ساعة ذكية مربعة', 'Montre connectée carrée', 349, 180, 'شكل الشاشة', 'Forme de l’écran', 'مربعة', 'Carrée'],
            ]],
            ['power-banks', 'بطاريات محمولة', 'Batteries externes', [
                ['power-bank-10000', 'بطارية محمولة بسعة 10000 مللي أمبير ساعة', 'Batterie externe 10 000 mAh', 199, 100, 'السعة', 'Capacité', '10000 مللي أمبير ساعة', '10 000 mAh'],
                ['power-bank-20000', 'بطارية محمولة بسعة 20000 مللي أمبير ساعة', 'Batterie externe 20 000 mAh', 299, 160, 'السعة', 'Capacité', '20000 مللي أمبير ساعة', '20 000 mAh'],
            ]],
        ];

        foreach ($catalog as $index => [$slug, $nameAr, $nameFr, $products]) {
            $category = Category::firstOrCreate(['slug' => $slug], [
                'name_ar' => $nameAr,
                'name_fr' => $nameFr,
                'name_en' => self::ENGLISH[$nameFr],
                'position' => $index + 1,
            ]);

            foreach ($products as [$productSlug, $productAr, $productFr, $price, $cost, $labelAr, $labelFr, $valueAr, $valueFr]) {
                Product::firstOrCreate(['slug' => $productSlug], [
                    'category_id' => $category->id,
                    'name_ar' => $productAr,
                    'name_fr' => $productFr,
                    'name_en' => self::ENGLISH[$productFr],
                    'specs' => [[
                        'label_ar' => $labelAr,
                        'label_fr' => $labelFr,
                        'label_en' => self::ENGLISH[$labelFr],
                        'value_ar' => $valueAr,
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
            ['travel-pack', 'حزمة السفر', 'Pack voyage', 449, ['folding-headphones', 'power-bank-10000']],
            ['sport-pack', 'حزمة الرياضة', 'Pack sport', 549, ['sport-earbuds', 'square-smartwatch']],
        ];

        foreach ($packs as [$slug, $nameAr, $nameFr, $price, $productSlugs]) {
            $pack = Pack::firstOrCreate(['slug' => $slug], [
                'name_ar' => $nameAr,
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
