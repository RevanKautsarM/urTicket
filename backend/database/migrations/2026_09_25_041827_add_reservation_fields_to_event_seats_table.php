<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('event_seats', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->after('status');
            $table->timestamp('reserved_until')->nullable()->after('user_id');
        });
        
        // Also update the status enum to include 'reserved' if needed, or we just rely on reserved_until.
        // Actually, Doctrine DBAL is needed to change enum in some versions, so we just use the existing 'available' and 'booked'.
        // We will define:
        // - Available: status = 'available' AND (reserved_until IS NULL OR reserved_until <= NOW())
        // - Reserved/Processing: status = 'available' AND reserved_until > NOW()
        // - Sold/Booked: status = 'booked'
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('event_seats', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropColumn('user_id');
            $table->dropColumn('reserved_until');
        });
    }
};
