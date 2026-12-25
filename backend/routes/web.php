<?php

use App\Http\Controllers\Web\PageController;
use App\Http\Controllers\Web\SitemapController;
use App\Support\Languages;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// The React app on the same address as the API. No sessions or cookies are
// created here: only the admin API needs them.
Route::withoutMiddleware('web')->group(function () {
    Route::get('/robots.txt', [SitemapController::class, 'robots']);
    Route::get('/sitemap.xml', [SitemapController::class, 'sitemap']);

    Route::redirect('/', '/'.Languages::ALL[0]);
    // The store used to be in Arabic too: old links, such as review links, open the French page.
    Route::get('/ar/{path?}', fn (Request $request, string $path = '') => redirect(rtrim("/fr/{$path}", '/').($request->getQueryString() ? '?'.$request->getQueryString() : ''), 301))->where('path', '.*');
    Route::get('/admin/{path?}', [PageController::class, 'admin'])->where('path', '.*');
    Route::get('/{locale}/{path?}', [PageController::class, 'store'])->where(['locale' => implode('|', Languages::ALL), 'path' => '.*']);
});
