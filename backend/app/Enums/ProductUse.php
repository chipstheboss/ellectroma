<?php

namespace App\Enums;

/** What a product is best for, ticked by an admin. The store's guide only recommends from these. */
enum ProductUse: string
{
    case Sport = 'sport';
    case Calls = 'calls';
    case Music = 'music';
    case Travel = 'travel';
    case Work = 'work';
    case Battery = 'battery';
    case Compact = 'compact';
}
