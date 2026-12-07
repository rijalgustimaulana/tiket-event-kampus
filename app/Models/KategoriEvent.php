<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KategoriEvent extends Model
{
    protected $table = 'kategori_event';

    protected $fillable = ['nama'];

    public function event(): HasMany
    {
        return $this->hasMany(Event::class, 'kategori_event_id');
    }
}