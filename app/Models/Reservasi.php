<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
class Reservasi extends Model
{
    protected $table = 'reservasi';

    protected $fillable = [
        'user_id',
        'event_id',
        'kategori_tiket_id',
        'jumlah',
        'status',
        'expires_at',
        'dikonfirmasi_at',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'dikonfirmasi_at' => 'datetime',
    ];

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

    public function tiket(): HasMany
    {
        return $this->hasMany(Tiket::class, 'reservasi_id');
    }

    public function pembayaran(): HasOne
    {
        return $this->hasOne(Pembayaran::class, 'reservasi_id');
    }
}