<?php

namespace Tests\Feature\Api\V1;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_endpoint_reports_ok(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertExactJson(['data' => ['status' => 'ok']]);
    }

    public function test_unknown_api_routes_return_json_even_without_an_accept_header(): void
    {
        $this->get('/api/v1/does-not-exist')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonStructure(['message']);
    }

    public function test_cors_never_allows_another_origin(): void
    {
        config(['cors.allowed_origins' => ['https://shop.example']]);

        $this->getJson('/api/v1/health', ['Origin' => 'https://shop.example'])
            ->assertHeader('Access-Control-Allow-Origin', 'https://shop.example');

        $response = $this->getJson('/api/v1/health', ['Origin' => 'https://evil.example']);

        $this->assertNotContains(
            $response->headers->get('Access-Control-Allow-Origin'),
            ['*', 'https://evil.example'],
        );
    }
}
