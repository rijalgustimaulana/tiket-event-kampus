<?php

use App\Models\Event;
use App\Models\TicketCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->peserta = User::factory()->create(['role' => 'peserta']);

    // Event 1: Konser
    $this->eventKonser = Event::create([
        'title' => 'Konser Musik Kampus 2026',
        'description' => 'Festival musik tahunan mahasiswa',
        'category' => 'Konser',
        'location' => 'Lapangan Depan UMJ',
        'start_time' => now()->addDays(7),
        'end_time' => now()->addDays(7)->addHours(4),
    ]);

    $this->vipKonser = TicketCategory::create([
        'event_id' => $this->eventKonser->id,
        'name' => 'VIP',
        'price' => 150000,
        'quota' => 2,
        'available_quota' => 2,
    ]);

    $this->regulerKonser = TicketCategory::create([
        'event_id' => $this->eventKonser->id,
        'name' => 'Reguler',
        'price' => 50000,
        'quota' => 10,
        'available_quota' => 10,
    ]);

    // Event 2: Seminar
    $this->eventSeminar = Event::create([
        'title' => 'Seminar Nasional Teknologi & AI 2026',
        'description' => 'Seminar akademik dan workshop karier',
        'category' => 'Seminar',
        'location' => 'Gedung Zainuri',
        'start_time' => now()->addDays(14),
        'end_time' => now()->addDays(14)->addHours(3),
    ]);

    $this->tiketSeminar = TicketCategory::create([
        'event_id' => $this->eventSeminar->id,
        'name' => 'Mahasiswa',
        'price' => 25000,
        'quota' => 20,
        'available_quota' => 20,
    ]);
});

test('peserta dapat membuat reservasi pada event konser dan available_quota berkurang', function () {
    Sanctum::actingAs($this->peserta);

    $response = $this->postJson("/api/v1/event/{$this->eventKonser->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->vipKonser->id, 'quantity' => 2],
        ],
    ]);

    $response->assertStatus(201);
    expect($this->vipKonser->fresh()->available_quota)->toBe(0);
});

test('batas maksimal 2 tiket berlaku per event (kuota konser penuh tapi masih bisa pesan seminar)', function () {
    Sanctum::actingAs($this->peserta);

    // 1. Pesan 2 tiket di event Konser -> berhasil (201)
    $this->postJson("/api/v1/event/{$this->eventKonser->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->regulerKonser->id, 'quantity' => 2],
        ],
    ])->assertStatus(201);

    // 2. Coba pesan 1 tiket lagi di event Konser yang sama -> ditolak (422)
    $this->postJson("/api/v1/event/{$this->eventKonser->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->regulerKonser->id, 'quantity' => 1],
        ],
    ])->assertStatus(422);

    // 3. Pesan 2 tiket di event Seminar (event berbeda) -> tetap berhasil (201)
    $this->postJson("/api/v1/event/{$this->eventSeminar->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->tiketSeminar->id, 'quantity' => 2],
        ],
    ])->assertStatus(201);

    expect($this->tiketSeminar->fresh()->available_quota)->toBe(18);
});

test('peserta ditolak jika jumlah pesanan melebihi sisa available_quota kategori', function () {
    $pesertaLain = User::factory()->create(['role' => 'peserta']);

    // Peserta pertama menghabiskan 2 kuota VIP Konser
    Sanctum::actingAs($pesertaLain);
    $this->postJson("/api/v1/event/{$this->eventKonser->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->vipKonser->id, 'quantity' => 2],
        ],
    ])->assertStatus(201);

    // Peserta kedua mencoba memesan 1 tiket VIP Konser yang sudah habis
    Sanctum::actingAs($this->peserta);
    $this->postJson("/api/v1/event/{$this->eventKonser->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->vipKonser->id, 'quantity' => 1],
        ],
    ])->assertStatus(422);
});

test('konfirmasi reservasi seminar sebelum 10 menit berhasil menerbitkan tiket', function () {
    Sanctum::actingAs($this->peserta);

    $res = $this->postJson("/api/v1/event/{$this->eventSeminar->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->tiketSeminar->id, 'quantity' => 1],
        ],
    ])->assertStatus(201);

    $reservationId = $res->json('data.id') ?? $res->json('id');

    $this->postJson("/api/v1/reservasi/{$reservationId}/konfirmasi")
        ->assertStatus(200);
});

test('konfirmasi reservasi yang lewat 10 menit ditolak 410 Gone dan available_quota kembali', function () {
    Sanctum::actingAs($this->peserta);

    $res = $this->postJson("/api/v1/event/{$this->eventKonser->id}/reservasi", [
        'items' => [
            ['ticket_category_id' => $this->vipKonser->id, 'quantity' => 2],
        ],
    ])->assertStatus(201);

    expect($this->vipKonser->fresh()->available_quota)->toBe(0);

    $reservationId = $res->json('data.id') ?? $res->json('id');

    // Majukan waktu sistem sebanyak 11 menit
    $this->travel(11)->minutes();

    $this->postJson("/api/v1/reservasi/{$reservationId}/konfirmasi")
        ->assertStatus(410);

    expect($this->vipKonser->fresh()->available_quota)->toBe(2);
});