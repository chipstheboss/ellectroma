<?php

return [
    'columns' => [
        'number' => 'رقم الطلب',
        'date' => 'التاريخ',
        'status' => 'الحالة',
        'customer_name' => 'الاسم',
        'phone' => 'الهاتف',
        'city' => 'المدينة',
        'address' => 'العنوان',
        'items' => 'المنتجات',
        'subtotal' => 'مجموع المنتجات',
        'delivery_fee' => 'رسوم التوصيل',
        'total' => 'المجموع',
        'notes' => 'ملاحظات',
    ],
    'status' => [
        'new' => 'جديد',
        'confirmed' => 'مؤكد',
        'refused' => 'مرفوض',
        'shipped' => 'مُرسل',
        'out_for_delivery' => 'قيد التوصيل',
        'delivered' => 'تم التسليم',
        'returned' => 'مُرجع',
    ],
];
