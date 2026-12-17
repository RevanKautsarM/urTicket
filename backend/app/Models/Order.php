<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'user_id', 'event_id', 'ticket_tier_id', 'order_number', 'status',
        'total_price', 'commission_rate', 'commission_amount', 'net_amount', 'quantity'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function event()
    {
        return $this->belongsTo(Event::class);
    }

    public function tier()
    {
        return $this->belongsTo(TicketTier::class, 'ticket_tier_id');
    }

    public function tickets()
    {
        return $this->hasMany(Ticket::class);
    }

    public function payment()
    {
        return $this->hasOne(Payment::class);
    }
}
