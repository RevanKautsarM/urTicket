<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\OrderRequest;
use App\Models\Event;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\TicketTier;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    /**
     * Proses pemesanan tiket (Checkout).
     * Menerapkan DB Transaction dan Pessimistic Locking untuk mencegah Overbooking.
     */
    public function store(OrderRequest $request)
    {
        $user = auth()->user();
        $validated = $request->validated();
        $eventId = $validated['event_id'];
        $quantity = $validated['quantity'];
        $ticketTierId = $validated['ticket_tier_id'] ?? null;

        // [CATATAN AUDIT] Aturan existing: satu user maksimal 1 order aktif/paid per event.
        // Dipertahankan sesuai instruksi; beri tahu jika ingin diubah.
        $existingOrder = Order::where('user_id', $user->id)
            ->where('event_id', $eventId)
            ->whereIn('status', ['pending', 'paid'])
            ->first();

        if ($existingOrder) {
            return response()->json([
                'message' => 'Anda sudah memiliki pesanan (baik tiket reguler maupun tier lainnya) untuk event ini.'
            ], 403);
        }

        try {
            DB::beginTransaction();

            self::expireStalePendingOrders();

            $event = Event::where('id', $eventId)->lockForUpdate()->first();
            if (!$event || $event->status !== 'published') {
                DB::rollBack();
                return response()->json(['message' => 'Event tidak tersedia untuk pemesanan.'], 422);
            }

            if ($event->date && \Carbon\Carbon::parse($event->date)->isPast()) {
                DB::rollBack();
                return response()->json(['message' => 'Event sudah melewati tanggal pelaksanaan.'], 422);
            }

            $seatIds = $validated['seat_ids'] ?? [];

            // If seats are selected
            if (!empty($seatIds)) {
                if ($quantity !== count($seatIds)) {
                    DB::rollBack();
                    return response()->json(['message' => 'Jumlah kursi yang dipilih harus sama dengan jumlah tiket (' . $quantity . ').'], 422);
                }

                $seats = \App\Models\EventSeat::whereIn('id', $seatIds)
                    ->where('event_id', $eventId)
                    ->lockForUpdate()
                    ->get();

                if ($seats->count() !== count($seatIds)) {
                    DB::rollBack();
                    return response()->json(['message' => 'Beberapa kursi yang dipilih tidak valid atau bukan dari event ini.'], 422);
                }

                foreach ($seats as $seat) {
                    if ($seat->status !== 'available') {
                        DB::rollBack();
                        return response()->json(['message' => "Kursi {$seat->seat_code} sudah dipesan. Silakan pilih kursi lain."], 422);
                    }
                }

                // Total price from seats
                $totalPrice = 0;
                foreach ($seats as $seat) {
                    $seatPrice = $seat->tier ? $seat->tier->price : $event->price;
                    $totalPrice += $seatPrice;
                }
            } else if ($ticketTierId) {
                // Lock tier row
                $tier = TicketTier::where('id', $ticketTierId)
                    ->where('event_id', $eventId)
                    ->lockForUpdate()
                    ->first();
                
                if (!$tier) {
                    DB::rollBack();
                    return response()->json(['message' => 'Tier tiket tidak valid untuk event ini.'], 422);
                }

                if ($tier->quota < $quantity) {
                    DB::rollBack();
                    return response()->json(['message' => 'Maaf, kuota tier tiket ini tidak mencukupi. Sisa kuota: ' . $tier->quota], 422);
                }

                $tier->decrement('quota', $quantity);
                $totalPrice = $tier->price * $quantity;
            } else {
                if ($event->quota < $quantity) {
                    DB::rollBack();
                    return response()->json(['message' => 'Maaf, kuota tiket tidak mencukupi. Sisa kuota: ' . $event->quota], 422);
                }

                $event->decrement('quota', $quantity);
                $totalPrice = $event->price * $quantity;
            }

            $orderNumber = 'ORD-' . strtoupper(Str::random(10));

            // Hitung komisi platform (tiket gratis = 0% komisi)
            $commissionRate = $totalPrice > 0
                ? (float) \App\Models\PlatformSetting::getValue('commission_percentage', 0)
                : 0;
            $commissionAmount = $totalPrice > 0
                ? round(($totalPrice * $commissionRate) / 100, 2)
                : 0;
            $netAmount = max(0, $totalPrice - $commissionAmount);

            // Buat Order
            $order = Order::create([
                'user_id'           => $user->id,
                'event_id'          => $event->id,
                'ticket_tier_id'    => $ticketTierId,
                'order_number'      => $orderNumber,
                'quantity'          => $quantity,
                'total_price'       => $totalPrice,
                'commission_rate'   => $commissionRate,
                'commission_amount' => $commissionAmount,
                'net_amount'        => $netAmount,
                'status'            => 'pending',
            ]);

            // Link seats to order and mark booked
            if (!empty($seatIds)) {
                \App\Models\EventSeat::whereIn('id', $seatIds)->update([
                    'status'         => 'booked',
                    'order_id'       => $order->id,
                    'user_id'        => $user->id,
                ]);
            }

            DB::commit();

            return response()->json([
                'message'      => 'Pemesanan berhasil dibuat. Silakan lanjutkan ke pembayaran.',
                'order_number' => $order->order_number,
                'total_price'  => $order->total_price
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            \Illuminate\Support\Facades\Log::error('Order store error: ' . $e->getMessage());
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat memproses pesanan Anda.',
            ], 500);
        }
    }

    /**
     * Batalkan order pending yang sudah lebih dari 15 menit dan kembalikan kuota + kursi.
     */
    public static function expireStalePendingOrders(): void
    {
        $staleOrders = Order::where('status', 'pending')
            ->where('created_at', '<', now()->subMinutes(15))
            ->lockForUpdate()
            ->get();

        foreach ($staleOrders as $stale) {
            $stale->update(['status' => 'cancelled']);
            if ($stale->ticket_tier_id) {
                TicketTier::where('id', $stale->ticket_tier_id)->increment('quota', $stale->quantity);
            } else {
                Event::where('id', $stale->event_id)->increment('quota', $stale->quantity);
            }
            \App\Models\EventSeat::where('order_id', $stale->id)->update([
                'status'   => 'available',
                'order_id' => null,
                'user_id'  => null,
            ]);
        }
    }

    /**
     * Mengambil daftar pesanan pengguna saat ini.
     */
    public function index()
    {
        $orders = Order::with('event', 'tier')
            ->where('user_id', auth()->id())
            ->latest()
            ->get();

        return response()->json(['orders' => $orders]);
    }
}
