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
        
        $tickets = Ticket::with([
                'order:id,user_id,event_id,ticket_tier_id,order_number,quantity,total_price,status',
                'order.event:id,title,slug,poster,date,location,price,status',
                'order.tier:id,name,price',
            ])
            ->whereHas('order', function($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->latest()
            ->get(['id', 'order_id', 'ticket_number', 'status', 'seat_code', 'created_at']);

        return response()->json(['tickets' => $tickets]);
    }

    /**
     * Mengembalikan gambar QR Code untuk tiket (SVG).
     */
    public function qr($ticketNumber)
    {
        // Cari tiket (opsional: periksa kepemilikan, tapi karena ini QR code url, kita biarkan publik atau auth)
        // Di sini saya asumsikan rute ini dilindungi middleware auth, jadi kita cek kepemilikan.
        $user = auth()->user();
        
        $ticket = Ticket::where('ticket_number', $ticketNumber)
            ->whereHas('order', function($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->firstOrFail();

        // Data yang disimpan dalam QR code
        $qrData = json_encode([
            'ticket_number' => $ticket->ticket_number,
            'event_id'      => $ticket->order->event_id,
        ]);

        // Generate QR dalam format SVG
        // Note: Simple QrCode akan menghasilkan string XML/SVG
        $qrImage = QrCode::size(300)
            ->color(107, 33, 168) // Warna ungu
            ->generate($qrData);

        return response($qrImage)->header('Content-Type', 'image/svg+xml');
    }
}
