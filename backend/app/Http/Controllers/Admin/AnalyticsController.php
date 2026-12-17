<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    public function index()
    {
        $adminId = auth()->id();

        // Event IDs milik admin ini
        $eventIds = Event::where('admin_id', $adminId)->pluck('id');

        // --- KPI Cards ---
        $totalRevenue = Order::whereIn('event_id', $eventIds)
            ->where('status', 'paid')->sum('total_price');

        $totalCommission = Order::whereIn('event_id', $eventIds)
            ->where('status', 'paid')->sum('commission_amount');

        $totalNetRevenue = Order::whereIn('event_id', $eventIds)
            ->where('status', 'paid')->sum('net_amount');

        $totalOrders = Order::whereIn('event_id', $eventIds)
            ->where('status', 'paid')->count();

        $totalTicketsSold = Ticket::whereHas('order', fn($q) => $q->whereIn('event_id', $eventIds))
            ->where('status', '!=', 'cancelled')->count();

        $totalEvents = Event::where('admin_id', $adminId)->count();

        $totalUsers = User::where('role', 'user')->count();

        $checkedInTickets = Ticket::whereHas('order', fn($q) => $q->whereIn('event_id', $eventIds))
            ->where('status', 'used')->count();

        // --- Event Terpopuler (by ticket sold) ---
        $topEvents = Event::withCount(['orders' => function ($q) {
            $q->where('status', 'paid');
        }])
            ->where('admin_id', $adminId)
            ->orderByDesc('orders_count')
            ->limit(5)
            ->get(['id', 'title', 'date', 'quota'])
            ->map(function ($event) {
                return [
                    'title'        => $event->title,
                    'date'         => $event->date,
                    'orders_count' => $event->orders_count,
                    'quota'        => $event->quota,
                ];
            });

        // --- Pendapatan per Bulan (12 bulan terakhir) ---
        $revenueByMonth = Order::whereIn('event_id', $eventIds)
            ->where('status', 'paid')
            ->where('created_at', '>=', now()->subMonths(12))
            ->select(
                DB::raw('YEAR(created_at) as year'),
                DB::raw('MONTH(created_at) as month'),
                DB::raw('SUM(total_price) as revenue'),
                DB::raw('COUNT(*) as orders')
            )
            ->groupBy('year', 'month')
            ->orderBy('year')
            ->orderBy('month')
            ->get()
            ->map(function ($row) {
                $monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
                return [
                    'label'   => $monthNames[$row->month - 1] . ' ' . $row->year,
                    'revenue' => (int) $row->revenue,
                    'orders'  => (int) $row->orders,
                ];
            });

        // --- Pesanan Terbaru ---
        $recentOrders = Order::with(['user:id,name,email,avatar', 'event:id,title'])
            ->whereIn('event_id', $eventIds)
            ->where('status', 'paid')
            ->latest()
            ->limit(10)
            ->get(['id', 'order_number', 'user_id', 'event_id', 'quantity', 'total_price', 'created_at']);

        return response()->json([
            'kpi' => [
                'total_revenue'        => $totalRevenue,
                'total_commission'     => $totalCommission,
                'total_net_revenue'    => $totalNetRevenue,
                'total_orders'         => $totalOrders,
                'total_tickets_sold'   => $totalTicketsSold,
                'total_events'         => $totalEvents,
                'total_users'          => $totalUsers,
                'checked_in_tickets'   => $checkedInTickets,
            ],
            'top_events'     => $topEvents,
            'revenue_chart'  => $revenueByMonth,
            'recent_orders'  => $recentOrders,
        ]);
    }

    public function resetDemo()
    {
        return response()->json([
            'message' => 'Reset demo dinonaktifkan agar data Anda tidak terhapus.'
        ], 200);
    }
}
