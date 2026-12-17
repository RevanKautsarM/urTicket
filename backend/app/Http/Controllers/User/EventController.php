<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Event;
use Illuminate\Http\Request;

class EventController extends Controller
{
    /**
     * Menampilkan semua event yang statusnya 'published' untuk umum.
     */
    public function index(Request $request)
    {
        $query = Event::with([
                'category:id,name,slug',
                'tiers:id,event_id,name,price,quota',
            ])
            ->where('status', 'published')
            ->select(['id', 'category_id', 'title', 'slug', 'poster', 'date', 'location', 'price', 'quota', 'status', 'created_at']);

        // Filter berdasarkan pencarian nama/deskripsi/kategori
        if ($request->has('search') && !empty($request->search)) {
            $searchTerm = '%' . $request->search . '%';
            $query->where(function ($q) use ($searchTerm) {
                $q->where('title', 'like', $searchTerm)
                  ->orWhere('description', 'like', $searchTerm)
                  ->orWhereHas('category', function ($sub) use ($searchTerm) {
                      $sub->where('name', 'like', $searchTerm);
                  });
            });
        }

        // Filter berdasarkan daerah/lokasi
        if ($request->has('location') && !empty($request->location)) {
            $query->where('location', 'like', '%' . $request->location . '%');
        }

        $perPage = min((int) $request->get('per_page', 12), 50);
        $paginator = $query->latest()->paginate($perPage);

        // Cache daftar lokasi selama 5 menit agar tidak query distinct berulang
        $locations = \Illuminate\Support\Facades\Cache::remember('published_event_locations', 300, function () {
            return Event::where('status', 'published')
                ->select('location')
                ->distinct()
                ->pluck('location')
                ->values();
        });

        return response()->json([
            'events'     => $paginator->items(),
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page'    => $paginator->lastPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'has_more'     => $paginator->hasMorePages(),
            ],
            'locations'  => $locations,
        ]);
    }

    /**
     * Menampilkan detail satu event.
     */
    public function show($slug)
    {
        $event = Event::with('category', 'tiers')
            ->where('slug', $slug)
            ->where('status', 'published')
            ->firstOrFail();
        
        return response()->json(['event' => $event]);
    }

    /**
     * 6 event terbaru berdasarkan waktu dibuat.
     */
    public function latest()
    {
        $events = Event::with('category', 'tiers')
            ->where('status', 'published')
            ->latest()
            ->limit(6)
            ->get();

        return response()->json(['events' => $events]);
    }

    /**
     * 6 event terpopuler berdasarkan jumlah order.
     */
    public function popular()
    {
        $events = Event::with('category', 'tiers')
            ->withCount('orders')
            ->where('status', 'published')
            ->orderByDesc('orders_count')
            ->limit(6)
            ->get();

        return response()->json(['events' => $events]);
    }

    /**
     * Upcoming event di area tertentu (date >= hari ini).
     */
    public function nearby(Request $request)
    {
        $location = $request->get('location', '');

        $query = Event::with('category', 'tiers')
            ->where('status', 'published')
            ->whereDate('date', '>=', now());

        if (!empty($location)) {
            $query->where('location', 'like', '%' . $location . '%');
        }

        $events = $query->orderBy('date')->limit(6)->get();

        // Daftar lokasi unik untuk dropdown
        $locations = Event::where('status', 'published')
            ->whereDate('date', '>=', now())
            ->select('location')
            ->distinct()
            ->pluck('location');

        return response()->json([
            'events'    => $events,
            'locations' => $locations,
        ]);
    }

    /**
     * Menampilkan daftar kursi venue/bioskop untuk event tertentu.
     */
    public function seats($id)
    {
        $event = \App\Models\Event::with('tiers')->findOrFail($id);
        
        $seats = \App\Models\EventSeat::with('tier')
            ->where('event_id', $id)
            ->orderBy('row_code')
            ->orderBy('seat_number')
            ->get();

        // Cek apakah ada data kursi
        if ($seats->count() === 0) {
            return response()->json([
                'has_seats' => false,
                'seats'     => [],
            ]);
        }

        // MAPPING STATUS SEAT (Sederhana: available atau booked)
        $mappedSeats = $seats->map(function ($seat) {
            $seat->computed_status = $seat->status;
            return $seat;
        });

        return response()->json([
            'has_seats' => true,
            'seats'     => $mappedSeats,
        ]);
    }
}
