<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EventSeat extends Model
{
    protected $fillable = [
        'event_id',
        'ticket_tier_id',
        'order_id',
        'row_code',
        'seat_number',
        'seat_code',
        'status',
        'user_id',
        'reserved_until',
    ];

    public function event()
    {
        return $this->belongsTo(Event::class);
    }

    public function tier()
    {
        return $this->belongsTo(TicketTier::class, 'ticket_tier_id');
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
