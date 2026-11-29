<?php

use App\Models\Reservation;
use App\Models\TicketCategory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Schedule::call(function () {
    $expiredIds = Reservation::where('status', 'pending')
        ->where('expires_at', '<=', now())
        ->pluck('id');

    foreach ($expiredIds as $id) {
        DB::transaction(function () use ($id) {
            $reservation = Reservation::with('items')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            if (! $reservation || $reservation->status !== 'pending' || $reservation->expires_at->isFuture()) {
                return;
            }

            $sortedItems = $reservation->items->sortBy('ticket_category_id');
            $categories = TicketCategory::whereIn('id', $sortedItems->pluck('ticket_category_id'))
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($sortedItems as $item) {
                if ($category = $categories->get($item->ticket_category_id)) {
                    $category->increment('available_quota', $item->quantity);
                }
            }

            $reservation->update(['status' => 'expired']);
        });
    }
})->name('expire-stale-reservations')->everyMinute()->withoutOverlapping();