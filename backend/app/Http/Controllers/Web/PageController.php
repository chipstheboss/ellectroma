<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\PageService;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Serves the React app. The data itself comes from the API. */
class PageController extends Controller
{
    public function __construct(private readonly PageService $pages) {}

    public function store(Request $request, string $locale, string $path = ''): Response
    {
        app()->setLocale($locale);

        return $this->respond($request, fn () => $this->pages->store($locale, $path, $request->query()));
    }

    public function admin(Request $request): Response
    {
        return $this->respond($request, fn () => [$this->pages->admin(), 200])
            ->setCache(['no_store' => true]);
    }

    /** @param callable(): array{string, int} $page */
    private function respond(Request $request, callable $page): Response
    {
        // One address for everyone: admin login and shared links depend on it.
        $host = parse_url((string) config('app.url'), PHP_URL_HOST);
        if (app()->isProduction() && $host !== null && $request->getHost() !== $host) {
            return redirect()->away(config('app.url').$request->getRequestUri(), 301);
        }

        if (! PageService::isBuilt()) {
            return response('The store is not built yet. Run "npm run build" in frontend.', 503, ['Content-Type' => 'text/plain']);
        }

        [$html, $status] = $page();

        // Always ask again, so a new version of the site shows straight away.
        return response($html, $status, ['Cache-Control' => 'no-cache', 'Content-Language' => app()->getLocale()]);
    }
}
