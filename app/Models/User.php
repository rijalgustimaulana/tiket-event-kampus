<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'users';

    protected $fillable = [
        'nama',
        'email',
        'password',
        'role',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isPeserta(): bool
    {
        return $this->role === 'peserta';
    }

    public function isPanitia(): bool
    {
        return $this->role === 'panitia';
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function reservasi(): HasMany
    {
        return $this->hasMany(Reservasi::class, 'user_id');
    }

    public function tiket(): HasMany
    {
        return $this->hasMany(Tiket::class, 'user_id');
    }

    public function eventDitugaskan(): BelongsToMany
    {
        return $this->belongsToMany(Event::class, 'event_panitia', 'user_id', 'event_id')
            ->withTimestamps();
    }
}