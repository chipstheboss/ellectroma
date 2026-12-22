<?php

use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Laravel\Sanctum\Http\Middleware\AuthenticateSession;

$frontend = parse_url(env('FRONTEND_URL', 'http://localhost:5173'));

return [

    // Only the storefront's own address can open an admin session.
    'stateful' => [$frontend['host'].(isset($frontend['port']) ? ':'.$frontend['port'] : '')],

    'guard' => ['web'],

    // Serves the CSRF cookie at /api/v1/csrf-cookie.
    'prefix' => 'api/v1',

    'middleware' => [
        'authenticate_session' => AuthenticateSession::class,
        'encrypt_cookies' => EncryptCookies::class,
        'validate_csrf_token' => PreventRequestForgery::class,
    ],

];
