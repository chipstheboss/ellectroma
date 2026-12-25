<?php

namespace App\Http\Middleware;

use App\Support\Languages;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetApiLocale
{
    /** Answer in Arabic unless the request asks for French. */
    public function handle(Request $request, Closure $next): Response
    {
        app()->setLocale($request->getPreferredLanguage(Languages::ALL) ?? 'ar');

        $response = $next($request);
        $response->headers->set('Vary', 'Accept-Language', false);
        $response->headers->set('Content-Language', app()->getLocale());

        return $response;
    }
}
