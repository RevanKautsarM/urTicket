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
    private function maskEmail(string $email): string
    {
        $parts = explode('@', $email);
        if (count($parts) !== 2) {
            return '***';
        }
        [$local, $domain] = $parts;
        $visible = substr($local, 0, min(2, strlen($local)));
        return $visible . str_repeat('*', max(3, strlen($local) - strlen($visible))) . '@' . $domain;
    }

    /**
     * B1: Pratinjau identitas pengguna berdasarkan email sebelum mengirim undangan.
     */
    public function lookupUser(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        $targetUser = User::where('email', $validated['email'])->first();
        if (!$targetUser) {
            return response()->json([
                'message' => 'Akun dengan email tersebut tidak ditemukan. Silakan periksa kembali alamat email.',
            ], 404);
        }

        if ($targetUser->id === auth()->id()) {
            return response()->json([
                'message' => 'Anda tidak dapat mengundang diri sendiri sebagai Gate Scanner.',
            ], 422);
        }

        return response()->json([
            'user' => [
                'name'         => $targetUser->name,
                'masked_email' => $this->maskEmail($targetUser->email),
            ],
        ]);
    }

    /**
     * B3: Daftar penugasan Gate Scanner untuk event milik Organizer yang login.
     */
    public function index(Request $request)
    {
        $user = auth()->user();
        $query = EventTeamMember::with(['user:id,name,email', 'event:id,title,date,admin_id'])
            ->whereHas('event', fn($q) => $q->where('admin_id', $user->id))
            ->latest();

        if ($request->filled('event_id')) {
            $query->where('event_id', $request->event_id);
        }

        $members = $query->get()->map(function ($m) {
            $status = 'pending';
            if ($m->revoked_at !== null) {
                $status = 'revoked';
            } elseif ($m->invitation_status === 'rejected') {
                $status = 'rejected';
            } elseif ($m->invitation_status === 'accepted') {
                if ($m->expiration_time && now()->gt($m->expiration_time)) {
                    $status = 'expired';
                } elseif ($m->start_time && now()->lt($m->start_time)) {
                    $status = 'scheduled';
                } else {
                    $status = 'active';
                }
            }

            return [
                'id'                => $m->id,
                'event_id'          => $m->event_id,
                'event'             => $m->event ? ['id' => $m->event->id, 'title' => $m->event->title, 'date' => $m->event->date] : null,
                'name'              => $m->user?->name,
                'masked_email'      => $m->user?->email ? $this->maskEmail($m->user->email) : '***',
                'invitation_status' => $m->invitation_status,
                'access_status'     => $status,
                'permissions'       => $m->permissions ?? ['scan_tickets'],
                'start_time'        => $m->start_time,
                'expiration_time'   => $m->expiration_time,
                'revoked_at'        => $m->revoked_at,
            ];
        });

        return response()->json(['members' => $members]);
    }

    /**
     * B2: Kirim undangan Gate Scanner dengan status awal 'pending'.
     */
    public function invite(Request $request)
    {
        $validated = $request->validate([
            'email'           => 'required|email',
            'event_id'        => 'required|exists:events,id',
            'permissions'     => 'nullable|array',
            'start_time'      => 'nullable|date',
            'expiration_time' => 'nullable|date|after_or_equal:start_time',
        ]);

        $actor = auth()->user();
        $event = Event::findOrFail($validated['event_id']);
        if ($actor->role === 'organizer' && $event->admin_id !== $actor->id) {
            return response()->json(['message' => 'Anda hanya dapat mengundang Gate Scanner untuk event milik Anda sendiri.'], 403);
        }

        $targetUser = User::where('email', $validated['email'])->first();
        if (!$targetUser) {
            return response()->json(['message' => 'Akun dengan email tersebut tidak ditemukan.'], 404);
        }

        if ($targetUser->id === $actor->id) {
            return response()->json(['message' => 'Tidak dapat mengundang diri sendiri.'], 422);
        }

        $alreadyActive = EventTeamMember::where('event_id', $validated['event_id'])
            ->where('user_id', $targetUser->id)
            ->whereNull('revoked_at')
            ->whereIn('invitation_status', ['pending', 'accepted'])
            ->where(function ($q) {
                $q->whereNull('expiration_time')->orWhere('expiration_time', '>', now());
            })
            ->exists();

        if ($alreadyActive) {
            return response()->json(['message' => 'Pengguna ini sudah memiliki undangan pending atau penugasan aktif untuk event tersebut.'], 422);
        }

        $allowedPermissions = ['scan_tickets', 'view_checkin_statistics', 'view_limited_attendee_information'];
        $requestedPermissions = array_values(array_intersect($validated['permissions'] ?? ['scan_tickets'], $allowedPermissions));
        if (empty($requestedPermissions)) {
            $requestedPermissions = ['scan_tickets'];
        }

        $member = EventTeamMember::create([
            'event_id'          => $validated['event_id'],
            'user_id'           => $targetUser->id,
            'permissions'       => $requestedPermissions,
            'invitation_status' => 'pending',
            'granted_by'        => $actor->id,
            'start_time'        => $validated['start_time'] ?? now(),
            'expiration_time'   => $validated['expiration_time'] ?? null,
        ]);

        AuditLog::record($actor->id, 'gate_scanner_invited', EventTeamMember::class, $member->id, [
            'event_id'     => $validated['event_id'],
            'invited_user' => $targetUser->id,
        ]);

        return response()->json([
            'message' => "Undangan berhasil dikirim kepada {$targetUser->name} dan menunggu persetujuan pengguna.",
            'member'  => $member,
        ], 201);
    }

    /**
     * B4: Cabut akses Gate Scanner.
     */
    public function revoke(EventTeamMember $member)
    {
        $actor = auth()->user();
        $isOwner = $member->event && $member->event->admin_id === $actor->id;
        if ($member->granted_by !== $actor->id && !$isOwner && !$actor->isSuperAdmin()) {
            return response()->json(['message' => 'Anda tidak berhak mencabut akses ini.'], 403);
        }

        $member->update(['revoked_at' => now()]);

        AuditLog::record($actor->id, 'gate_scanner_revoked', EventTeamMember::class, $member->id, [
            'event_id' => $member->event_id,
            'user_id'  => $member->user_id,
        ]);

        return response()->json(['message' => 'Akses Gate Scanner berhasil dicabut.']);
    }

    /**
     * B5: Terima undangan Gate Scanner.
     */
    public function accept(EventTeamMember $member)
    {
        if ($member->user_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }
        if ($member->invitation_status !== 'pending' || $member->revoked_at !== null) {
            return response()->json(['message' => 'Undangan ini tidak lagi berlaku.'], 422);
        }
        if ($member->expiration_time && now()->gt($member->expiration_time)) {
            return response()->json(['message' => 'Masa berlaku undangan sudah berakhir.'], 422);
        }

        $member->update(['invitation_status' => 'accepted']);

        AuditLog::record(auth()->id(), 'gate_scanner_accepted', EventTeamMember::class, $member->id, [
            'event_id' => $member->event_id,
        ]);

        return response()->json(['message' => 'Undangan Gate Scanner diterima.']);
    }

    /**
     * B5: Tolak undangan Gate Scanner.
     */
    public function reject(EventTeamMember $member)
    {
        if ($member->user_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }
        if ($member->invitation_status !== 'pending') {
            return response()->json(['message' => 'Undangan ini sudah diproses sebelumnya.'], 422);
        }

        $member->update(['invitation_status' => 'rejected']);

        AuditLog::record(auth()->id(), 'gate_scanner_rejected', EventTeamMember::class, $member->id, [
            'event_id' => $member->event_id,
        ]);

        return response()->json(['message' => 'Undangan Gate Scanner ditolak.']);
    }

    /**
     * Tandai undangan sebagai sudah dibaca (tanpa mengubah status undangan).
     */
    public function markAsRead(EventTeamMember $member)
    {
        if ($member->user_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if ($member->read_at === null) {
            $member->update(['read_at' => now()]);
        }

        return response()->json(['message' => 'Pesan ditandai sudah dibaca.', 'read_at' => $member->read_at]);
    }

    /**
     * B9: Daftar undangan & penugasan milik pengguna yang login (untuk Inbox & Scanner Dashboard).
     */
    public function myAssignments()
    {
        $rows = EventTeamMember::with(['event:id,title,date,location,poster,status', 'granter:id,name'])
            ->where('user_id', auth()->id())
            ->latest()
            ->get()
            ->map(function ($m) {
                $accessStatus = $m->invitation_status;
                if ($m->revoked_at !== null) {
                    $accessStatus = 'revoked';
                } elseif ($m->expiration_time && now()->gt($m->expiration_time)) {
                    $accessStatus = 'expired';
                }

                return [
                    'id'                => $m->id,
                    'event_id'          => $m->event_id,
                    'event'             => $m->event,
                    'granter_name'      => $m->granter?->name,
                    'invitation_status' => $m->invitation_status,
                    'access_status'     => $accessStatus,
                    'permissions'       => $m->permissions ?? ['scan_tickets'],
                    'start_time'        => $m->start_time,
                    'expiration_time'   => $m->expiration_time,
                    'read_at'           => $m->read_at,
                    'is_read'           => $m->read_at !== null,
                    'created_at'        => $m->created_at,
                    'is_active'         => $m->isCurrentlyActive(),
                ];
            })
            ->values();

        return response()->json(['assignments' => $rows]);
    }
}
