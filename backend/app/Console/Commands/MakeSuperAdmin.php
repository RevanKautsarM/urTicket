<?php

namespace App\Console\Commands;

use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Console\Command;

class MakeSuperAdmin extends Command
{
    protected $signature = 'urticket:make-super-admin {email : Email akun yang akan dijadikan Super Admin}';
    protected $description = 'Menetapkan satu akun Super Admin secara aman dan men-seed permissions platform';

    public function handle(): int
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

        $existingSuperAdmin = User::where('role', 'super_admin')->first();
        if ($existingSuperAdmin) {
            $this->error("Sudah ada Super Admin aktif: {$existingSuperAdmin->email}. Kebijakan hanya mengizinkan 1 Super Admin.");
            return self::FAILURE;
        }

        $user = User::where('email', $this->argument('email'))->first();
        if (!$user) {
            $this->error('User dengan email tersebut tidak ditemukan.');
            return self::FAILURE;
        }

        $user->update(['role' => 'super_admin', 'is_active' => true]);
        AuditLog::record($user->id, 'super_admin_assigned', User::class, $user->id);

        $this->info("Berhasil menetapkan {$user->email} sebagai Super Admin.");
        return self::SUCCESS;
    }
}
