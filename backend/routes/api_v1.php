<?php

use App\Http\Controllers\Api\V1\Admin;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CityController;
use App\Http\Controllers\Api\V1\GuideController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\PackController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\RecommendationController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\ReviewLinkController;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

// Every route in this file is served under /api/v1. Document changes in docs/openapi.yaml.

// Answers may be reused for a minute. Placing an order always checks the real price and stock.
Route::middleware(['throttle:public', 'cache.headers:public;max_age=60'])->group(function () {
    Route::get('/health', HealthController::class)->name('api.v1.health');
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{slug}', [ProductController::class, 'show']);
    Route::get('/packs', [PackController::class, 'index']);
    Route::get('/packs/{slug}', [PackController::class, 'show']);
    Route::get('/recommendations', RecommendationController::class);
    Route::get('/guide', GuideController::class);
    Route::get('/cities', [CityController::class, 'index']);
    Route::get('/reviews', [ReviewController::class, 'index']);
});

Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:orders');
Route::post('/orders/track', [OrderController::class, 'track'])->middleware('throttle:tracking');

Route::middleware('throttle:review-links')->group(function () {
    Route::get('/review-links/{token}', [ReviewLinkController::class, 'show']);
    Route::post('/review-links/{token}/reviews', [ReviewLinkController::class, 'store']);
});

// Admin requests use Sanctum's session cookie, so every change needs a CSRF token.
Route::prefix('admin')->middleware(EnsureFrontendRequestsAreStateful::class)->group(function () {
    Route::post('/login', [Admin\AuthController::class, 'login'])->middleware('throttle:login');

    Route::middleware(['auth:sanctum', 'can:access-admin', 'throttle:admin'])->group(function () {
        Route::get('/me', [Admin\AuthController::class, 'me']);
        Route::post('/logout', [Admin\AuthController::class, 'logout']);
        Route::get('/statistics', Admin\StatisticsController::class);
        Route::get('/reports', [Admin\ReportController::class, 'show']);
        Route::get('/reports/export', [Admin\ReportController::class, 'export']);

        Route::apiResource('categories', Admin\CategoryController::class);
        Route::post('/categories/{category}/image', [Admin\CategoryController::class, 'image']);

        Route::apiResource('products', Admin\ProductController::class);
        Route::post('/products/{product}/stock', [Admin\ProductController::class, 'adjustStock']);
        Route::apiResource('products.images', Admin\ProductImageController::class)
            ->only(['store', 'update', 'destroy'])->scoped();

        Route::apiResource('packs', Admin\PackController::class);
        Route::post('/packs/{pack}/image', [Admin\PackController::class, 'image']);

        Route::apiResource('cities', Admin\CityController::class);
        Route::apiResource('ad-spend', Admin\AdSpendController::class);
        // Reviews are never deleted, so none can disappear without a reason.
        Route::apiResource('reviews', Admin\ReviewController::class)->only(['index', 'show', 'update']);

        Route::get('/orders/export', [Admin\OrderController::class, 'export']);
        Route::apiResource('orders', Admin\OrderController::class)->only(['index', 'show', 'update', 'destroy']);
        Route::post('/orders/{order}/status', [Admin\OrderController::class, 'changeStatus']);
        Route::post('/orders/{order}/reviews', [Admin\OrderController::class, 'recordReview']);
        Route::post('/orders/{order}/review-link', [Admin\OrderController::class, 'reviewLink']);
    });
});
