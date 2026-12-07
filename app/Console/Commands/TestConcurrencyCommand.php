<?php

namespace App\Console\Commands;

use App\Models\Event;
use App\Models\KategoriEvent;
use App\Models\KategoriTiket;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\Http;

class TestConcurrencyCommand extends Command
{
    protected $signature = 'qa:concurrency {--url=http://127.0.0.1:8000} {--requests=50} {--quota=10}';

    protected $description = 'Simulasi N request bersamaan terhadap kategori tiket berkuota terbatas (Uji Race Condition)';

    public function handle(): int
    {
        $baseUrl = rtrim($this->option('url'), '/');
        $totalRequests = (int) $this->option('requests');
        $quota = (int) $this->option('quota');

        $this->info("Menyiapkan {$totalRequests} akun peserta dan 1 kategori tiket berkuota {$quota}...");

        $kategoriEvent = KategoriEvent::firstOrCreate(['nama' => 'Stress Test']);
        $event = Event::create([
            'kategori_event_id' => $kategoriEvent->id,
            'judul' => 'Uji Concurrency ' . now()->format('His'),
            'deskripsi' => 'Simulasi balapan kuota paralel',
            'lokasi' => 'Server Lokal',
            'waktu_mulai' => now()->addDays(5),
            'waktu_selesai' => now()->addDays(5)->addHours(2),
            'status' => 'terbit',
        ]);

        $kategoriTiket = KategoriTiket::create([
            'event_id' => $event->id,
            'nama' => 'Flash Sale',
            'harga' => 10000,
            'kuota' => $quota,
        ]);

        $tokens = [];
        for ($i = 1; $i <= $totalRequests; $i++) {
            $user = User::create([
                'nama' => "Stress User {$i}",
                'email' => "stress_{$event->id}_{$i}@kampus.ac.id",
                'password' => 'password123',
                'role' => 'peserta',
            ]);
            $tokens[] = $user->createToken('stress-test')->plainTextToken;
        }

        $this->info("Menembakkan {$totalRequests} request bersamaan ke {$baseUrl}/api/v1/event/{$event->id}/reservasi ...");
        $startTime = microtime(true);

        $responses = Http::pool(function (Pool $pool) use ($tokens, $baseUrl, $event, $kategoriTiket) {
            foreach ($tokens as $index => $token) {
                $pool->as("req_{$index}")
                    ->withToken($token)
                    ->acceptJson()
                    ->post("{$baseUrl}/api/v1/event/{$event->id}/reservasi", [
                        'kategori_tiket_id' => $kategoriTiket->id,
                        'jumlah' => 1,
                    ]);
            }
        });

        $elapsed = round(microtime(true) - $startTime, 2);

        $sukses = 0;
        $ditolak = 0;
        $lainnya = 0;
        $lastError = null;

        foreach ($responses as $res) {
            if (! ($res instanceof \Illuminate\Http\Client\Response)) {
                $lainnya++;
                $lastError = $res instanceof \Throwable ? $res->getMessage() : 'Unknown connection error';
                continue;
            } 
            
            if ($res->status() === 201) {
                $sukses++;
            }
            elseif ($res->status() === 422) {
                $ditolak++;
            } else {
                $lainnya++;
            }
        }

        if ($lastError) {
            $this->warn("Detail error koneksi: {$lastError}");
        }

        $sisaKuota = $kategoriTiket->fresh()->hitungSisaKuota();

        $this->newLine();
        $this->table(
            ['Metrik Pengujian', 'Hasil'],
            [
                ['Total Request Paralel', $totalRequests],
                ['Kuota Awal Kategori', $quota],
                ['Reservasi Berhasil (HTTP 201)', $sukses],
                ['Reservasi Ditolak Kuota Habis (HTTP 422)', $ditolak],
                ['Status Lainnya / Error', $lainnya],
                ['Sisa Kuota Akhir di Database', $sisaKuota],
                ['Total Waktu Eksekusi', "{$elapsed} detik"],
            ]
        );

        if ($sukses === $quota && $sisaKuota === 0 && $lainnya === 0) {
            $this->info('PASS: Zero overbooking! Tepat sesuai kapasitas kuota.');
            return self::SUCCESS;
        }

        $this->error('PERINGATAN: Terdeteksi ketidaksesuaian jumlah transaksi atau server belum siap.');
        return self::FAILURE;
    }
}