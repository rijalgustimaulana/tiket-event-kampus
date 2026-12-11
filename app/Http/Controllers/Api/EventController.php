<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Event;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function index(Request $request)
    {
        $query = Event::with(['kategoriEvent', 'kategoriTiket'])
            ->where('status', 'terbit');

        if ($request->filled('tanggal_mulai')) {
            $query->whereDate('waktu_mulai', '>=', $request->tanggal_mulai);
        }

        if ($request->filled('kategori')) {
            $kategori = $request->kategori;
            $query->whereHas('kategoriEvent', function ($q) use ($kategori) {
                $q->where('nama', 'like', "%{$kategori}%");
            });
        }

        $events = $query->orderBy('waktu_mulai')->get()->map(function ($event) {
            $event->kategoriTiket->each(function ($kt) {
                $kt->sisa_kuota = $kt->hitungSisaKuota();
            });
            return $event;
        });

        return response()->json(['data' => $events]);
    }

    public function show(int $id)
    {
        $event = Event::with(['kategoriEvent', 'kategoriTiket'])->find($id);

        if (! $event) {
            return response()->json(['message' => 'Event tidak ditemukan.'], 404);
        }

        $event->kategoriTiket->each(function ($kt) {
            $kt->sisa_kuota = $kt->hitungSisaKuota();
        });

        return response()->json(['data' => $event]);
    }
}