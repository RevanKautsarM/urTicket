<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Ticket extends Model
{
    protected $fillable = [
        'order_id', 'ticket_number', 'secret_key', 'seat_code', 'qr_code_path', 'status'
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
