<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $response->headers->add([
            'X-Content-Type-Options' => 'nosniff',
            'X-Frame-Options' => 'DENY',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Permissions-Policy' => 'camera=(), geolocation=(), microphone=(), payment=()',
            'Content-Security-Policy' => $this->policy($request),
        ]);

        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000');
        }

        return $response;
    }

    private function policy(Request $request): string
    {
        // The admin never loads a pixel, so it never allows one.
        $scripts = $request->is('admin', 'admin/*') ? [] : array_filter([
            config('pixels.meta') ? 'https://connect.facebook.net' : null,
            config('pixels.tiktok') ? 'https://analytics.tiktok.com' : null,
        ]);
        $connect = $scripts === [] ? "'self'" : "'self' https:";

        return implode('; ', [
            "default-src 'self'",
            'script-src '.implode(' ', ["'self'", ...$scripts]),
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' https: data: blob:",
            "connect-src {$connect}",
            "object-src 'none'",
            "base-uri 'none'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        ]);
    }
}
