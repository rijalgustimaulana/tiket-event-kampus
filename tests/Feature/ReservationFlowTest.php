<?php

use App\Models\Event;
use App\Models\KategoriEvent;
use App\Models\KategoriTiket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->peserta = User::create([
        'nama' => 'Hunter Mahasiswa',
        'email' => 'hunter.test@kampus.ac.id',
        'password' => 'password123',
        'role' => 'peserta',
    ]);

    $katKonser = KategoriEvent::create(['nama' => 'Konser']);
    $katSeminar = KategoriEvent::create(['nama' => 'Seminar']);

    $this->konser = Event::create([
        'kategori_event_id' => $katKonser->id,
        'judul' => 'Campus Music Fest 2026',
        'deskripsi' => 'Festival musik tahunan mahasiswa',
        'lokasi' => 'Auditorium Utama',
        'waktu_mulai' => now()->addDays(7),
        'waktu_selesai' => now()->addDays(7)->addHours(4),
        'status' => 'terbit',
    ]);

    $this->vipKonser = KategoriTiket::create([
        'event_id' => $this->konser->id,
        'nama' => 'VIP',
        'harga' => 150000,
        'kuota' => 2,
    ]);

    $this->regulerKonser = KategoriTiket::create([
        'event_id' => $this->konser->id,
        'nama' => 'Reguler',
        'harga' => 50000,
        'kuota' => 10,
    ]);

    $this->seminar = Event::create([
        'kategori_event_id' => $katSeminar->id,
        'judul' => 'Seminar AI & Cloud',
        'deskripsi' => 'Kuliah umum teknologi',
        'lokasi' => 'Aula Teknik',
        'waktu_mulai' => now()->addDays(14),
        'waktu_selesai' => now()->addDays(14)->addHours(3),
        'status' => 'terbit',
    ]);

    $this->tiketSeminar = KategoriTiket::create([
        'event_id' => $this->seminar->id,
        'nama' => 'Gratis',
        'harga' => 0,
        'kuota' => 20,
    ]);
});

test('peserta dapat membuat reservasi pada event konser dan sisa kuota dinamis berkurang', function () {
    Sanctum::actingAs($this->peserta);

    $response = $this->postJson("/api/v1/event/{$this->konser->id}/reservasi", [
        'kategori_tiket_id' => $this->vipKonser->id,
        'jumlah' => 2,
    ]);

    $response->assertStatus(201);
    expect($this->vipKonser->fresh()->hitungSisaKuota())->toBe(0);
});

test('batas maksimal 2 tiket berlaku per event (kuota konser penuh tapi masih bisa pesan seminar)', function () {
    Sanctum::actingAs($this->peserta);

    // Pesan 2 tiket reguler konser -> berhasil
    $this->postJson("/api/v1/event/{$this->konser->id}/reservasi", [
        'kategori_tiket_id' => $this->regulerKonser->id,
        'jumlah' => 2,
    ])->assertStatus(201);

    // Coba pesan 1 tiket lagi di konser yang sama -> ditolak 422
    $this->postJson("/api/v1/event/{$this->konser->id}/reservasi", [
        'kategori_tiket_id' => $this->regulerKonser->id,
        'jumlah' => 1,
    ])->assertStatus(422);

    // Pesan 2 tiket di event berbeda (seminar) -> tetap berhasil 201
    $this->postJson("/api/v1/event/{$this->seminar->id}/reservasi", [
        'kategori_tiket_id' => $this->tiketSeminar->id,
        'jumlah' => 2,
    ])->assertStatus(201);
});

test('peserta ditolak jika jumlah pesanan melebihi sisa kuota kategori', function () {
    $pesertaLain = User::create([
        'nama' => 'Peserta Lain',
        'email' => 'lain@kampus.ac.id',
        'password' => 'password123',
        'role' => 'peserta',
    ]);

    Sanctum::actingAs($pesertaLain);
    $this->postJson("/api/v1/event/{$this->konser->id}/reservasi", [
        'kategori_tiket_id' => $this->vipKonser->id,
        'jumlah' => 2,
    ])->assertStatus(201);

    Sanctum::actingAs($this->peserta);
    $this->postJson("/api/v1/event/{$this->konser->id}/reservasi", [
        'kategori_tiket_id' => $this->vipKonser->id,
        'jumlah' => 1,
    ])->assertStatus(422);
});

test('konfirmasi reservasi seminar sebelum 10 menit berhasil menerbitkan tiket dengan kode unik', function () {
    Sanctum::actingAs($this->peserta);

    $res = $this->postJson("/api/v1/event/{$this->seminar->id}/reservasi", [
        'kategori_tiket_id' => $this->tiketSeminar->id,
        'jumlah' => 2,
    ])->assertStatus(201);

    $reservasiId = $res->json('data.id');

    $confirm = $this->postJson("/api/v1/reservasi/{$reservasiId}/konfirmasi")
        ->assertStatus(200);

    expect($confirm->json('data.tiket'))->toHaveCount(2);
    expect($this->tiketSeminar->fresh()->hitungSisaKuota())->toBe(18);
});

test('konfirmasi reservasi yang lewat 10 menit ditolak 410 Gone dan sisa kuota kembali', function () {
    Sanctum::actingAs($this->peserta);

    $res = $this->postJson("/api/v1/event/{$this->konser->id}/reservasi", [
        'kategori_tiket_id' => $this->vipKonser->id,
        'jumlah' => 2,
    ])->assertStatus(201);

    expect($this->vipKonser->fresh()->hitungSisaKuota())->toBe(0);

    $reservasiId = $res->json('data.id');

    // Majukan waktu 11 menit
    $this->travel(11)->minutes();

    $this->postJson("/api/v1/reservasi/{$reservasiId}/konfirmasi")
        ->assertStatus(410);

    expect($this->vipKonser->fresh()->hitungSisaKuota())->toBe(2);
});