<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Reservation;
use App\Models\ReservationItem;
use App\Models\Ticket;
use App\Models\TicketCategory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ReservationController extends Controller
{
    /**
     * POST /api/v1/event/{id}/reservasi
     * Body contoh:
     * {
     *   "items": [
     *     { "ticket_category_id": 1, "quantity": 2 }
     *   ]
     * }
     */
    public function store(Request $request, int $eventId)
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.ticket_category_id' => 'required|integer|distinct',
            'items.*.quantity' => 'required|integer|min:1|max:2',
        ]);

        $event = Event::where('status', 'published')->findOrFail($eventId);
        $userId = $request->user()->id;

        // Gabungkan dan urutkan berdasarkan ticket_category_id ASC untuk mencegah database deadlock
        $requestedItems = collect($validated['items'])
            ->sortBy('ticket_category_id')
            ->values();

        $totalRequestedQty = $requestedItems->sum('quantity');
        if ($totalRequestedQty > 2) {
            return response()->json([
                'message' => 'Maksimal pemesanan adalah 2 tiket per transaksi.',
            ], 422);
        }

        try {
            $reservation = DB::transaction(function () use ($userId, $event, $requestedItems, $totalRequestedQty) {
                // 1. Lock baris user agar tidak bisa bypass limit 2 tiket via concurrent request
                User::where('id', $userId)->lockForUpdate()->first();

                // 2. Hitung tiket yang sudah dimiliki (confirmed) atau masih ditahan (pending & belum expired)
                $existingTicketCount = ReservationItem::whereHas('reservation', function ($q) use ($userId, $event) {
                    $q->where('user_id', $userId)
                      ->where('event_id', $event->id)
                      ->where(function ($sub) {
                          $sub->where('status', 'confirmed')
                              ->orWhere(function ($pending) {
                                  $pending->where('status', 'pending')
                                          ->where('expires_at', '>', now());
                              });
                      });
                })->sum('quantity');

                if (($existingTicketCount + $totalRequestedQty) > 2) {
                    throw ValidationException::withMessages([
                        'items' => ["Batas maksimal 2 tiket per akun untuk event ini terlampaui (sudah memiliki/menahan {$existingTicketCount} tiket)."],
                    ]);
                }

                // 3. Lock semua kategori tiket yang diminta secara berurutan
                $categoryIds = $requestedItems->pluck('ticket_category_id')->all();
                $categories = TicketCategory::where('event_id', $event->id)
                    ->whereIn('id', $categoryIds)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                if ($categories->count() !== count($categoryIds)) {
                    throw ValidationException::withMessages([
                        'items' => ['Kategori tiket tidak valid untuk event ini.'],
                    ]);
                }

                // 4. Validasi kecukupan kuota
                foreach ($requestedItems as $item) {
                    $category = $categories->get($item['ticket_category_id']);
                    if ($category->available_quota < $item['quantity']) {
                        throw ValidationException::withMessages([
                            'items' => ["Kuota kategori {$category->name} tidak mencukupi (tersisa {$category->available_quota})."],
                        ]);
                    }
                }

                // 5. Buat reservasi sementara (tahan kuota selama 10 menit)
                $reservation = Reservation::create([
                    'user_id' => $userId,
                    'event_id' => $event->id,
                    'reservation_code' => 'RSV-' . strtoupper(Str::random(8)),
                    'status' => 'pending',
                    'expires_at' => now()->addMinutes(10),
                ]);

                // 6. Kurangi available_quota & simpan detail item
                foreach ($requestedItems as $item) {
                    $category = $categories->get($item['ticket_category_id']);
                    $category->decrement('available_quota', $item['quantity']);

                    ReservationItem::create([
                        'reservation_id' => $reservation->id,
                        'ticket_category_id' => $category->id,
                        'quantity' => $item['quantity'],
                        'unit_price' => $category->price,
                    ]);
                }

                return $reservation->load('items.ticketCategory');
            });

            return response()->json([
                'message' => 'Reservasi berhasil dibuat. Segera konfirmasi dalam 10 menit.',
                'data' => $reservation,
            ], 201);

        } catch (ValidationException $e) {
            return response()->json([
                'message' => collect($e->errors())->flatten()->first(),
                'errors' => $e->errors(),
            ], 422);
        }
    }

    /**
     * POST /api/v1/reservasi/{id}/konfirmasi
     */
    public function confirm(Request $request, int $id)
    {
        $userId = $request->user()->id;

        $result = DB::transaction(function () use ($id, $userId) {
            $reservation = Reservation::with('items')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            if (! $reservation) {
                return ['status' => 404, 'body' => ['message' => 'Reservasi tidak ditemukan.']];
            }

            if ($reservation->user_id !== $userId) {
                return ['status' => 403, 'body' => ['message' => 'Anda tidak berhak mengonfirmasi reservasi ini.']];
            }

            if ($reservation->status === 'confirmed') {
                return [
                    'status' => 409,
                    'body' => [
                        'message' => 'Reservasi sudah dikonfirmasi sebelumnya.',
                        'data' => $reservation->load('tickets'),
                    ],
                ];
            }

            // Lazy Expiration: jika sudah melewati expires_at, kembalikan kuota saat itu juga
            if ($reservation->status === 'expired' || now()->greaterThan($reservation->expires_at)) {
                if ($reservation->status === 'pending') {
                    $this->releaseReservationQuota($reservation);
                }

                return [
                    'status' => 410,
                    'body' => ['message' => 'Reservasi telah kedaluwarsa (melebihi batas 10 menit). Kuota telah dikembalikan.'],
                ];
            }

            if ($reservation->status !== 'pending') {
                return ['status' => 422, 'body' => ['message' => 'Status reservasi tidak valid untuk dikonfirmasi.']];
            }

            // Ubah status menjadi confirmed & terbitkan tiket satuan (masing-masing punya kode QR unik)
            $reservation->update([
                'status' => 'confirmed',
                'confirmed_at' => now(),
            ]);

            foreach ($reservation->items as $item) {
                for ($i = 0; $i < $item->quantity; $i++) {
                    Ticket::create([
                        'reservation_id' => $reservation->id,
                        'ticket_category_id' => $item->ticket_category_id,
                        'event_id' => $reservation->event_id,
                        'user_id' => $reservation->user_id,
                        'ticket_code' => sprintf('TKT-E%d-%s', $reservation->event_id, strtoupper(Str::random(10))),
                        'status' => 'valid',
                    ]);
                }
            }

            return [
                'status' => 200,
                'body' => [
                    'message' => 'Reservasi berhasil dikonfirmasi dan tiket telah diterbitkan.',
                    'data' => $reservation->load(['tickets.category', 'event']),
                ],
            ];
        });

        return response()->json($result['body'], $result['status']);
    }

    /**
     * Mengembalikan kuota kategori tiket secara aman (urut ID + lockForUpdate)
     */
    private function releaseReservationQuota(Reservation $reservation): void
    {
        $sortedItems = $reservation->items->sortBy('ticket_category_id');
        $categoryIds = $sortedItems->pluck('ticket_category_id')->all();

        $categories = TicketCategory::whereIn('id', $categoryIds)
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
    }
}