<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\EventSeat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * SeatReservationController
 *
 * Handles temporary seat reservation (lock before checkout).
 * Uses DB transaction + pessimistic locking to prevent race conditions.
 *
 * Reservation lifetime: 5 minutes. After that, the seat is automatically
 * freed when another user attempts to reserve it or when the order expires.
 */
class SeatReservationController extends Controller
{
    /**
     * Temporarily reserve seats for the authenticated user.
     *
     * POST /api/seats/reserve
     * Body: { seat_ids: [1, 2, 3], event_id: 5 }
     *
     * Returns: { reserved: [...seats], expires_at: "2026-09-25T12:00:00Z" }
     */
    public function reserve(Request $request)
    {
        $request->validate([
            'seat_ids' => 'required|array|min:1|max:10',
            'seat_ids.*' => 'required|integer|exists:event_seats,id',
            'event_id'   => 'required|integer|exists:events,id',
        ]);

        $user    = auth()->user();
        $seatIds = $request->seat_ids;
        $eventId = $request->event_id;
        $expiresAt = now()->addMinutes(5);

        try {
            DB::beginTransaction();

            // Lock all requested seats atomically to prevent concurrent reservations
            $seats = EventSeat::whereIn('id', $seatIds)
                ->where('event_id', $eventId)
                ->lockForUpdate()
                ->get();

            if ($seats->count() !== count($seatIds)) {
                DB::rollBack();
                return response()->json(['message' => 'Beberapa kursi tidak valid untuk event ini.'], 422);
            }

            $conflicts = [];

            foreach ($seats as $seat) {
                $isAvailableToReserve = false;

                if ($seat->status === 'available') {
                    // Seat is free OR was reserved by this user OR reservation expired
                    $reservationExpired = $seat->reserved_until && now()->greaterThan($seat->reserved_until);
                    $ownedByMe         = $seat->user_id === $user->id;

                    if (!$seat->user_id || $ownedByMe || $reservationExpired) {
                        $isAvailableToReserve = true;
                    }
                }
                // status = 'booked' means it's in an order. Check if the order's reservation expired.
                elseif ($seat->status === 'booked' && $seat->reserved_until && now()->greaterThan($seat->reserved_until)) {
                    // Reservation expired — free it up
                    if ($seat->order_id) {
                        \App\Models\Order::where('id', $seat->order_id)
                            ->where('status', 'pending')
                            ->update(['status' => 'cancelled']);
                    }
                    $isAvailableToReserve = true;
                }

                if (!$isAvailableToReserve) {
                    $conflicts[] = $seat->seat_code;
                }
            }

            if (!empty($conflicts)) {
                DB::rollBack();
                return response()->json([
                    'message'   => 'Kursi berikut tidak tersedia: ' . implode(', ', $conflicts) . '. Silakan pilih kursi lain.',
                    'conflicts' => $conflicts,
                ], 409);
            }

            // Release any previous temporary reservations this user had for this event
            EventSeat::where('user_id', $user->id)
                ->where('event_id', $eventId)
                ->where('status', 'available') // still only pre-checkout reservations
                ->whereNotIn('id', $seatIds)
                ->update(['user_id' => null, 'reserved_until' => null]);

            // Mark the requested seats as reserved by this user
            EventSeat::whereIn('id', $seatIds)->update([
                'status'         => 'available', // still available, just tagged
                'user_id'        => $user->id,
                'reserved_until' => $expiresAt,
                'order_id'       => null,        // clear any expired order reference
            ]);

            DB::commit();

            $reserved = EventSeat::with('tier')->whereIn('id', $seatIds)->get();

            return response()->json([
                'message'    => 'Kursi berhasil dipesan sementara selama 5 menit.',
                'reserved'   => $reserved,
                'expires_at' => $expiresAt->toISOString(),
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Gagal mereservasi kursi.',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Release temporary reservations for the authenticated user.
     *
     * DELETE /api/seats/reserve
     * Body: { seat_ids: [1, 2, 3] }
     */
    public function release(Request $request)
    {
        $request->validate([
            'seat_ids'  => 'required|array',
            'seat_ids.*'=> 'integer|exists:event_seats,id',
        ]);

        $user    = auth()->user();
        $seatIds = $request->seat_ids;

        // Only release seats this user reserved (not yet in an order / booked)
        EventSeat::whereIn('id', $seatIds)
            ->where('user_id', $user->id)
            ->where('status', 'available')
            ->update(['user_id' => null, 'reserved_until' => null]);

        return response()->json(['message' => 'Reservasi kursi dibatalkan.']);
    }
}
