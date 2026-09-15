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
     * Tampilkan semua event untuk admin.
     */
    public function index()
    {
        $events = Event::with('category', 'tiers')->latest()->get();
        return response()->json(['events' => $events]);
    }

    /**
     * Simpan event baru.
     */
    public function store(EventRequest $request)
    {
        $validated = $request->validated();
        
        // Handle upload poster
        if ($request->hasFile('poster')) {
            $path = $request->file('poster')->store('posters', 'public');
            $validated['poster'] = $path;
        }

        // Generate slug unik dari title
        $validated['slug'] = Str::slug($validated['title']) . '-' . time();

        $event = Event::create($validated);

        if ($request->has('tiers') && $request->tiers) {
            $tiers = json_decode($request->tiers, true);
            if (is_array($tiers)) {
                foreach ($tiers as $tierData) {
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
            'message' => 'Event berhasil dibuat.',
            'event'   => $event->load('category', 'tiers')
        ], 201);
    }

    /**
     * Tampilkan detail satu event.
     */
    public function show(Event $event)
    {
        return response()->json(['event' => $event->load('category', 'tiers')]);
    }

    /**
     * Update event yang sudah ada.
     */
    public function update(EventRequest $request, Event $event)
    {
        $validated = $request->validated();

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

        if ($request->has('tiers') && $request->tiers) {
            $tiersData = json_decode($request->tiers, true);
            if (is_array($tiersData)) {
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
        // Hapus poster dari storage
        if ($event->poster && Storage::disk('public')->exists($event->poster)) {
            Storage::disk('public')->delete($event->poster);
        }

        $event->delete();

        return response()->json(['message' => 'Event berhasil dihapus.']);
    }
}
