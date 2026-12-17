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
        $user = auth()->user();
        $eventIds = Event::where('admin_id', $user->id)->pluck('id');

        $activeEvents = Event::where('admin_id', $user->id)
            ->where('status', 'published')
            ->whereDate('date', '>=', now()->subDays(1))
            ->orderBy('date', 'asc')
            ->take(5)
            ->get(['id', 'title', 'date', 'location', 'poster']);

        $totalCheckedIn = Ticket::whereHas('order', fn($q) => $q->whereIn('event_id', $eventIds))
            ->where('status', 'used')
            ->count();

        $paidOrdersQuery = \App\Models\Order::where('status', 'paid')
            ->whereIn('event_id', $eventIds);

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
