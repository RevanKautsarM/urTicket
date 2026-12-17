<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\OrganizerApplication;
use Illuminate\Http\Request;

class OrganizerApplicationController extends Controller
{
    public function myApplication()
    {
        $app = OrganizerApplication::where('user_id', auth()->id())->latest()->first();
        return response()->json(['application' => $app]);
    }

    public function apply(Request $request)
    {
        $user = auth()->user();
        if ($user->role === 'organizer') {
            return response()->json(['message' => 'Akun Anda sudah berstatus Organizer.'], 422);
        }

        $existingPending = OrganizerApplication::where('user_id', $user->id)
            ->where('status', 'pending')
            ->first();

        if ($existingPending) {
            return response()->json(['message' => 'Anda sudah memiliki permohonan Organizer yang sedang diproses.'], 422);
        }

        $validated = $request->validate([
            'brand_name'  => 'required|string|max:255',
            'pic_name'    => 'required|string|max:255',
            'phone'       => 'required|string|max:30',
            'description' => 'nullable|string|max:1000',
        ]);

        $application = OrganizerApplication::create([
            'user_id'     => $user->id,
            'brand_name'  => $validated['brand_name'],
            'pic_name'    => $validated['pic_name'],
            'phone'       => $validated['phone'],
            'description' => $validated['description'] ?? null,
            'status'      => 'pending',
        ]);

        AuditLog::record($user->id, 'organizer_application_submitted', OrganizerApplication::class, $application->id);

        return response()->json([
            'message'     => 'Permohonan Organizer berhasil dikirim dan menunggu verifikasi Admin.',
            'application' => $application,
        ], 201);
    }
}
