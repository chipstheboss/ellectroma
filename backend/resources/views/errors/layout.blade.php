@php($locale = in_array(request()->segment(1), \App\Support\Languages::ALL, true) ? request()->segment(1) : 'ar')
<!doctype html>
<html lang="{{ $locale }}" dir="{{ $locale === 'ar' ? 'rtl' : 'ltr' }}">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex">
    <title>{{ __('pages.site', [], $locale) }}</title>
    <style>
      body { display: grid; min-height: 100vh; place-content: center; margin: 0; padding: 1.5rem; font: 1.25rem/1.6 system-ui, sans-serif; text-align: center; color: #0b1f3a; background: #e4f9f3 }
      a { color: inherit }
    </style>
  </head>
  <body>
    <p>{{ __("pages.{$message}", [], $locale) }}</p>
    <p><a href="/{{ $locale }}">{{ __('pages.back', [], $locale) }}</a></p>
  </body>
</html>
