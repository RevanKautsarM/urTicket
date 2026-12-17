<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EventTeamMember extends Model
{
    protected $fillable = [
        'event_id', 'user_id', 'permissions', 'invitation_status',
        'granted_by', 'start_time', 'expiration_time', 'revoked_at', 'read_at',
    ];

    protected $casts = [
        'permissions' => 'array',
        'start_time' => 'datetime',
        'expiration_time' => 'datetime',
        'revoked_at' => 'datetime',
        'read_at' => 'datetime',
    ];

    public function event()
    {
        return $this->belongsTo(Event::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function granter()
    {
        return $this->belongsTo(User::class, 'granted_by');
    }

    public function isCurrentlyActive(): bool
    {
        if ($this->invitation_status !== 'accepted' || $this->revoked_at !== null) {
            return false;
        }
        $now = now();
        if ($this->start_time && $now->lt($this->start_time)) {
            return false;
        }
        if ($this->expiration_time && $now->gt($this->expiration_time)) {
            return false;
        }
        return true;
    }
}
