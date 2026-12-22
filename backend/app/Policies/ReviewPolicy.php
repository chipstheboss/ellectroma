<?php

namespace App\Policies;

use App\Models\User;

class ReviewPolicy extends AdminPolicy
{
    /** Reviews only come from real customers. */
    public function create(User $user): bool
    {
        return false;
    }

    /** Spam and abuse are hidden with a reason instead. */
    public function delete(User $user): bool
    {
        return false;
    }
}
