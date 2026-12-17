<?php

namespace App\Http\Controllers\Organizer;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Event;
use App\Models\EventTeamMember;
use App\Models\User;
use Illuminate\Http\Request;

class EventTeamController extends Controller
{
    public function index(Request $request)
    {
        $user = auth()->user();
        $query = EventTeamMember::with(['user:id,name,email', 'event:id,title,date'])
            ->where('granted_by', $user->id)
            ->latest();

        if ($request->filled('event_id')) {
            $query->where('event_id', $request->event_id);
        }

        return response()->json(['members' => $query->get()]);
    }

    public function invite(Request $request)
    {
        $validated = $request->validate([
            'email'           => 'required|email|exists:users,email',
            'event_id'        => 'required|exists:events,id',
            'permissions'     => 'nullable|array',
            'start_time'      => 'nullable|date',
            'expiration_time' => 'nullable|date|after_or_equal:start_time',
        ]);

        $actor = auth()->user();
        $event = Event::findOrFail($validated['event_id']);
        if ($actor->role === 'organizer' && $event->admin_id !== $actor->admin_id) {
            return response()->json(['message' => 'Anda hanya dapat mengundang Gate Scanner untuk event milik Anda sendiri.'], 403);
        }

        $targetUser = User::where('email', $validated['email'])->firstOrFail();

        if ($targetUser->id === $actor->id) {
            return response()->json(['message' => 'Tidak dapat mengundang diri sendiri.'], 422);
        }

        $member = EventTeamMember::create([
            'event_id'          => $validated['event_id'],
            'user_id'           => $targetUser->id,
            'permissions'       => $validated['permissions'] ?? ['scan_tickets'],
            'invitation_status' => 'accepted',
            'granted_by'        => $actor->id,
            'start_time'        => $validated['start_time'] ?? now(),
            'expiration_time'   => $validated['expiration_time'] ?? null,
        ]);

        AuditLog::record($actor->id, 'gate_scanner_invited', EventTeamMember::class, $member->id, [
            'event_id'       => $validated['event_id'],
            'invited_user'   => $targetUser->id,
        ]);

        return response()->json([
            'message' => "Berhasil menugaskan {$targetUser->name} sebagai Gate Scanner.",
            'member'  => $member->load(['user:id,name,email', 'event:id,title,date']),
        ], 201);
    }

    public function revoke(EventTeamMember $member)
    {
        $actor = auth()->user();
        if ($member->granted_by !== $actor->id && !$actor->isSuperAdmin() && $actor->role !== 'admin') {
            return response()->json(['message' => 'Anda tidak berhak mencabut akses ini.'], 403);
        }

        $member->update(['revoked_at' => now()]);

        AuditLog::record($actor->id, 'gate_scanner_revoked', EventTeamMember::class, $member->id, [
            'event_id' => $member->event_id,
            'user_id'  => $member->user_id,
        ]);

        return response()->json(['message' => 'Akses Gate Scanner berhasil dicabut.']);
    }

    public function myAssignments()
    {
        $assignments = EventTeamMember::with('event:id,title,date,location,poster')
            ->where('user_id', auth()->id())
            ->whereNull('revoked_at')
            ->latest()
            ->get()
            ->filter(fn($m) => $m->isCurrentlyActive())
            ->values();

        return response()->json(['assignments' => $assignments]);
    }
}
