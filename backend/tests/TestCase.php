<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Tests erase the database, so refuse to run against anything but a local one.
     */
    public function createApplication()
    {
        $app = parent::createApplication();
        $connection = $app['config']['database.connections.'.$app['config']['database.default']];

        $isLocal = $connection['driver'] === 'sqlite'
            ? $connection['database'] === ':memory:'
            : empty($connection['url']) && ($connection['host'] === '127.0.0.1'
                || ($connection['host'] === 'db' && $connection['database'] === 'ellectroma_test'));

        if (! $isLocal) {
            throw new RuntimeException('Tests stopped: the database is not local. Run "php artisan config:clear" and try again.');
        }

        return $app;
    }

    /** Symfony's test client asks for English unless told otherwise. The store asks for its own language. */
    protected function setUp(): void
    {
        parent::setUp();
        $this->withHeader('Accept-Language', 'ar');
    }
}
