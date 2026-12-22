<?php

namespace App\Policies;

use App\Models\User;

class OrderPolicy extends AdminPolicy
{
    /** Orders only come from the checkout. */
    public function create(User $user): bool
    {
        return false;
    }

    /** Orders are the store's records, so they are never deleted. */
    public function delete(User $user): bool
    {
        return false;
    }
}
