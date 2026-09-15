<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    protected $fillable = [
        'category_id', 'title', 'slug', 'poster', 
        'description', 'date', 'location', 'price', 
        'quota', 'status', 'has_seat_selection'
    ];

    protected function casts(): array
    {
        return [
            'date' => 'datetime',
            'has_seat_selection' => 'boolean',
        ];
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function tiers()
    {
        return $this->hasMany(TicketTier::class);
    }

    public function seats()
    {
        return $this->hasMany(EventSeat::class);
    }
}
