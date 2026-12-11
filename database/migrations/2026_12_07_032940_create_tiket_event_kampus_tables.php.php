<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kategori_event', function (Blueprint $table) {
            $table->id();
            $table->string('nama')->unique();
            $table->timestamps();
        });

        Schema::create('event', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kategori_event_id')->constrained('kategori_event')->cascadeOnDelete();
            $table->string('judul');
            $table->text('deskripsi')->nullable();
            $table->string('lokasi');
            $table->dateTime('waktu_mulai')->index();
            $table->dateTime('waktu_selesai');
            $table->enum('status', ['draft', 'terbit', 'selesai', 'batal'])->default('terbit')->index();
            $table->timestamps();
        });

        Schema::create('kategori_tiket', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained('event')->cascadeOnDelete();
            $table->string('nama');
            $table->unsignedInteger('harga')->default(0);
            $table->unsignedInteger('kuota');
            $table->timestamps();

            $table->unique(['event_id', 'nama']);
        });

        Schema::create('reservasi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('event_id')->constrained('event')->cascadeOnDelete();
            $table->foreignId('kategori_tiket_id')->constrained('kategori_tiket')->cascadeOnDelete();
            $table->unsignedTinyInteger('jumlah'); // 1 atau 2
            $table->enum('status', ['aktif', 'dikonfirmasi', 'kedaluwarsa', 'dibatalkan'])->default('aktif')->index();
            $table->timestamp('expires_at')->index();
            $table->timestamp('dikonfirmasi_at')->nullable();
            $table->timestamps();
        });

        Schema::create('tiket', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reservasi_id')->constrained('reservasi')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('event_id')->constrained('event')->cascadeOnDelete();
            $table->foreignId('kategori_tiket_id')->constrained('kategori_tiket')->cascadeOnDelete();
            $table->string('kode')->unique();
            $table->enum('status', ['valid', 'terpakai', 'batal'])->default('valid')->index();
            $table->timestamps();
        });

        Schema::create('check_in', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tiket_id')->unique()->constrained('tiket')->cascadeOnDelete();
            $table->foreignId('petugas_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('waktu_check_in');
            $table->timestamps();
        });

        Schema::create('event_panitia', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained('event')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['event_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_panitia');
        Schema::dropIfExists('check_in');
        Schema::dropIfExists('tiket');
        Schema::dropIfExists('reservasi');
        Schema::dropIfExists('kategori_tiket');
        Schema::dropIfExists('event');
        Schema::dropIfExists('kategori_event');
    }
};