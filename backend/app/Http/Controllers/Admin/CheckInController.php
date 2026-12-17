<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CheckInController extends Controller
{
    /**
     * Memproses scan QR Code tiket.
     */
    public function scan(Request $request)
    {
        $request->validate([
            'ticket_number' => 'required|string',
            'event_id'      => 'nullable|integer',
            't'             => 'required|integer',
            'token'         => 'required|string',
        ]);

        return DB::transaction(function () use ($request) {
            $ticket = Ticket::with(['order.user', 'order.event'])
                ->where('ticket_number', $request->ticket_number)
                ->lockForUpdate()
                ->first();

            if (!$ticket) {
                return response()->json([
                    'message' => 'Tiket tidak ditemukan atau tidak valid.'
                ], 404);
            }

            $user = auth()->user();
            $eventId = $ticket->order->event_id;

            if ($user->role === 'organizer') {
                if ($ticket->order->event->admin_id !== $user->id) {
                    return response()->json([
                        'message' => 'Akses ditolak: Anda bukan organizer dari event ini.'
                    ], 403);
                }
            } elseif (!in_array($user->role, ['admin', 'super_admin'])) {
                $scannerAccess = \App\Models\EventTeamMember::where('event_id', $eventId)
                    ->where('user_id', $user->id)
                    ->whereNull('revoked_at')
                    ->get()
                    ->first(fn($m) => $m->isCurrentlyActive());

                if (!$scannerAccess) {
                    return response()->json([
                        'message' => 'Akses ditolak: Anda tidak ditugaskan sebagai Gate Scanner untuk event ini.'
                    ], 403);
                }
            }

            if ($request->filled('event_id') && (int) $request->event_id !== (int) $eventId) {
                return response()->json([
                    'message' => 'QR Code tidak sesuai dengan event ini.'
                ], 403);
            }

            if ($ticket->order->status !== 'paid') {
                return response()->json([
                    'message' => 'Tiket belum dibayar dan tidak dapat digunakan untuk check-in.'
                ], 403);
            }

            // Validasi TOTP Dynamic QR token (wajib, toleransi ±1 interval = ±30 detik)
            $currentWindow = \App\Services\TotpService::getCurrentWindow(30);
            $scannedWindow = (int) $request->t;

            if (abs($currentWindow - $scannedWindow) > 1) {
                return response()->json([
                    'message' => 'QR Code sudah kedaluwarsa. Minta pengunjung menunggu QR Code refresh.'
                ], 403);
            }

            if (empty($ticket->secret_key)) {
                return response()->json([
                    'message' => 'Tiket tidak memiliki secret key yang valid.'
                ], 403);
            }

            $expectedToken = \App\Services\TotpService::generateToken($ticket->secret_key, $scannedWindow);
            if (!hash_equals($expectedToken, (string) $request->token)) {
                return response()->json([
                    'message' => 'QR Code tidak valid atau telah dimodifikasi.'
                ], 403);
            }

            if ($ticket->status === 'used') {
                return response()->json([
                    'message' => 'Tiket sudah digunakan sebelumnya.',
                    'ticket'  => $ticket
                ], 400);
            }

            // Tandai tiket sebagai sudah digunakan (Check-in)
            $ticket->update(['status' => 'used']);

            \App\Models\AuditLog::record($user->id, 'ticket_checked_in', Ticket::class, $ticket->id, [
                'event_id' => $eventId,
            ]);

            return response()->json([
                'message' => 'Check-in berhasil! Tiket valid.',
                'ticket'  => $ticket
            ], 200);
        });
    }
}
