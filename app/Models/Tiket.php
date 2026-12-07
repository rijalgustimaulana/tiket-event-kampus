<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Tiket extends Model
{
    protected $table = 'tiket';

    protected $fillable = [
        'reservasi_id',
        'user_id',
        'event_id',
        'kategori_tiket_id',
        'kode',
        'status',
    ];

    public function reservasi(): BelongsTo
    {
        return $this->belongsTo(Reservasi::class, 'reservasi_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'event_id');
    }

    public function kategoriTiket(): BelongsTo
    {
        return $this->belongsTo(KategoriTiket::class, 'kategori_tiket_id');
    }

    public function checkIn(): HasOne
    {
        return $this->hasOne(CheckIn::class, 'tiket_id');
    }
}