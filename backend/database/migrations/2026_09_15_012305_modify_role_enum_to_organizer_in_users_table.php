<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Ubah enum dari coordinator ke organizer
        DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'user', 'organizer', 'coordinator') DEFAULT 'user'");
        
        // Update user yang sudah ada
        DB::statement("UPDATE users SET role = 'organizer' WHERE role = 'coordinator'");
        
        // Hapus coordinator dari enum (jika pakai MariaDB/MySQL >= 10.4)
        DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'user', 'organizer') DEFAULT 'user'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'user', 'organizer', 'coordinator') DEFAULT 'user'");
        DB::statement("UPDATE users SET role = 'coordinator' WHERE role = 'organizer'");
        DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'user', 'coordinator') DEFAULT 'user'");
    }
};
