<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\OrganizerApplication;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class SuperAdminController extends Controller
{
    public function organizerApplications(Request $request)
    {
        $query = OrganizerApplication::with('user:id,name,email,role', 'reviewer:id,name')->latest();
        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }
        return response()->json(['applications' => $query->get()]);
    }

    public function approveOrganizer(Request $request, OrganizerApplication $application)
    {
        if ($application->status !== 'pending') {
            return response()->json(['message' => 'Permohonan ini sudah diproses sebelumnya.'], 422);
        }

        $application->update([
            'status'       => 'approved',
            'reviewed_by'  => auth()->id(),
            'review_notes' => $request->input('review_notes'),
            'reviewed_at'  => now(),
        ]);

        $application->user->update(['role' => 'organizer']);

        AuditLog::record(auth()->id(), 'organizer_approved', OrganizerApplication::class, $application->id, [
            'user_id' => $application->user_id,
        ]);

        return response()->json([
            'message'     => 'Permohonan Organizer disetujui.',
            'application' => $application->fresh(['user:id,name,email,role']),
        ]);
    }

    public function rejectOrganizer(Request $request, OrganizerApplication $application)
    {
        if ($application->status !== 'pending') {
            return response()->json(['message' => 'Permohonan ini sudah diproses sebelumnya.'], 422);
        }

        $application->update([
            'status'       => 'rejected',
            'reviewed_by'  => auth()->id(),
            'review_notes' => $request->input('review_notes'),
            'reviewed_at'  => now(),
        ]);

        AuditLog::record(auth()->id(), 'organizer_rejected', OrganizerApplication::class, $application->id, [
            'user_id' => $application->user_id,
        ]);

        return response()->json([
            'message'     => 'Permohonan Organizer ditolak.',
            'application' => $application->fresh(['user:id,name,email,role']),
        ]);
    }

    public function auditLogs()
    {
        if (!auth()->user()->isSuperAdmin()) {
            return response()->json(['message' => 'Hanya Super Admin yang dapat melihat Audit Log.'], 403);
        }

        $logs = AuditLog::with('actor:id,name,email,role')->latest('created_at')->limit(100)->get();
        return response()->json(['logs' => $logs]);
    }

    public function createAdmin(Request $request)
    {
        $validated = $request->validate([
            'name'          => 'required|string|max:255',
            'email'         => 'required|email|unique:users,email',
            'password'      => 'required|string|min:8',
            'permissions'   => 'nullable|array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        $admin = User::create([
            'name'      => $validated['name'],
            'email'     => $validated['email'],
            'password'  => Hash::make($validated['password']),
            'role'      => 'admin',
            'is_active' => true,
        ]);

        if (!empty($validated['permissions'])) {
            $permIds = Permission::whereIn('name', $validated['permissions'])->pluck('id');
            $admin->permissions()->sync($permIds);
        }

        AuditLog::record(auth()->id(), 'admin_created', User::class, $admin->id, [
            'permissions' => $validated['permissions'] ?? [],
        ]);

        return response()->json([
            'message' => 'Akun Admin berhasil dibuat.',
            'admin'   => $admin->load('permissions:id,name'),
        ], 201);
    }

    public function updateAdminPermissions(Request $request, User $user)
    {
        if ($user->role !== 'admin') {
            return response()->json(['message' => 'User ini bukan Admin.'], 422);
        }

        $validated = $request->validate([
            'permissions'   => 'required|array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        $permIds = Permission::whereIn('name', $validated['permissions'])->pluck('id');
        $user->permissions()->sync($permIds);

        AuditLog::record(auth()->id(), 'admin_permissions_updated', User::class, $user->id, [
            'permissions' => $validated['permissions'],
        ]);

        return response()->json([
            'message' => 'Permission Admin berhasil diperbarui.',
            'admin'   => $user->load('permissions:id,name'),
        ]);
    }

    public function toggleAdminStatus(User $user)
    {
        if ($user->role !== 'admin') {
            return response()->json(['message' => 'User ini bukan Admin.'], 422);
        }

        $user->update(['is_active' => !$user->is_active]);
        if (!$user->is_active) {
            $user->tokens()->delete();
        }

        AuditLog::record(auth()->id(), $user->is_active ? 'admin_activated' : 'admin_deactivated', User::class, $user->id);

        return response()->json([
            'message'   => $user->is_active ? 'Akun Admin diaktifkan.' : 'Akun Admin dinonaktifkan.',
            'is_active' => $user->is_active,
        ]);
    }
}
