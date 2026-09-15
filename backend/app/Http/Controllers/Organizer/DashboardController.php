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
        
        return response()->json([
            'active_events' => $activeEvents,
            'total_checked_in' => $totalCheckedIn,
        ]);
    }
}
