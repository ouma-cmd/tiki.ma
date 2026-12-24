<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserPaymentCard extends Model
{
    use HasFactory;

    protected $table = 'user_payment_cards';

    protected $fillable = [
        'user_id',
        'card_holder',
        'brand',
        'last4',
        'expiry_month',
        'expiry_year',
        'is_default',
    ];

    protected $casts = [
        'expiry_month' => 'integer',
        'expiry_year' => 'integer',
        'is_default' => 'boolean',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
