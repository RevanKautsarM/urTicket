<?php

namespace App\Http\Controllers\Organizer;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Ticket;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        // For now, return active events (e.g. today or upcoming)
        $activeEvents = Event::where('status', 'published')
            ->whereDate('date', '>=', now()->subDays(1)) // Termasuk event hari ini/kemarin
            ->orderBy('date', 'asc')
            ->take(5)
            ->get(['id', 'title', 'date', 'location', 'poster']);

        // Stats (simplified, total tickets checked in globally)
        $totalCheckedIn = Ticket::where('status', 'used')->count();

        $paidOrdersQuery = \App\Models\Order::where('status', 'paid');
        $user = auth()->user();
        if ($user && $user->admin_id) {
            $eventIds = Event::where('admin_id', $user->admin_id)->pluck('id');
            $paidOrdersQuery->whereIn('event_id', $eventIds);
        }

        $totalTicketsSold = (int) (clone $paidOrdersQuery)->sum('quantity');
        $totalSales       = (float) (clone $paidOrdersQuery)->sum('total_price');
        $totalCommission  = (float) (clone $paidOrdersQuery)->sum('commission_amount');
        $netRevenue       = (float) (clone $paidOrdersQuery)->sum('net_amount');
        $commissionRate   = (float) \App\Models\PlatformSetting::getValue('commission_percentage', 0);

        return response()->json([
            'active_events'         => $activeEvents,
            'total_checked_in'      => $totalCheckedIn,
            'total_tickets_sold'    => $totalTicketsSold,
            'total_sales'           => $totalSales,
            'total_commission'      => $totalCommission,
            'net_revenue'           => $netRevenue,
            'commission_percentage' => $commissionRate,
        ]);
    }
}
