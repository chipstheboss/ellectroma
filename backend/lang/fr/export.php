<?php

return [
    'columns' => [
        'number' => 'Commande',
        'date' => 'Date',
        'status' => 'Statut',
        'customer_name' => 'Nom',
        'phone' => 'Téléphone',
        'city' => 'Ville',
        'address' => 'Adresse',
        'items' => 'Articles',
        'subtotal' => 'Sous-total',
        'delivery_fee' => 'Livraison',
        'total' => 'Total',
        'notes' => 'Notes',
    ],
    'status' => [
        'new' => 'Nouvelle',
        'confirmed' => 'Confirmée',
        'refused' => 'Refusée',
        'shipped' => 'Expédiée',
        'out_for_delivery' => 'En livraison',
        'delivered' => 'Livrée',
        'returned' => 'Retournée',
    ],
];
