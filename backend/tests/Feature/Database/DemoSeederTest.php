<?php

namespace Tests\Feature\Database;

use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_fills_an_empty_database_only_once(): void
    {
        $this->seed(DemoSeeder::class);
        $this->assertSame(0, Product::where('stock', 0)->count());
        $this->assertTrue(Hash::check(DemoSeeder::PASSWORD, User::sole()->password));
        $this->assertSame([0, 0], [Order::count(), Review::count()]);

        // Later starts must not bring back or change anything.
        Product::query()->update(['stock' => 3]);
        User::query()->delete();
        $this->seed(DemoSeeder::class);
        $this->assertSame([3], Product::distinct()->pluck('stock')->all());
        $this->assertSame(0, User::count());
    }

    public function test_it_refuses_production(): void
    {
        $this->app['env'] = 'production';
        $this->expectException(RuntimeException::class);
        (new DemoSeeder)->run();
    }
}
