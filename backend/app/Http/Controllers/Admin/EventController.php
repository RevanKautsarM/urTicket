<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\EventRequest;
use App\Models\Event;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class EventController extends Controller
{
    /**
     * Tampilkan semua event milik admin yang sedang login.
     */
    public function index()
    {
        $events = Event::with('category', 'tiers')
            ->where('admin_id', auth()->id())
            ->latest()
            ->get();
        return response()->json(['events' => $events]);
    }

    /**
     * Simpan event baru.
     */
    public function store(EventRequest $request)
    {
        $validated = $request->validated();
        
        if (empty($validated['price'])) {
            $validated['price'] = 0;
        }
        if (empty($validated['quota'])) {
            $validated['quota'] = 0;
        }
        
        if (isset($validated['has_seat_selection'])) {
            $validated['has_seat_selection'] = filter_var($validated['has_seat_selection'], FILTER_VALIDATE_BOOLEAN);
        } else {
            $validated['has_seat_selection'] = false;
        }

        // Handle upload poster
        if ($request->hasFile('poster')) {
            $path = $request->file('poster')->store('posters', 'public');
            $validated['poster'] = $path;
        }

        // Generate slug unik dari title
        $validated['slug'] = Str::slug($validated['title']) . '-' . time();
        $validated['admin_id'] = auth()->id();

        $event = Event::create($validated);

        if (isset($validated['tiers']) && is_array($validated['tiers'])) {
            foreach ($validated['tiers'] as $tierData) {
                $event->tiers()->create([
                    'name' => $tierData['name'],
                    'description' => $tierData['description'] ?? null,
                    'price' => $tierData['price'],
                    'quota' => $tierData['quota']
                ]);
            }
        }

        return response()->json([
            'message' => 'Event berhasil dibuat.',
            'event'   => $event->load('category', 'tiers')
        ], 201);
    }

    /**
     * Tampilkan detail satu event.
     */
    public function show(Event $event)
    {
        if (auth()->user()->role === 'organizer' && $event->admin_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak: Anda bukan pemilik event ini.'], 403);
        }
        return response()->json(['event' => $event->load('category', 'tiers')]);
    }

    /**
     * Update event yang sudah ada.
     */
    public function update(EventRequest $request, Event $event)
    {
        if (auth()->user()->role === 'organizer' && $event->admin_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak: Anda bukan pemilik event ini.'], 403);
        }
        $validated = $request->validated();
        
        if (empty($validated['price'])) {
            $validated['price'] = 0;
        }
        if (empty($validated['quota'])) {
            $validated['quota'] = 0;
        }
        
        if (isset($validated['has_seat_selection'])) {
            $validated['has_seat_selection'] = filter_var($validated['has_seat_selection'], FILTER_VALIDATE_BOOLEAN);
        } else {
            $validated['has_seat_selection'] = false;
        }

        // Cek jika admin upload poster baru
        if ($request->hasFile('poster')) {
            // Hapus poster lama dari storage jika ada
            if ($event->poster && Storage::disk('public')->exists($event->poster)) {
                Storage::disk('public')->delete($event->poster);
            }
            // Simpan poster baru
            $path = $request->file('poster')->store('posters', 'public');
            $validated['poster'] = $path;
        }

        // Jika judul berubah, perbarui slug
        if ($request->title !== $event->title) {
            $validated['slug'] = Str::slug($validated['title']) . '-' . time();
        }

        $event->update($validated);

        if (isset($validated['tiers']) && is_array($validated['tiers'])) {
            $tiersData = $validated['tiers'];
            $incomingTierIds = collect($tiersData)->pluck('id')->filter()->toArray();

            // Hapus tier lama yang tidak ada di request
            $event->tiers()->whereNotIn('id', $incomingTierIds)->delete();

            foreach ($tiersData as $tierData) {
                if (isset($tierData['id'])) {
                    // Update existing tier
                    $event->tiers()->where('id', $tierData['id'])->update([
                        'name' => $tierData['name'],
                        'description' => $tierData['description'] ?? null,
                        'price' => $tierData['price'],
                        'quota' => $tierData['quota']
                    ]);
                } else {
                    // Create new tier
                    $event->tiers()->create([
                        'name' => $tierData['name'],
                        'description' => $tierData['description'] ?? null,
                        'price' => $tierData['price'],
                        'quota' => $tierData['quota']
                    ]);
                }
            }
        }

        return response()->json([
            'message' => 'Event berhasil diperbarui.',
            'event'   => $event->load('category', 'tiers')
        ]);
    }

    /**
     * Hapus event.
     */
    public function destroy(Event $event)
    {
        if (auth()->user()->role === 'organizer' && $event->admin_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak: Anda bukan pemilik event ini.'], 403);
        }
        // Hapus poster dari storage
        if ($event->poster && Storage::disk('public')->exists($event->poster)) {
            Storage::disk('public')->delete($event->poster);
        }

        $event->delete();

        return response()->json(['message' => 'Event berhasil dihapus.']);
    }
}
