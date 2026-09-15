<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('event_seats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->foreignId('ticket_tier_id')->nullable()->constrained('ticket_tiers')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('row_code'); // A, B, C...
            $table->integer('seat_number'); // 1, 2, 3...
            $table->string('seat_code'); // A1, A2...
            $table->enum('status', ['available', 'booked'])->default('available');
            $table->timestamps();

            $table->unique(['event_id', 'seat_code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_seats');
    }
};
