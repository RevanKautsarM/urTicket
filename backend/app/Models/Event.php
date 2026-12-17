<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    protected $fillable = [
        'category_id', 'title', 'slug', 'poster', 
        'description', 'date', 'location', 'google_maps_url', 'latitude', 'longitude', 'price', 
        'quota', 'status', 'has_seat_selection', 'admin_id'
    ];

    protected function casts(): array
    {
        return [
            'date' => 'datetime',
            'has_seat_selection' => 'boolean',
        ];
    }

    protected $appends = [
        'operational_status',
        'is_scanner_active',
    ];

    public function getOperationalStatusAttribute(): string
    {
        if (empty($this->date)) {
            return 'Incomplete';
        }
        $now = now('Asia/Jakarta');
        $start = \Carbon\Carbon::parse($this->date, 'Asia/Jakarta');
        $end = $start->copy()->addHours(6);

        if ($now->lt($start)) {
            return 'Upcoming';
        }
        if ($now->lte($end)) {
            return 'Ongoing';
        }
        return 'Ended';
    }

    public function getIsScannerActiveAttribute(): bool
    {
        return $this->status === 'published' && $this->operational_status === 'Ongoing';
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
