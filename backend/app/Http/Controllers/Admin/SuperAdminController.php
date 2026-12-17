<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\OrganizerApplication;
use Illuminate\Http\Request;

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
}
