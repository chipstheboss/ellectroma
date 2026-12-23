<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\City;
use App\Models\Order;
use App\Models\Pack;
use App\Models\Product;
use App\Models\User;
use App\Support\Money;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    /**
     * Create an order, or return the one already created with the same key.
     *
     * Check $order->wasRecentlyCreated to tell the two apart.
     *
     * @param  array{name: string, phone: string, city_id: int, address: string, items: list<array{product_id?: int, pack_id?: int, quantity: int}>}  $data
     */
    public function place(array $data, string $key): Order
    {
        [$products, $packs] = $this->mergeLines($data['items']);
        $hash = hash('sha256', (string) json_encode([
            $data['name'], $data['phone'], (int) $data['city_id'], $data['address'], $products, $packs,
        ]));

        if ($existing = $this->findExisting($key, $hash)) {
            return $existing;
        }

        try {
            return DB::transaction(fn () => $this->create($data, $products, $packs, $key, $hash), 3);
        } catch (UniqueConstraintViolationException $e) {
            // The same request won the race on another connection.
            return $this->findExisting($key, $hash) ?? throw $e;
        }
    }

    /**
     * Correct the customer details. A new city also changes the delivery fee, cost and total.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(Order $order, array $data): Order
    {
        return DB::transaction(function () use ($order, $data) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (isset($data['city_id']) && (int) $data['city_id'] !== $order->city_id) {
                if (! $order->status->isBeforeShipping()) {
                    throw ValidationException::withMessages(['city_id' => __('api.city_after_shipping')]);
                }
                $city = $this->activeCity($data['city_id']);
                $data['delivery_fee'] = $city->delivery_fee;
                $data['delivery_cost'] = $city->delivery_cost;
                $data['total'] = Money::decimal(Money::cents($order->subtotal) + Money::cents($city->delivery_fee));
            }

            $order->update($data);

            return $order;
        }, 3);
    }

    private function activeCity(int|string $id): City
    {
        return City::whereKey($id)->where('active', true)->first()
            ?? throw ValidationException::withMessages(['city_id' => __('api.city_unavailable')]);
    }

    public function changeStatus(Order $order, OrderStatus $status, User $user, ?string $note = null): Order
    {
        return DB::transaction(function () use ($order, $status, $user, $note) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (! in_array($status, $order->status->next(), true)) {
                throw ValidationException::withMessages(['status' => __('api.status_change')]);
            }

            if ($status->restoresStock() && $order->stock_restored_at === null) {
                $this->restoreStock($order);
            }

            $order->status = $status;
            $order->save();
            $order->statusHistory()->create(['status' => $status, 'user_id' => $user->id, 'note' => $note]);

            return $order;
        }, 3);
    }

    /**
     * Delete an order and everything attached to it.
     *
     * Products that never left the store go back into stock. An order with reviews is kept,
     * because reviews are never deleted.
     */
    public function delete(Order $order): void
    {
        DB::transaction(function () use ($order) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($order->reviews()->exists()) {
                abort(409, __('api.order_has_reviews'));
            }

            if ($order->status->isBeforeShipping() && $order->stock_restored_at === null) {
                $this->restoreStock($order);
            }

            $order->delete();
        }, 3);
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, int>  $productQuantities
     * @param  array<int, int>  $packQuantities
     */
    private function create(array $data, array $productQuantities, array $packQuantities, string $key, string $hash): Order
    {
        // Always lock packs, then products, each by id, so two orders cannot deadlock.
        $packs = Pack::whereKey(array_keys($packQuantities))->where('active', true)
            ->orderBy('id')->lockForUpdate()->get()->load('items')->keyBy('id');

        $needed = $productQuantities;
        foreach ($packQuantities as $packId => $quantity) {
            $pack = $packs->get($packId);
            if ($pack === null || $pack->items->isEmpty()) {
                $this->fail(__('api.item_unavailable'));
            }
            foreach ($pack->items as $item) {
                $needed[$item->product_id] = ($needed[$item->product_id] ?? 0) + $item->quantity * $quantity;
            }
        }

        $products = $this->lockProducts(array_keys($needed));

        // A double click may have finished while this request waited for the locks.
        if ($existing = $this->findExisting($key, $hash)) {
            return $existing;
        }

        foreach (array_keys($productQuantities) as $productId) {
            if (! $products->get($productId)?->active) {
                $this->fail(__('api.item_unavailable'));
            }
        }

        $locale = app()->getLocale();
        foreach ($needed as $productId => $quantity) {
            if ($products[$productId]->stock < $quantity) {
                $this->fail(__('api.out_of_stock', ['name' => $products[$productId]->{"name_{$locale}"}]));
            }
        }

        $items = [];
        foreach ($productQuantities as $productId => $quantity) {
            $product = $products[$productId];
            $items[] = [
                'product_id' => $productId,
                'name' => $product->{"name_{$locale}"},
                'unit_price' => $product->price,
                'unit_cost' => $product->cost_price,
                'quantity' => $quantity,
            ];
        }
        foreach ($packQuantities as $packId => $quantity) {
            $pack = $packs[$packId];
            $items[] = [
                'pack_id' => $packId,
                'name' => $pack->{"name_{$locale}"},
                'unit_price' => $pack->price,
                'unit_cost' => Money::decimal($pack->items->sum(
                    fn ($item) => Money::cents($products[$item->product_id]->cost_price) * $item->quantity
                )),
                'quantity' => $quantity,
            ];
        }

        $city = $this->activeCity($data['city_id']);
        $subtotal = array_sum(array_map(fn ($item) => Money::cents($item['unit_price']) * $item['quantity'], $items));

        $order = Order::create([
            'number' => $this->newNumber(),
            'customer_name' => $data['name'],
            'phone' => $data['phone'],
            'city_id' => $city->id,
            'address' => $data['address'],
            'subtotal' => Money::decimal($subtotal),
            'delivery_fee' => $city->delivery_fee,
            'delivery_cost' => $city->delivery_cost,
            'total' => Money::decimal($subtotal + Money::cents($city->delivery_fee)),
            'status' => OrderStatus::New,
            'idempotency_key' => $key,
            'idempotency_hash' => $hash,
        ]);
        $order->items()->createMany($items);
        $order->statusHistory()->create(['status' => OrderStatus::New]);

        foreach ($needed as $productId => $quantity) {
            $order->stockLines()->create(['product_id' => $productId, 'quantity' => $quantity]);
            $products[$productId]->decrement('stock', $quantity);
        }

        return $order->load('items');
    }

    private function restoreStock(Order $order): void
    {
        $lines = $order->stockLines()->get();
        $products = $this->lockProducts($lines->pluck('product_id')->all());

        foreach ($lines as $line) {
            $products[$line->product_id]->increment('stock', $line->quantity);
        }

        $order->stock_restored_at = now();
    }

    /**
     * @param  list<int>  $ids
     * @return Collection<int, Product>
     */
    private function lockProducts(array $ids): Collection
    {
        return Product::whereKey($ids)->orderBy('id')->lockForUpdate()->get()->keyBy('id');
    }

    private function findExisting(string $key, string $hash): ?Order
    {
        $order = Order::with('items')->where('idempotency_key', $key)->first();

        if ($order !== null && ! hash_equals((string) $order->idempotency_hash, $hash)) {
            abort(409, __('api.key_reused'));
        }

        return $order;
    }

    /**
     * Add up repeated lines.
     *
     * @param  list<array{product_id?: int, pack_id?: int, quantity: int}>  $items
     * @return array{array<int, int>, array<int, int>}
     */
    private function mergeLines(array $items): array
    {
        $products = $packs = [];
        foreach ($items as $item) {
            if (isset($item['product_id'])) {
                $products[(int) $item['product_id']] = ($products[(int) $item['product_id']] ?? 0) + (int) $item['quantity'];
            } else {
                $packs[(int) $item['pack_id']] = ($packs[(int) $item['pack_id']] ?? 0) + (int) $item['quantity'];
            }
        }
        ksort($products);
        ksort($packs);

        return [$products, $packs];
    }

    /** Short enough to read over the phone, without look-alike characters. */
    private function newNumber(): string
    {
        $alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
        $random = '';
        for ($i = 0; $i < 6; $i++) {
            $random .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }

        return 'EL-'.now('Africa/Casablanca')->format('ymd').'-'.$random;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['items' => $message]);
    }
}
