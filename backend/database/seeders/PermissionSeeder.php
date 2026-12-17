<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['name' => 'manage_users', 'description' => 'Mengelola pengguna platform'],
            ['name' => 'verify_organizers', 'description' => 'Verifikasi permohonan Organizer'],
            ['name' => 'manage_events', 'description' => 'Mengelola event platform'],
            ['name' => 'manage_categories', 'description' => 'Mengelola kategori event'],
            ['name' => 'view_transactions', 'description' => 'Melihat transaksi platform'],
            ['name' => 'manage_transactions', 'description' => 'Mengelola transaksi sesuai kebijakan'],
            ['name' => 'view_analytics', 'description' => 'Melihat laporan dan analitik'],
            ['name' => 'manage_support', 'description' => 'Mengelola bantuan pelanggan'],
        ];

        foreach ($permissions as $perm) {
            Permission::updateOrCreate(['name' => $perm['name']], ['description' => $perm['description']]);
        }
    }
}
