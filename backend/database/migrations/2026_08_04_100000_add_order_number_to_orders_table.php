<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Tambah order_number setelah event_id
            $table->string('order_number')->unique()->nullable()->after('event_id');
            
            // Tambah quantity (alias dari total_tickets agar konsisten dengan controller)
            $table->integer('quantity')->default(1)->after('order_number');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['order_number', 'quantity']);
        });
    }
};
