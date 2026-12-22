<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Models\AdSpend;
use App\Models\Order;
use App\Models\Pack;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AccessTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = ['Origin' => 'http://localhost:5173'];

    /** @return list<array{string, string}> Every admin endpoint, with ids that exist. */
    private function adminEndpoints(): array
    {
        $image = ProductImage::factory()->create();
        $order = Order::factory()->create(['status' => OrderStatus::Delivered]);
        $review = Review::factory()->for($order)->create();
        $ids = [
            '{product}' => $image->product_id, '{image}' => $image->id, '{category}' => $image->product->category_id,
            '{pack}' => Pack::factory()->create()->id, '{city}' => $order->city_id, '{order}' => $order->id,
            '{review}' => $review->id, '{ad_spend}' => AdSpend::factory()->create()->id,
        ];

        $endpoints = [];
        foreach (Route::getRoutes() as $route) {
            if (str_starts_with($route->uri(), 'api/v1/admin/') && $route->uri() !== 'api/v1/admin/login') {
                $endpoints[] = [$route->methods()[0], '/'.strtr($route->uri(), $ids)];
            }
        }
        $this->assertGreaterThan(35, count($endpoints));

        return $endpoints;
    }

    public function test_visitors_cannot_use_any_admin_endpoint(): void
    {
        foreach ($this->adminEndpoints() as [$method, $path]) {
            $this->json($method, $path, [], self::ORIGIN)->assertUnauthorized();
            $this->json($method, $path, [], ['Authorization' => 'Bearer 1|made-up'])->assertUnauthorized();
        }
    }

    public function test_accounts_without_the_admin_role_cannot_use_any_admin_endpoint(): void
    {
        $endpoints = $this->adminEndpoints();
        $this->actingAs(User::factory()->create(), 'web');

        foreach ($endpoints as [$method, $path]) {
            $this->assertSame(403, $this->json($method, $path)->status(), "{$method} {$path}");
        }
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_an_admin_can_log_in_and_out(): void
    {
        $admin = User::factory()->admin()->create();

        $this->postJson('/api/v1/admin/login', ['email' => $admin->email, 'password' => 'password'], self::ORIGIN)
            ->assertOk()->assertJsonPath('data.email', $admin->email)->assertJsonMissingPath('data.password');
        $this->assertAuthenticatedAs($admin, 'web');
        $this->getJson('/api/v1/admin/me', self::ORIGIN)->assertOk();
        $this->postJson('/api/v1/admin/logout', [], self::ORIGIN)->assertNoContent();
        $this->assertGuest('web');
    }

    public function test_wrong_passwords_non_admins_and_other_sites_get_nowhere(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();
        $login = fn (string $email, string $password, array $headers) => $this->postJson('/api/v1/admin/login', compact('email', 'password'), $headers);

        $wrong = $login($admin->email, 'wrong', self::ORIGIN)->assertUnprocessable()->json();
        $this->assertSame($wrong, $login($user->email, 'password', self::ORIGIN)->assertUnprocessable()->json());
        $login($admin->email, 'password', ['Origin' => 'https://evil.example'])->assertForbidden();
        $this->assertGuest('web');
    }

    public function test_login_attempts_are_limited(): void
    {
        $data = ['email' => 'admin@example.com', 'password' => 'wrong'];
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/admin/login', $data, self::ORIGIN)->assertUnprocessable();
        }
        $this->postJson('/api/v1/admin/login', $data, self::ORIGIN)->assertTooManyRequests();
    }

    public function test_admin_requests_need_a_csrf_token(): void
    {
        // Laravel skips this check in the "testing" environment, so leave it for this test.
        $this->app['env'] = 'local';
        $data = ['email' => 'admin@example.com', 'password' => 'wrong'];

        $this->postJson('/api/v1/admin/login', $data, self::ORIGIN)->assertStatus(419);
        $this->withSession(['_token' => 'token'])
            ->postJson('/api/v1/admin/login', $data, [...self::ORIGIN, 'X-CSRF-TOKEN' => 'token'])
            ->assertUnprocessable();
    }

    public function test_there_is_no_registration(): void
    {
        foreach (['register', 'admin/register', 'admin/users'] as $path) {
            $this->postJson("/api/v1/{$path}")->assertNotFound();
        }
    }

    public function test_the_admin_command_creates_an_admin(): void
    {
        $this->artisan('admin:create')
            ->expectsQuestion('Name', 'Admin')
            ->expectsQuestion('Email', 'admin@example.com')
            ->expectsQuestion('Password (at least 12 characters)', 'a-long-password')
            ->assertSuccessful();

        $this->assertTrue(User::sole()->isAdmin());
        $this->assertNotSame('a-long-password', User::sole()->password);
    }
}
