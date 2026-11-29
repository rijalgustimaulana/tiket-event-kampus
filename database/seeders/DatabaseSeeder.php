<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\TicketCategory;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Akun Panitia
        User::create([
            'name' => 'Panitia Kampus',
            'email' => 'panitia@kampus.ac.id',
            'password' => Hash::make('password123'),
            'role' => 'panitia',
        ]);

        // Akun Peserta 1 & 2 (untuk simulasi race condition)
        User::create([
            'name' => 'Hunter Mahasiswa',
            'email' => 'hunter@kampus.ac.id',
            'password' => Hash::make('password123'),
            'role' => 'peserta',
        ]);

        User::create([
            'name' => 'Peserta Dua',
            'email' => 'peserta2@kampus.ac.id',
            'password' => Hash::make('password123'),
            'role' => 'peserta',
        ]);

        // Event 1: Konser Kampus (kuota kecil untuk tes rebutan tiket)
        $konser = Event::create([
            'title' => 'Campus Music Fest 2026',
            'description' => 'Konser musik tahunan BEM kampus.',
            'category' => 'konser',
            'location' => 'Auditorium Utama',
            'start_time' => now()->addDays(7)->setTime(18, 30),
            'end_time' => now()->addDays(7)->setTime(22, 0),
            'status' => 'published',
        ]);

        TicketCategory::create([
            'event_id' => $konser->id,
            'name' => 'VIP',
            'price' => 75000,
            'quota' => 2,
            'available_quota' => 2, // Sengaja diset 2 untuk uji race condition!
        ]);

        TicketCategory::create([
            'event_id' => $konser->id,
            'name' => 'Reguler',
            'price' => 35000,
            'quota' => 50,
            'available_quota' => 50,
        ]);

        // Event 2: Seminar Teknologi
        $seminar = Event::create([
            'title' => 'Seminar AI & Cloud Computing',
            'description' => 'Kuliah umum bersama praktisi industri.',
            'category' => 'seminar',
            'location' => 'Aula Fakultas Teknik',
            'start_time' => now()->addDays(14)->setTime(9, 0),
            'end_time' => now()->addDays(14)->setTime(12, 0),
            'status' => 'published',
        ]);

        TicketCategory::create([
            'event_id' => $seminar->id,
            'name' => 'Gratis Mahasiswa',
            'price' => 0,
            'quota' => 100,
            'available_quota' => 100,
        ]);
    }
}