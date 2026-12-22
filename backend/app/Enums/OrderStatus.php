<?php

namespace App\Enums;

enum OrderStatus: string
{
    case New = 'new';
    case Confirmed = 'confirmed';
    case Refused = 'refused';
    case Shipped = 'shipped';
    case OutForDelivery = 'out_for_delivery';
    case Delivered = 'delivered';
    case Returned = 'returned';

    /** @return list<self> */
    public function next(): array
    {
        return match ($this) {
            self::New => [self::Confirmed, self::Refused],
            self::Confirmed => [self::Shipped, self::Refused],
            self::Shipped => [self::OutForDelivery, self::Delivered, self::Refused, self::Returned],
            self::OutForDelivery => [self::Delivered, self::Refused, self::Returned],
            self::Delivered, self::Refused => [self::Returned],
            self::Returned => [],
        };
    }

    public function isBeforeShipping(): bool
    {
        return $this === self::New || $this === self::Confirmed;
    }

    public function restoresStock(): bool
    {
        return $this === self::Refused || $this === self::Returned;
    }
}
