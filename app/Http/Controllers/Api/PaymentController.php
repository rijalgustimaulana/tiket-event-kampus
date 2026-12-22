<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reservasi;
use App\Models\Pembayaran;
use App\Models\Tiket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * POST /api/v1/reservasi/{id}/pembayaran
     * Membuat transaksi pembayaran.
     */
    public function store(Request $request, int $id)
    {
        $validated = $request->validate([
            'metode' => 'required|in:qris,transfer_bank,e_wallet',
        ]);

        $result = DB::transaction(function () use (
            $request,
            $id,
            $validated
        ) {
            $reservasi = Reservasi::with('kategoriTiket')
                ->where('user_id', $request->user()->id)
                ->lockForUpdate()
                ->find($id);

            if (!$reservasi) {
                return [
                    'status' => 404,
                    'body' => ['message' => 'Reservasi tidak ditemukan.'],
                ];
            }

            if ($reservasi->status !== 'aktif') {
                return [
                    'status' => 422,
                    'body' => ['message' => 'Reservasi tidak aktif.'],
                ];
            }

            if (now()->greaterThan($reservasi->expires_at)) {
                $reservasi->update(['status' => 'kedaluwarsa']);

                return [
                    'status' => 410,
                    'body' => ['message' => 'Reservasi telah kedaluwarsa.'],
                ];
            }

            $pembayaran = Pembayaran::where(
                'reservasi_id',
                $reservasi->id
            )->lockForUpdate()->first();

            if ($pembayaran) {
                if ($pembayaran->status !== 'menunggu') {
                    return [
                        'status' => 422,
                        'body' => ['message' => 'Transaksi sudah diproses.'],
                    ];
                }

                $pembayaran->update([
                    'metode' => $validated['metode'],
                ]);
            } else {
                $harga = $reservasi->kategoriTiket->harga;

                $pembayaran = Pembayaran::create([
                    'reservasi_id' => $reservasi->id,
                    'kode_pembayaran' => 'PAY-' . strtoupper(Str::random(12)),
                    'metode' => $validated['metode'],
                    'jumlah' => $harga * $reservasi->jumlah,
                    'status' => 'menunggu',
                ]);
            }

            return [
                'status' => 201,
                'body' => [
                    'message' => 'Transaksi pembayaran berhasil dibuat.',
                    'data' => $pembayaran->fresh(),
                ],
            ];
        });

        return response()->json(
            $result['body'],
            $result['status']
        );
    }

    /**
     * POST /api/v1/pembayaran/{id}/simulasi
     * Simulasi pembayaran berhasil.
     */
    public function simulate(Request $request, int $id)
    {
        $result = DB::transaction(function () use ($request, $id) {

            $pembayaran = Pembayaran::whereHas(
                'reservasi',
                function ($query) use ($request) {
                    $query->where('user_id', $request->user()->id);
                }
            )->lockForUpdate()->find($id);

            if (!$pembayaran) {
                return [
                    'status' => 404,
                    'body' => ['message' => 'Pembayaran tidak ditemukan.'],
                ];
            }

            $reservasi = Reservasi::where(
                'id',
                $pembayaran->reservasi_id
            )->lockForUpdate()->first();

            // Mencegah tiket diterbitkan berulang kali.
            if ($pembayaran->status === 'berhasil') {
                return [
                    'status' => 200,
                    'body' => [
                        'message' => 'Pembayaran sudah berhasil.',
                        'data' => [
                            'pembayaran' => $pembayaran,
                            'tiket' => $reservasi->tiket,
                        ],
                    ],
                ];
            }

            if ($pembayaran->status !== 'menunggu') {
                return [
                    'status' => 422,
                    'body' => ['message' => 'Pembayaran tidak dapat diproses.'],
                ];
            }

            if (
                $reservasi->status !== 'aktif' ||
                now()->greaterThan($reservasi->expires_at)
            ) {
                if ($reservasi->status === 'aktif') {
                    $reservasi->update([
                        'status' => 'kedaluwarsa',
                    ]);
                }

                return [
                    'status' => 410,
                    'body' => ['message' => 'Masa reservasi telah habis.'],
                ];
            }

            // Konfirmasi pembayaran.
            $pembayaran->update([
                'status' => 'berhasil',
                'dibayar_at' => now(),
            ]);

            // Konfirmasi reservasi.
            $reservasi->update([
                'status' => 'dikonfirmasi',
                'dikonfirmasi_at' => now(),
            ]);

            // Terbitkan tiket sesuai jumlah reservasi.
            $jumlahTiketAda = Tiket::where(
                'reservasi_id',
                $reservasi->id
            )->count();

            for (
                $i = $jumlahTiketAda;
                $i < $reservasi->jumlah;
                $i++
            ) {
                Tiket::create([
                    'reservasi_id' => $reservasi->id,
                    'user_id' => $reservasi->user_id,
                    'event_id' => $reservasi->event_id,
                    'kategori_tiket_id' => $reservasi->kategori_tiket_id,
                    'kode' => sprintf(
                        'TKT-E%d-%s',
                        $reservasi->event_id,
                        strtoupper(Str::random(10))
                    ),
                    'status' => 'valid',
                ]);
            }

            return [
                'status' => 200,
                'body' => [
                    'message' => 'Pembayaran berhasil! E-Tiket telah diterbitkan.',
                    'data' => [
                        'pembayaran' => $pembayaran->fresh(),
                        'tiket' => $reservasi->tiket()->get(),
                    ],
                ],
            ];
        });

        return response()->json(
            $result['body'],
            $result['status']
        );
    }

    /**
     * GET /api/v1/pembayaran/{id}
     */
    public function show(Request $request, int $id)
    {
        $pembayaran = Pembayaran::whereHas(
            'reservasi',
            function ($query) use ($request) {
                $query->where('user_id', $request->user()->id);
            }
        )->with('reservasi.event', 'reservasi.kategoriTiket')
         ->find($id);

        if (!$pembayaran) {
            return response()->json([
                'message' => 'Pembayaran tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => $pembayaran,
        ]);
    }
}