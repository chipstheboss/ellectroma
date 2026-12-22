<?php

namespace Tests\Feature\Api\V1;

use Illuminate\Support\Facades\Route;
use Symfony\Component\Yaml\Yaml;
use Tests\TestCase;

class OpenApiTest extends TestCase
{
    public function test_every_endpoint_is_documented_and_nothing_else(): void
    {
        $documented = [];
        foreach (Yaml::parseFile(base_path('docs/openapi.yaml'))['paths'] as $path => $operations) {
            foreach (array_intersect(array_keys($operations), ['get', 'post', 'put', 'patch', 'delete']) as $method) {
                $documented[] = strtoupper($method).' '.$path;
            }
        }

        $actual = [];
        foreach (Route::getRoutes() as $route) {
            if (str_starts_with($route->uri(), 'api/v1/')) {
                // Updates accept PUT as well, but PATCH is the documented one.
                foreach (array_diff($route->methods(), ['HEAD', 'PUT']) as $method) {
                    $actual[] = $method.' '.substr($route->uri(), strlen('api/v1'));
                }
            }
        }

        $this->assertEqualsCanonicalizing($actual, $documented);
    }
}
