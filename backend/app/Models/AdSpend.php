<?php

namespace App\Models;

use Database\Factories\AdSpendFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['date', 'platform', 'amount'])]
class AdSpend extends Model
{
    /** @use HasFactory<AdSpendFactory> */
    use HasFactory;

    protected $table = 'ad_spend';

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'date' => 'date',
            'amount' => 'decimal:2',
        ];
    }
}
