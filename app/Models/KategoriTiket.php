<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KategoriTiket extends Model
{
    protected $table = 'kategori_tiket';

    protected $fillable = [
        'event_id',
        'nama',
        'harga',
        'kuota',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class, 'event_id');
    }

    public function reservasi(): HasMany
    {
        return $this->hasMany(Reservasi::class, 'kategori_tiket_id');
    }

    public function tiket(): HasMany
    {
        return $this->hasMany(Tiket::class, 'kategori_tiket_id');
    }

    public function hitungSisaKuota(): int
    {
        $tiketTerpakai = $this->tiket()
            ->whereIn('status', ['valid', 'terpakai'])
            ->count();

        $reservasiAktif = (int) $this->reservasi()
            ->where('status', 'aktif')
            ->where('expires_at', '>', now())
            ->sum('jumlah');

        return max(0, $this->kuota - ($tiketTerpakai + $reservasiAktif));
    }

    public function hitungSisaKuotaLocked(): int
    {
        $tiketTerpakai = $this->tiket()
            ->whereIn('status', ['valid', 'terpakai'])
            ->lockForUpdate()
            ->count();

        $reservasiAktif = (int) $this->reservasi()
            ->where('status', 'aktif')
            ->where('expires_at', '>', now())
            ->lockForUpdate()
            ->sum('jumlah');

        return max(0, $this->kuota - ($tiketTerpakai + $reservasiAktif));
    }
    
}