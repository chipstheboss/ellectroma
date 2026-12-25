<?php

return [
    // The admin is warned when a product on sale has this many units left, or fewer.
    'low_stock' => (int) env('LOW_STOCK', 5),
];
