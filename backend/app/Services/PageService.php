<?php

namespace App\Services;

use App\Support\Languages;
use App\Support\Money;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Str;

/**
 * Turns the built React page (public/build/index.html) into the page a visitor
 * asked for: title, description, sharing tags, product data and the first API
 * answers, so search engines, WhatsApp previews and slow phones get them at once.
 */
class PageService
{
    /** Page => React file. The addresses match frontend/src/router.tsx. */
    private const PRIVATE_PAGES = ['cart' => 'CartPage', 'checkout' => 'CheckoutPage', 'thank-you' => 'ThankYouPage'];

    public const INFO_PAGES = ['contact', 'delivery', 'returns', 'privacy', 'terms'];

    public function __construct(private readonly StorefrontService $store) {}

    public static function isBuilt(): bool
    {
        return is_file(public_path('build/index.html'));
    }

    public function admin(): string
    {
        return $this->html(Languages::ALL[0], [
            '<meta name="robots" content="noindex">',
            ...$this->scripts('src/admin/AdminApp.tsx'),
        ], __('pages.site', [], Languages::ALL[0]));
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array{string, int} The page and its HTTP status
     */
    public function store(string $locale, string $path, array $query): array
    {
        try {
            $page = $this->find($path, $query);
        } catch (ModelNotFoundException) {
            $page = ['title' => __('pages.not_found'), 'status' => 404];
        }

        $address = "/{$locale}".($path === '' ? '' : "/{$path}");
        $title = isset($page['title']) ? $page['title'].' | '.__('pages.site') : __('pages.home');
        $description = $page['description'] ?? __('pages.tagline');
        $indexed = ! isset($page['status']) && ! ($page['private'] ?? false);

        $head = [
            '<meta name="server-page" content="'.e($address).'">',
            '<meta data-page name="description" content="'.e($description).'">',
            ...($indexed
                ? $this->sharing($locale, $path, $title, $description, $page)
                : ['<meta data-page name="robots" content="noindex">']),
            ...$this->fonts(),
            ...(isset($page['file']) ? $this->scripts("src/pages/{$page['file']}.tsx") : []),
        ];

        if ($image = $page['image'] ?? null) {
            $head[] = '<link rel="preload" as="image" fetchpriority="high" type="image/webp" href="'.e($image['url']).'"'
                .' imagesrcset="'.e("{$image['small_url']} 480w, {$image['url']} 1200w").'"'
                .' imagesizes="'.e($page['image_sizes']).'">';
        }

        $data = [
            'pixels' => array_filter([
                'meta' => $this->pixel('meta', '/^\d{5,20}$/'),
                'tiktok' => $this->pixel('tiktok', '/^[A-Z0-9]{10,30}$/'),
            ]),
            'queries' => [
                [[$locale, '/categories'], $this->store->categories()['data']],
                ...array_map(fn ($entry) => [[$locale, ...$entry[0]], $entry[1]], $page['data'] ?? []),
            ],
        ];
        $head[] = '<script type="application/json" id="page-data">'.$this->json($data).'</script>';

        return [$this->html($locale, $head, $title), $page['status'] ?? 200];
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     */
    private function find(string $path, array $query): array
    {
        $parts = $path === '' ? [] : explode('/', $path);
        [$section, $slug] = [$parts[0] ?? '', $parts[1] ?? ''];

        return match (true) {
            $path === '' => $this->home(),
            $path === 'products' => $this->category(null, $query),
            $path === 'choose' => [
                'title' => __('pages.choose.0'), 'description' => __('pages.choose.1'), 'file' => 'GuidePage',
                'data' => $query === [] ? [[['/guide'], $this->store->guide([])['data']]] : [],
            ],
            $path === 'track' => ['title' => __('pages.track.0'), 'description' => __('pages.track.1'), 'file' => 'TrackPage'],
            isset(self::PRIVATE_PAGES[$path]) => [
                'title' => __("pages.{$path}"), 'private' => true, 'file' => self::PRIVATE_PAGES[$path],
            ],
            in_array($path, self::INFO_PAGES, true) => [
                'title' => __("pages.{$path}.0"), 'description' => __("pages.{$path}.1"), 'file' => 'InfoPage',
            ],
            count($parts) !== 2 || $slug === '' => throw new ModelNotFoundException,
            $section === 'category' => $this->category($slug, $query),
            $section === 'product' => $this->product($slug),
            $section === 'pack' => $this->pack($slug),
            $section === 'review' => ['title' => __('pages.review'), 'private' => true, 'file' => 'ReviewPage'],
            default => throw new ModelNotFoundException,
        };
    }

    /** @return array<string, mixed> */
    private function home(): array
    {
        $sold = $this->store->products(['sort' => 'best_selling', 'per_page' => 4]);
        $newest = $this->store->products(['per_page' => 8]);
        $products = $sold['data'] ?: $newest['data'];
        $hero = collect($products)->firstWhere('in_stock', true) ?? $products[0] ?? null;

        return [
            'file' => 'HomePage',
            'image' => $hero['images'][0] ?? null,
            'image_sizes' => '(min-width: 1024px) 480px, (min-width: 768px) 352px, 44vw',
            'data' => [
                [['/products', ['sort' => 'best_selling', 'per_page' => 4]], $sold],
                [['/products', ['per_page' => 8]], $newest],
                [['/packs'], $this->store->packs()['data']],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     */
    private function category(?string $slug, array $query): array
    {
        $category = $slug === null ? null : collect($this->store->categories()['data'])->firstWhere('slug', $slug);
        if ($slug !== null && $category === null) {
            throw new ModelNotFoundException;
        }

        // Filtered and later pages load their products from the API.
        $filters = [...($slug === null ? [] : ['category' => $slug]), 'sort' => 'newest', 'page' => 1, 'per_page' => 12];

        return [
            'title' => $category['name'] ?? __('pages.products.0'),
            'description' => $category === null ? __('pages.products.1') : __('pages.category', ['name' => $category['name']]),
            'file' => 'CategoryPage',
            'data' => $query === [] ? [[['/products', $filters], $this->store->products($filters)]] : [],
        ];
    }

    /** @return array<string, mixed> */
    private function product(string $slug): array
    {
        $response = $this->store->product($slug);
        $product = $response['data'];

        return [
            'title' => $product['name'],
            'description' => $this->describe($product),
            'file' => 'ProductPage',
            'image' => $product['images'][0] ?? null,
            'image_sizes' => '(min-width: 1280px) 650px, (min-width: 1024px) 50vw, calc(100vw - 32px)',
            'schema' => $product,
            'data' => [
                [["/products/{$slug}"], $product],
                [['/reviews', ['product' => $slug, 'per_page' => 12]], $this->store->reviews(['product' => $slug, 'per_page' => 12])],
                [['/products', ['per_page' => 12]], $this->store->products(['per_page' => 12])],
            ],
        ];
    }

    /** @return array<string, mixed> */
    private function pack(string $slug): array
    {
        $pack = $this->store->pack($slug)['data'];

        return [
            'title' => $pack['name'],
            'description' => $this->describe($pack),
            'file' => 'PackPage',
            'image' => $pack['image'] ? ['url' => $pack['image'], 'small_url' => $pack['small_image']] : null,
            'image_sizes' => '(min-width: 1280px) 650px, (min-width: 1024px) 50vw, calc(100vw - 32px)',
            'schema' => [...$pack, 'images' => $pack['image'] ? [['url' => $pack['image']]] : []],
            'data' => [[["/packs/{$slug}"], $pack]],
        ];
    }

    /** @param array<string, mixed> $item */
    private function describe(array $item): string
    {
        return $item['description']
            ? Str::limit(Str::squish($item['description']), 155, '…')
            : __('pages.item', ['name' => $item['name'], 'price' => preg_replace('/\.00$/', '', $item['price'])]);
    }

    /**
     * @param  array<string, mixed>  $page
     * @return list<string>
     */
    private function sharing(string $locale, string $path, string $title, string $description, array $page): array
    {
        $url = fn (string $language) => self::address($language, $path);
        $image = isset($page['image']) ? ImageService::shareUrl($page['image']['url']) : config('app.url')."/build/share-{$locale}.png";
        $tags = [
            '<link data-page rel="canonical" href="'.e($url($locale)).'">',
            ...array_map(fn ($language) => '<link data-page rel="alternate" hreflang="'.$language.'" href="'.e($url($language)).'">', Languages::ALL),
            '<link data-page rel="alternate" hreflang="x-default" href="'.e($url(Languages::ALL[0])).'">',
        ];

        foreach ([
            'og:type' => 'website',
            'og:site_name' => __('pages.site'),
            'og:locale' => $locale === 'en' ? 'en_US' : "{$locale}_MA",
            'og:title' => $page['title'] ?? $title,
            'og:description' => $description,
            'og:url' => $url($locale),
            'og:image' => $image,
        ] as $property => $content) {
            $tags[] = "<meta data-page property=\"{$property}\" content=\"".e($content).'">';
        }
        $tags[] = '<meta data-page name="twitter:card" content="summary_large_image">';

        if (isset($page['schema'])) {
            $tags[] = '<script data-page type="application/ld+json">'.$this->json($this->schema($page['schema'], $url($locale))).'</script>';
        }

        return $tags;
    }

    /**
     * Only facts from the database. A rating appears once real reviews are approved.
     *
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>
     */
    private function schema(array $item, string $url): array
    {
        return array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            'name' => $item['name'],
            'description' => $item['description'],
            'image' => array_map(fn ($image) => ImageService::shareUrl($image['url']), $item['images']),
            'sku' => $item['slug'],
            'offers' => [
                '@type' => 'Offer',
                'url' => $url,
                'price' => Money::decimal(Money::cents($item['price'])),
                'priceCurrency' => 'MAD',
                'availability' => 'https://schema.org/'.($item['in_stock'] ? 'InStock' : 'OutOfStock'),
            ],
            'aggregateRating' => ($item['reviews_count'] ?? 0) > 0 ? [
                '@type' => 'AggregateRating',
                'ratingValue' => $item['rating_average'],
                'reviewCount' => $item['reviews_count'],
            ] : null,
        ]);
    }

    /** Full public address of a store page. */
    public static function address(string $locale, string $path = ''): string
    {
        return config('app.url')."/{$locale}".($path === '' ? '' : '/'.implode('/', array_map(rawurlencode(...), explode('/', $path))));
    }

    private function pixel(string $name, string $pattern): ?string
    {
        $id = trim((string) config("pixels.{$name}"));

        return preg_match($pattern, $id) ? $id : null;
    }

    /** @return array<string, array{file: string, imports?: list<string>, isEntry?: bool, assets?: list<string>}> */
    private function manifest(): array
    {
        return once(fn () => json_decode((string) file_get_contents(public_path('build/.vite/manifest.json')), true) ?? []);
    }

    /**
     * Download the page's own code together with the main script, not after it.
     *
     * @return list<string>
     */
    private function scripts(string $file): array
    {
        $manifest = $this->manifest();
        $files = [];
        $add = function (string $key) use (&$add, &$files, $manifest) {
            $chunk = $manifest[$key] ?? null;
            if ($chunk === null || isset($files[$key]) || ($chunk['isEntry'] ?? false)) {
                return;
            }
            $files[$key] = $chunk['file'];
            array_map($add, $chunk['imports'] ?? []);
        };
        $add($file);

        return array_map(fn ($name) => '<link rel="modulepreload" href="/build/'.e($name).'">', array_values($files));
    }

    /** @return list<string> */
    private function fonts(): array
    {
        $files = array_filter(
            array_column($this->manifest(), 'file'),
            fn ($file) => preg_match('/plex-sans-arabic-latin-(400|700)-normal.*woff2$/', $file),
        );

        return array_map(
            fn ($file) => '<link rel="preload" as="font" type="font/woff2" crossorigin href="/build/'.e($file).'">',
            array_values(array_unique($files)),
        );
    }

    /** Safe inside a script element: "<" can never close it. */
    private function json(mixed $data): string
    {
        return json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    /** @param list<string> $head */
    private function html(string $locale, array $head, string $title): string
    {
        $html = (string) file_get_contents(public_path('build/index.html'));
        $start = '<html lang="'.$locale.'" dir="ltr">';

        // Callbacks, because "$1" in a product name must stay as it is.
        $html = preg_replace_callback('/<html[^>]*>/', fn () => $start, $html, 1);
        $html = preg_replace_callback('#<title>.*?</title>#s', fn () => '<title>'.e($title)."</title>\n    ".implode("\n    ", $head), (string) $html, 1);

        return (string) $html;
    }
}
