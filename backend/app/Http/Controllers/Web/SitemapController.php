<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Pack;
use App\Models\Product;
use App\Services\PageService;
use App\Support\Languages;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function robots(): Response
    {
        return response("User-agent: *\nDisallow:\n\nSitemap: ".config('app.url')."/sitemap.xml\n", 200, ['Content-Type' => 'text/plain']);
    }

    /** Every public page in every language. */
    public function sitemap(): Response
    {
        $pages = array_fill_keys(['', 'products', 'choose', 'track', ...PageService::INFO_PAGES], null);
        foreach (Category::orderBy('id')->pluck('slug') as $slug) {
            $pages["category/{$slug}"] = null;
        }
        foreach (['product' => Product::class, 'pack' => Pack::class] as $type => $model) {
            foreach ($model::where('active', true)->orderBy('id')->get(['slug', 'updated_at']) as $item) {
                $pages["{$type}/{$item->slug}"] = $item->updated_at?->toAtomString();
            }
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n"
            .'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'."\n";
        foreach ($pages as $path => $changed) {
            $links = '';
            foreach (Languages::ALL as $locale) {
                $links .= '<xhtml:link rel="alternate" hreflang="'.$locale.'" href="'.e(PageService::address($locale, $path)).'"/>';
            }
            foreach (Languages::ALL as $locale) {
                $xml .= '<url><loc>'.e(PageService::address($locale, $path)).'</loc>'
                    .($changed ? "<lastmod>{$changed}</lastmod>" : '').$links."</url>\n";
            }
        }

        return response($xml.'</urlset>', 200, ['Content-Type' => 'application/xml', 'Cache-Control' => 'public, max-age=3600']);
    }
}
