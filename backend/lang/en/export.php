<?php

return [
    'columns' => [
        'number' => 'Order',
        'date' => 'Date',
        'status' => 'Status',
        'customer_name' => 'Name',
        'phone' => 'Phone',
        'city' => 'City',
        'address' => 'Address',
        'items' => 'Items',
        'subtotal' => 'Subtotal',
        'delivery_fee' => 'Delivery',
        'total' => 'Total',
        'notes' => 'Notes',
    ],
    'status' => [
        'new' => 'New',
        'confirmed' => 'Confirmed',
        'refused' => 'Refused',
        'shipped' => 'Shipped',
        'out_for_delivery' => 'Out for delivery',
        'delivered' => 'Delivered',
        'returned' => 'Returned',
    ],
];
