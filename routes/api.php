<?php

use App\Http\Controllers\Api\CheckInController;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Cek koneksi API
    Route::get('/test', function () {
        return response()->json(['message' => 'API Tiket Event Kampus works']);
    });

    // Autentikasi (Publik)
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    // Event (Publik - Job 2)
    Route::get('/event', [EventController::class, 'index']);
    Route::get('/event/{id}', [EventController::class, 'show']);

    // Route Terproteksi Token Sanctum
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);

        // Reservasi & Konfirmasi (Job 1 - Hunter)
        Route::post('/event/{id}/reservasi', [ReservationController::class, 'store']);
        Route::post('/reservasi/{id}/konfirmasi', [ReservationController::class, 'confirm']);

        // Tiket & Check-in (Job 3)
        Route::get('/tiket/{kode}', [TicketController::class, 'show']);
        Route::post('/event/{id}/check-in', [CheckInController::class, 'store']);
    });
});