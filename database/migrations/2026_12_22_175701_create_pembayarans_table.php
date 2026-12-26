<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembayaran', function (Blueprint $table) {
            $table->id();

            $table->foreignId('reservasi_id')
                ->unique()
                ->constrained('reservasi')
                ->cascadeOnDelete();

            $table->string('kode_pembayaran')->unique();

            $table->enum('metode', [
                'qris',
                'transfer_bank',
                'e_wallet'
            ]);

            $table->unsignedInteger('jumlah');

            $table->enum('status', [
                'menunggu',
                'berhasil',
                'gagal'
            ])->default('menunggu');

            $table->timestamp('dibayar_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembayaran');
    }
};