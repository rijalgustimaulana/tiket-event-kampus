<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KategoriTiket;

class KategoriTiketController extends Controller
{
    /**
     * GET /api/v1/event/{id}/kategori-tiket
     */
    public function index(int $id)
    {
        $kategoriTiket = KategoriTiket::where('event_id', $id)
            ->get()
            ->map(function ($kategori) {
                return [
                    'id' => $kategori->id,
                    'event_id' => $kategori->event_id,
                    'nama' => $kategori->nama,
                    'harga' => $kategori->harga,
                    'kuota' => $kategori->kuota,
                    'sisa_kuota' => $kategori->hitungSisaKuota(),
                ];
            });

        return response()->json([
            'message' => 'Daftar kategori tiket berhasil diambil.',
            'data' => $kategoriTiket,
        ]);
    }
}