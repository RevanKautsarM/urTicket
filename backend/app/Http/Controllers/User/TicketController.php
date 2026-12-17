<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use Illuminate\Http\Request;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class TicketController extends Controller
{
    /**
     * Menampilkan semua tiket yang dimiliki oleh user.
     */
    public function index()
    {
        $user = auth()->user();
        $orderIds = \App\Models\Order::where('user_id', $user->id)->pluck('id');

        $tickets = Ticket::with([
                'order:id,user_id,event_id,ticket_tier_id,order_number,quantity,total_price,status',
                'order.event:id,title,slug,poster,date,location,price,status',
                'order.tier:id,name,price',
            ])
            ->whereIn('order_id', $orderIds)
            ->latest()
            ->get(['id', 'order_id', 'ticket_number', 'secret_key', 'status', 'seat_code', 'created_at']);

        // Pastikan tiket lama yang belum punya secret_key tetap mendapatkan secret_key
        $tickets->each(function ($ticket) {
            if (empty($ticket->secret_key)) {
                $ticket->secret_key = bin2hex(random_bytes(16));
                $ticket->save();
            }
        });

        return response()->json(['tickets' => $tickets]);
    }

    /**
     * Mengembalikan gambar QR Code untuk tiket (SVG).
     */
    public function qr($ticketNumber)
    {
        $user = auth()->user();

        $ticket = Ticket::with('order:id,event_id,user_id')
            ->where('ticket_number', $ticketNumber)
            ->whereHas('order', function($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->firstOrFail();

        // Data yang disimpan dalam QR code (rotasi setiap 30 detik untuk keamanan)
        $window = (int) floor(time() / 30);
        $sig = substr(hash_hmac('sha256', $ticket->ticket_number . '|' . $ticket->order->event_id . '|' . $window, config('app.key')), 0, 16);

        $qrData = json_encode([
            'ticket_number' => $ticket->ticket_number,
            'event_id'      => $ticket->order->event_id,
            't'             => $window,
            'sig'           => $sig,
        ]);

        // Generate QR dalam format SVG
        // Note: Simple QrCode akan menghasilkan string XML/SVG
        $qrImage = QrCode::size(300)
            ->color(116, 85, 232) // Electric Violet (#7455E8)
            ->generate($qrData);

        return response($qrImage)->header('Content-Type', 'image/svg+xml');
    }
}
