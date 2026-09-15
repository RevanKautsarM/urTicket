<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use Illuminate\Http\Request;

class CheckInController extends Controller
{
    /**
     * Memproses scan QR Code tiket.
     */
    public function scan(Request $request)
    {
        $request->validate([
            'ticket_number' => 'required|string',
        ]);

        $ticket = Ticket::with('order.user')->where('ticket_number', $request->ticket_number)->first();

        if (!$ticket) {
            return response()->json([
                'message' => 'Tiket tidak ditemukan atau tidak valid.'
            ], 404);
        }

        if ($ticket->status === 'used') {
            return response()->json([
                'message' => 'Tiket sudah digunakan sebelumnya.',
                'ticket'  => $ticket
            ], 400);
        }

        // Tandai tiket sebagai sudah digunakan (Check-in)
        $ticket->update(['status' => 'used']);

        return response()->json([
            'message' => 'Check-in berhasil! Tiket valid.',
            'ticket'  => $ticket
        ], 200);
    }
}
