<?php

use App\Http\Controllers\Api\CheckInController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\EventPanitiaController;
use App\Http\Controllers\Api\KategoriEventController;
use App\Http\Controllers\Api\KategoriTiketController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\PaymentController;

Route::prefix('v1')->group(function () {
    // Cek koneksi API
    Route::get('/test', function () {
        return response()->json(['message' => 'API Tiket Event Kampus works']);
    });

    // =========================================================================
    // 1. ENDPOINT PUBLIK (Tanpa Token)
    // =========================================================================

    // Autentikasi
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    // Katalog Event, Kategori Event, & Kategori Tiket (Job 2)
    Route::get('/kategori-event', [KategoriEventController::class, 'index']);
    Route::get('/event', [EventController::class, 'index']);
    Route::get('/event/{id}', [EventController::class, 'show']);
    Route::get('/event/{id}/kategori-tiket', [KategoriTiketController::class, 'index']);

    // =========================================================================
    // 2. ENDPOINT TERPROTEKSI (Wajib Header Authorization: Bearer <token>)
    // =========================================================================
    Route::middleware('auth:sanctum')->group(function () {
        // Profil & Logout
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);

        // ---------------------------------------------------------------------
        // Job 1 — Hunter: Reservasi & Konfirmasi
        // ---------------------------------------------------------------------
        Route::get('/reservasi', [ReservationController::class, 'index']);
        Route::get('/reservasi/{id}', [ReservationController::class, 'show']);
        Route::post('/event/{id}/reservasi', [ReservationController::class, 'store']);
        

        // ---------------------------------------------------------------------
        // Job 3 — Anggota 3: Tiket Peserta & Check-In Panitia
        // ---------------------------------------------------------------------
        Route::get('/tiket', [TicketController::class, 'index']);
        Route::get('/tiket/{kode}', [TicketController::class, 'show']);
        Route::post('/event/{id}/check-in', [CheckInController::class, 'store']);

        // ---------------------------------------------------------------------
        // Job 2 — Anggota 2: Master Data & Penugasan Panitia (Khusus Role Admin)
        // ---------------------------------------------------------------------
        // Manajemen Kategori Event
        Route::post('/kategori-event', [KategoriEventController::class, 'store']);
        Route::put('/kategori-event/{id}', [KategoriEventController::class, 'update']);
        Route::delete('/kategori-event/{id}', [KategoriEventController::class, 'destroy']);

        // Manajemen Event
        Route::post('/event', [EventController::class, 'store']);
        Route::put('/event/{id}', [EventController::class, 'update']);
        Route::delete('/event/{id}', [EventController::class, 'destroy']);

        // Manajemen Kategori Tiket per Event
        Route::post('/event/{id}/kategori-tiket', [KategoriTiketController::class, 'store']);
        Route::put('/event/{id}/kategori-tiket/{kategoriTiketId}', [KategoriTiketController::class, 'update']);
        Route::delete('/event/{id}/kategori-tiket/{kategoriTiketId}', [KategoriTiketController::class, 'destroy']);

        // Penugasan Panitia ke Event (Relasi M:N event_panitia)
        Route::get('/event/{id}/panitia', [EventPanitiaController::class, 'index']);
        Route::post('/event/{id}/panitia', [EventPanitiaController::class, 'store']);
        Route::delete('/event/{id}/panitia/{userId}', [EventPanitiaController::class, 'destroy']);

        // Manajemen Akun & Role Pengguna
        Route::get('/users', [UserController::class, 'index']);
        Route::patch('/users/{id}/role', [UserController::class, 'updateRole']);

        // Pembayaran
        Route::post(
            '/reservasi/{id}/pembayaran',
            [PaymentController::class, 'store']
        );

        Route::get(
            '/pembayaran/{id}',
            [PaymentController::class, 'show']
        );

        Route::post(
            '/pembayaran/{id}/simulasi',
            [PaymentController::class, 'simulate']
        );

    });
});