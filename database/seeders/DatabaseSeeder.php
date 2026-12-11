<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\KategoriEvent;
use App\Models\KategoriTiket;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::create([
            'nama' => 'Admin Kampus',
            'email' => 'admin@kampus.ac.id',
            'password' => 'password123',
            'role' => 'admin',
        ]);

        $panitia = User::create([
            'nama' => 'Panitia Pintu Masuk',
            'email' => 'panitia@kampus.ac.id',
            'password' => 'password123',
            'role' => 'panitia',
        ]);

        User::create([
            'nama' => 'Hunter Mahasiswa',
            'email' => 'hunter@kampus.ac.id',
            'password' => 'password123',
            'role' => 'peserta',
        ]);

        User::create([
            'nama' => 'Peserta Dua',
            'email' => 'peserta2@kampus.ac.id',
            'password' => 'password123',
            'role' => 'peserta',
        ]);

        $katKonser = KategoriEvent::create(['nama' => 'Konser']);
        $katSeminar = KategoriEvent::create(['nama' => 'Seminar']);
        KategoriEvent::create(['nama' => 'Workshop']);

        $konser = Event::create([
            'kategori_event_id' => $katKonser->id,
            'judul' => 'Campus Music Fest 2026',
            'deskripsi' => 'Konser musik tahunan BEM kampus.',
            'lokasi' => 'Auditorium Utama',
            'waktu_mulai' => now()->addDays(7)->setTime(18, 30),
            'waktu_selesai' => now()->addDays(7)->setTime(22, 0),
            'status' => 'terbit',
        ]);

        // Tugaskan panitia ke event konser (relasi M:N event_panitia)
        $konser->panitia()->attach($panitia->id);

        KategoriTiket::create([
            'event_id' => $konser->id,
            'nama' => 'VIP',
            'harga' => 75000,
            'kuota' => 2, // Sengaja 2 untuk simulasi rebutan kuota
        ]);

        KategoriTiket::create([
            'event_id' => $konser->id,
            'nama' => 'Reguler',
            'harga' => 35000,
            'kuota' => 50,
        ]);

        $seminar = Event::create([
            'kategori_event_id' => $katSeminar->id,
            'judul' => 'Seminar AI & Cloud Computing',
            'deskripsi' => 'Kuliah umum bersama praktisi industri.',
            'lokasi' => 'Aula Fakultas Teknik',
            'waktu_mulai' => now()->addDays(14)->setTime(9, 0),
            'waktu_selesai' => now()->addDays(14)->setTime(12, 0),
            'status' => 'terbit',
        ]);

        KategoriTiket::create([
            'event_id' => $seminar->id,
            'nama' => 'Gratis Mahasiswa',
            'harga' => 0,
            'kuota' => 100,
        ]);
    }
}