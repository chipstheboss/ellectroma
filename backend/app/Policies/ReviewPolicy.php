<?php

namespace App\Policies;

use App\Models\User;

class ReviewPolicy extends AdminPolicy
{
    /** Spam and abuse are hidden with a reason instead. */
    public function delete(User $user): bool
    {
        return false;
    }
}
