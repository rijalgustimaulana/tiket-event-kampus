<?php

use App\Models\Reservasi;
use Illuminate\Support\Facades\Schedule;

Schedule::call(function () {
    Reservasi::where('status', 'aktif')
        ->where('expires_at', '<=', now())
        ->update(['status' => 'kedaluwarsa']);
})->name('expire-stale-reservations')->everyMinute()->withoutOverlapping();