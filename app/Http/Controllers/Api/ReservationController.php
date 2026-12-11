<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\KategoriTiket;
use App\Models\Reservasi;
use App\Models\Tiket;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ReservationController extends Controller
{
    /**
     * GET /api/v1/reservasi
     */
    public function index(Request $request)
    {
        $reservasi = Reservasi::with(['event', 'kategoriTiket', 'tiket'])
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get();

        return response()->json([
            'data' => $reservasi,
        ]);
    }

    /**
     * GET /api/v1/reservasi/{id}
     */
    public function show(Request $request, int $id)
    {
        $reservasi = Reservasi::with(['event', 'kategoriTiket', 'tiket'])->find($id);

        if (! $reservasi) {
            return response()->json(['message' => 'Reservasi tidak ditemukan.'], 404);
        }

        if ($reservasi->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Anda tidak berhak melihat reservasi ini.'], 403);
        }

        return response()->json([
            'data' => $reservasi,
        ]);
    }

    /**
     * POST /api/v1/event/{id}/reservasi
     * Body: { "kategori_tiket_id": 1, "jumlah": 2 }
     */
    public function store(Request $request, int $eventId)
    {
        $validated = $request->validate([
            'kategori_tiket_id' => 'required|integer',
            'jumlah' => 'required|integer|min:1|max:2',
        ]);

        $event = Event::where('status', 'terbit')->find($eventId);
        if (! $event) {
            return response()->json(['message' => 'Event tidak ditemukan atau belum terbit.'], 404);
        }

        $userId = $request->user()->id;

        try {
            $reservasi = DB::transaction(function () use ($userId, $event, $validated) {
                // 1. Kunci baris user agar request bersamaan dari akun sama tidak tembus batas 2 tiket
                User::where('id', $userId)->lockForUpdate()->first();

                // 2. Kunci baris kategori_tiket SEBELUM query SELECT lain membuka snapshot MVCC
                $kategoriTiket = KategoriTiket::where('event_id', $event->id)
                    ->where('id', $validated['kategori_tiket_id'])
                    ->lockForUpdate()
                    ->first();

                if (! $kategoriTiket) {
                    throw ValidationException::withMessages([
                        'kategori_tiket_id' => ['Kategori tiket tidak ditemukan untuk event ini.'],
                    ]);
                }

                // 3. Hitung total tiket aktif milik user pada event ini (menggunakan locking read)
                $jumlahReservasiAktif = (int) Reservasi::where('user_id', $userId)
                    ->where('event_id', $event->id)
                    ->where('status', 'aktif')
                    ->where('expires_at', '>', now())
                    ->lockForUpdate()
                    ->sum('jumlah');

                $jumlahTiketDimiliki = Tiket::where('user_id', $userId)
                    ->where('event_id', $event->id)
                    ->whereIn('status', ['valid', 'terpakai'])
                    ->lockForUpdate()
                    ->count();

                $totalDimiliki = $jumlahReservasiAktif + $jumlahTiketDimiliki;

                if (($totalDimiliki + $validated['jumlah']) > 2) {
                    throw ValidationException::withMessages([
                        'jumlah' => ["Batas maksimal 2 tiket per akun untuk event ini terlampaui (saat ini memiliki/menahan {$totalDimiliki} tiket)."],
                    ]);
                }

                // 4. Hitung sisa kuota dinamis dengan current read (anti-snapshot lama)
                $sisaKuota = $kategoriTiket->hitungSisaKuotaLocked();

                if ($sisaKuota < $validated['jumlah']) {
                    throw ValidationException::withMessages([
                        'jumlah' => ["Kuota kategori {$kategoriTiket->nama} tidak mencukupi (tersisa {$sisaKuota})."],
                    ]);
                }

                // 5. Simpan reservasi sementara selama 10 menit
                $reservasi = Reservasi::create([
                    'user_id' => $userId,
                    'event_id' => $event->id,
                    'kategori_tiket_id' => $kategoriTiket->id,
                    'jumlah' => $validated['jumlah'],
                    'status' => 'aktif',
                    'expires_at' => now()->addMinutes(10),
                ]);

                return $reservasi->load(['event', 'kategoriTiket']);
            });

            return response()->json([
                'message' => 'Reservasi berhasil dibuat. Segera konfirmasi dalam 10 menit.',
                'data' => $reservasi,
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
            $reservasi = Reservasi::where('id', $id)
                ->lockForUpdate()
                ->first();

            if (! $reservasi) {
                return ['status' => 404, 'body' => ['message' => 'Reservasi tidak ditemukan.']];
            }

            if ($reservasi->user_id !== $userId) {
                return ['status' => 403, 'body' => ['message' => 'Anda tidak berhak mengonfirmasi reservasi ini.']];
            }

            if ($reservasi->status === 'dikonfirmasi') {
                return [
                    'status' => 409,
                    'body' => [
                        'message' => 'Reservasi sudah dikonfirmasi sebelumnya.',
                        'data' => $reservasi->load('tiket'),
                    ],
                ];
            }

            // Lazy Expiration: tolak dengan 410 Gone jika melewati batas 10 menit
            if ($reservasi->status === 'kedaluwarsa' || now()->greaterThan($reservasi->expires_at)) {
                if ($reservasi->status === 'aktif') {
                    $reservasi->update(['status' => 'kedaluwarsa']);
                }

                return [
                    'status' => 410,
                    'body' => ['message' => 'Reservasi telah kedaluwarsa (melebihi batas 10 menit). Kursi telah dikembalikan ke publik.'],
                ];
            }

            if ($reservasi->status !== 'aktif') {
                return ['status' => 422, 'body' => ['message' => 'Status reservasi tidak valid untuk dikonfirmasi.']];
            }

            $reservasi->update([
                'status' => 'dikonfirmasi',
                'dikonfirmasi_at' => now(),
            ]);

            for ($i = 0; $i < $reservasi->jumlah; $i++) {
                Tiket::create([
                    'reservasi_id' => $reservasi->id,
                    'user_id' => $reservasi->user_id,
                    'event_id' => $reservasi->event_id,
                    'kategori_tiket_id' => $reservasi->kategori_tiket_id,
                    'kode' => sprintf('TKT-E%d-%s', $reservasi->event_id, strtoupper(Str::random(10))),
                    'status' => 'valid',
                ]);
            }

            return [
                'status' => 200,
                'body' => [
                    'message' => 'Reservasi berhasil dikonfirmasi dan tiket telah diterbitkan.',
                    'data' => $reservasi->load(['tiket.kategoriTiket', 'event']),
                ],
            ];
        });

        return response()->json($result['body'], $result['status']);
    }
    
}