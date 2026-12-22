<?php

return [

    // Addresses of the proxy in front of the site, such as a load balancer or
    // Cloudflare, separated by commas. Leave empty when there is none: trusting
    // everyone would let visitors fake their address and avoid the rate limits.
    'proxies' => env('TRUSTED_PROXIES'),

];
