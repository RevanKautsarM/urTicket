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
        if ($this->status === 'completed') {
            return 'Ended';
        }

        $now = now('Asia/Jakarta');
        $rawDate = $this->getRawOriginal('date') ?? $this->date;
        $start = \Carbon\Carbon::parse($rawDate, 'Asia/Jakarta')->setTimezone('Asia/Jakarta');

        if ($now->lt($start)) {
            return 'Upcoming';
        }

        if (!empty($this->end_date)) {
            $endRaw = $this->end_date . (!empty($this->end_time) ? ' ' . $this->end_time : ' 23:59:59');
            $end = \Carbon\Carbon::parse($endRaw, 'Asia/Jakarta')->setTimezone('Asia/Jakarta');
            if ($now->gte($end)) {
                return 'Ended';
            }
        }

        return 'Ongoing';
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
