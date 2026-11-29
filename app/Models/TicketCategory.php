<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TicketCategory extends Model
{
    protected $fillable = [
        'event_id', 'name', 'price', 'quota', 'available_quota',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }
}