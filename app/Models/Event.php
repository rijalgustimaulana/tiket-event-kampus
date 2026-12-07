<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    protected $table = 'event';

    protected $fillable = [
        'kategori_event_id',
        'judul',
        'deskripsi',
        'lokasi',
        'waktu_mulai',
        'waktu_selesai',
        'status',
    ];

    protected $casts = [
        'waktu_mulai' => 'datetime',
        'waktu_selesai' => 'datetime',
    ];

    public function kategoriEvent(): BelongsTo
    {
        return $this->belongsTo(KategoriEvent::class, 'kategori_event_id');
    }

    public function kategoriTiket(): HasMany
    {
        return $this->hasMany(KategoriTiket::class, 'event_id');
    }

    public function reservasi(): HasMany
    {
        return $this->hasMany(Reservasi::class, 'event_id');
    }

    public function tiket(): HasMany
    {
        return $this->hasMany(Tiket::class, 'event_id');
    }

    public function panitia(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'event_panitia', 'event_id', 'user_id')
            ->withTimestamps();
    }
}