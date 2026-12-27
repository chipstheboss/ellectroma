<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/** Tells the store owner about new orders on Telegram. Off until both TELEGRAM_ values are set. */
class TelegramService
{
    public function isEnabled(): bool
    {
        return config('services.telegram.token') && config('services.telegram.chat_id');
    }

    /** A problem with Telegram is only logged: the order is already saved. */
    public function orderPlaced(Order $order): void
    {
        if (! $this->isEnabled()) {
            return;
        }

        try {
            $this->send($this->orderText($order));
        } catch (RuntimeException $e) {
            Log::error("Telegram alert not sent for order {$order->number}: {$e->getMessage()}");
        }
    }

    public function send(string $text): void
    {
        $this->call('sendMessage', [
            'chat_id' => config('services.telegram.chat_id'),
            'text' => $text,
            'link_preview_options' => ['is_disabled' => true],
        ]);
    }

    /**
     * The chats that wrote to the bot recently, to find the value of TELEGRAM_CHAT_ID.
     *
     * @return array<int|string, string>
     */
    public function chats(): array
    {
        return collect($this->call('getUpdates'))
            ->map(fn (array $update) => $update['message']['chat'] ?? $update['my_chat_member']['chat'] ?? null)
            ->filter()
            ->mapWithKeys(fn (array $chat) => [$chat['id'] => $chat['title'] ?? $chat['first_name'] ?? ''])
            ->all();
    }

    /** Without the customer's name, phone or address, which stay in the admin. */
    private function orderText(Order $order): string
    {
        $order->loadMissing(['items', 'city']);

        return implode("\n", [
            __('api.telegram_order', ['number' => $order->number], 'fr'),
            '',
            ...$order->items->map(fn (OrderItem $item) => "{$item->quantity} × {$item->name}"),
            '',
            __('api.telegram_total', ['total' => $order->total], 'fr'),
            __('api.telegram_city', ['city' => $order->city->name_fr], 'fr'),
            config('app.frontend_url')."/admin/orders/{$order->id}",
        ]);
    }

    /**
     * The address contains the secret token, so the original error, which may quote it, is never passed on.
     *
     * @param  array<string, mixed>  $data
     * @return array<mixed>
     */
    private function call(string $method, array $data = []): array
    {
        try {
            $response = Http::connectTimeout(3)->timeout(5)
                ->post('https://api.telegram.org/bot'.config('services.telegram.token')."/{$method}", $data);
        } catch (ConnectionException) {
            throw new RuntimeException('Telegram cannot be reached.');
        }

        if (! $response->successful()) {
            throw new RuntimeException("Telegram answered {$response->status()}: ".$response->json('description'));
        }

        return (array) $response->json('result');
    }
}
