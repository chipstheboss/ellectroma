<?php

use App\Enums\UserRole;
use App\Models\User;
use App\Services\LaunchCheckService;
use App\Services\TelegramService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

Artisan::command('db:prepare', function () {
    if (DB::getDriverName() !== 'pgsql') {
        $this->error('DB_CONNECTION must be pgsql.');

        return 1;
    }

    $schema = DB::getConfig('search_path');
    DB::statement('create schema if not exists '.DB::getQueryGrammar()->wrap($schema));

    $this->info("Connected. Schema \"{$schema}\" is ready.");

    return 0;
})->purpose('Test the PostgreSQL connection and create the private schema');

Artisan::command('admin:create', function () {
    $input = [
        'name' => $this->ask('Name'),
        'email' => $this->ask('Email'),
        'password' => $this->secret('Password (at least 12 characters)'),
    ];
    $validator = Validator::make($input, [
        'name' => ['required', 'string', 'max:255'],
        'email' => ['required', 'email', 'max:255', 'unique:users'],
        'password' => ['required', 'string', 'min:12'],
    ]);

    if ($validator->fails()) {
        foreach ($validator->errors()->keys() as $field) {
            $this->error("The {$field} is not valid, too short or already used.");
        }

        return 1;
    }

    $user = new User($input);
    $user->role = UserRole::Admin;
    $user->save();
    $this->info('Admin created.');

    return 0;
})->purpose('Create an admin account. There is no public registration.');

Artisan::command('telegram:test', function (TelegramService $telegram) {
    if (! config('services.telegram.token')) {
        $this->error('Set TELEGRAM_BOT_TOKEN first. The steps are in README.md.');

        return 1;
    }

    try {
        if ($telegram->isEnabled()) {
            $telegram->send('Ellectroma: test');
            $this->info('Message sent. Look at Telegram.');

            return 0;
        }

        $chats = $telegram->chats();
    } catch (RuntimeException $e) {
        $this->error($e->getMessage());

        return 1;
    }

    $this->line($chats === []
        ? 'Send any message to your bot in Telegram, then run this again.'
        : 'Add the line of your chat to the settings, then run this again:');
    foreach ($chats as $id => $name) {
        $this->line("TELEGRAM_CHAT_ID={$id}   ({$name})");
    }

    return 1;
})->purpose('Find your Telegram chat number, or send a test alert');

Artisan::command('store:check', function (LaunchCheckService $checks) {
    $failed = 0;
    foreach ($checks->run() as ['label' => $label, 'ok' => $ok, 'help' => $help]) {
        $this->line(($ok ? '<info>OK  </info>' : '<error>FIX </error>').' '.$label.($ok ? '' : ". {$help}"));
        $failed += $ok ? 0 : 1;
    }
    $this->newLine();
    $this->line($failed === 0 ? 'Ready.' : "To fix: {$failed}");

    return $failed === 0 ? 0 : 1;
})->purpose('Check that the store is safe and complete before it opens');
