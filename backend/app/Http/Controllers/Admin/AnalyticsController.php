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
        // --- KPI Cards ---
        $totalRevenue = Order::where('status', 'paid')->sum('total_price');

        $totalOrders = Order::where('status', 'paid')->count();

        $totalTicketsSold = Ticket::where('status', '!=', 'cancelled')->count();

        $totalEvents = Event::count();

        $totalUsers = User::where('role', 'user')->count();

        $checkedInTickets = Ticket::where('status', 'used')->count();

        // --- Event Terpopuler (by ticket sold) ---
        $topEvents = Event::withCount(['orders' => function ($q) {
            $q->where('status', 'paid');
        }])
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
        $revenueByMonth = Order::where('status', 'paid')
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
            ->where('status', 'paid')
            ->latest()
            ->limit(10)
            ->get(['id', 'order_number', 'user_id', 'event_id', 'quantity', 'total_price', 'created_at']);

        return response()->json([
            'kpi' => [
                'total_revenue'        => $totalRevenue,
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
        try {
            // Hapus data transaksi terlebih dahulu
            DB::statement('SET FOREIGN_KEY_CHECKS=0;');
            Ticket::truncate();
            Order::truncate();
            \App\Models\Payment::truncate();
            DB::statement('SET FOREIGN_KEY_CHECKS=1;');

            // Panggil DemoSeeder untuk mengembalikan data default tanpa DB transaction agar database driver tidak konflik
            \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'DemoSeeder']);

            return response()->json([
                'message' => 'Demo data berhasil direset ke kondisi awal!'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Gagal mereset demo.',
                'error'   => $e->getMessage()
            ], 500);
        }
    }
}
