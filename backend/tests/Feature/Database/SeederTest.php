<?php

namespace Tests\Feature\Database;

use App\Models\Pack;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_the_starter_catalogue_and_nothing_invented(): void
    {
        $this->seed();

        $this->assertDatabaseCount('categories', 4);
        $this->assertDatabaseCount('products', 8);
        $this->assertDatabaseCount('packs', 2);
        $this->assertDatabaseCount('pack_items', 4);
        $this->assertDatabaseCount('cities', 10);

        foreach (['reviews', 'orders', 'ad_spend', 'users'] as $table) {
            $this->assertDatabaseCount($table, 0);
        }
        $this->assertSame(0, (int) Product::sum('stock'));
    }

    public function test_packs_cost_less_than_their_products_bought_separately(): void
    {
        $this->seed();

        foreach (Pack::with('items.product')->get() as $pack) {
            $separately = $pack->items->sum(fn ($item) => $item->quantity * (float) $item->product->price);
            $this->assertLessThan($separately, (float) $pack->price);
        }
    }

    public function test_running_it_again_keeps_the_owners_changes(): void
    {
        $this->seed();
        Product::where('slug', 'compact-earbuds')->update(['price' => 777, 'stock' => 3]);

        $this->seed();

        $this->assertDatabaseCount('products', 8);
        $this->assertDatabaseCount('pack_items', 4);
        $this->assertDatabaseHas('products', ['slug' => 'compact-earbuds', 'price' => 777, 'stock' => 3]);
    }
}
