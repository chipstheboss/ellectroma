<?php

namespace App\Providers;

use App\Http\Requests\TrackOrderRequest;
use App\Models\Category;
use App\Models\City;
use App\Models\Order;
use App\Models\Pack;
use App\Models\PackItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\Review;
use App\Models\User;
use App\Services\StorefrontService;
use App\Support\MoroccanPhone;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Fail in development when a page would run one query per row.
        Model::preventLazyLoading(! $this->app->isProduction());

        // Admins use the session cookie only. API tokens are not part of this app.
        Sanctum::getAccessTokenFromRequestUsing(fn () => null);

        Gate::define('access-admin', fn (User $user) => $user->isAdmin());

        $this->clearStorefrontOnChange();
        $this->configureRateLimits();
    }

    /** Visitors see a new price, photo or stock level straight away. */
    private function clearStorefrontOnChange(): void
    {
        foreach ([Category::class, City::class, Order::class, Pack::class, PackItem::class, Product::class, ProductImage::class, Review::class] as $model) {
            foreach (['created', 'updated', 'deleted'] as $event) {
                $model::$event(fn () => StorefrontService::clear());
            }
        }
    }

    private function configureRateLimits(): void
    {
        $text = fn (Request $request, string $field) => is_string($request->input($field)) ? $request->input($field) : '';

        // Moroccan mobile networks share addresses between many customers, so
        // limits per address stay well above what one person needs.
        RateLimiter::for('public', fn (Request $request) => Limit::perMinute(600)->by($request->ip()));
        RateLimiter::for('admin', fn (Request $request) => Limit::perMinute(240)->by($request->user()->id));
        RateLimiter::for('review-links', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));

        RateLimiter::for('orders', fn (Request $request) => [
            Limit::perMinute(30)->by('ip:'.$request->ip()),
            Limit::perHour(10)->by('phone:'.hash('sha256', (string) MoroccanPhone::normalize($text($request, 'phone'))).($text($request, 'phone') === '' ? $request->ip() : '')),
        ]);

        // Per order too, so the phone of a known number cannot be guessed from many addresses.
        RateLimiter::for('tracking', fn (Request $request) => [
            Limit::perMinute(10)->by('track-ip:'.$request->ip()),
            Limit::perHour(20)->by('track-order:'.hash('sha256', TrackOrderRequest::normalizeNumber($text($request, 'number')))),
        ]);

        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by('login:'.hash('sha256', mb_strtolower($text($request, 'email'))).'|'.$request->ip()),
            Limit::perMinute(20)->by('login-ip:'.$request->ip()),
        ]);
    }
}
