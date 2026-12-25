<?php

namespace App\Http\Middleware;

use App\Support\Languages;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetApiLocale
{
    /** Answer in French unless the request asks for another language that this part of the API has. */
    public function handle(Request $request, Closure $next): Response
    {
        $languages = $request->is('api/v1/admin/*') ? Languages::ADMIN : Languages::ALL;
        app()->setLocale($request->getPreferredLanguage($languages) ?? $languages[0]);

        $response = $next($request);
        $response->headers->set('Vary', 'Accept-Language', false);
        $response->headers->set('Content-Language', app()->getLocale());

        return $response;
    }
}
