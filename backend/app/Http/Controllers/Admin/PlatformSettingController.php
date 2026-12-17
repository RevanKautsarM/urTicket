<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use Illuminate\Http\Request;

class PlatformSettingController extends Controller
{
    public function index()
    {
        $commissionPercentage = (float) PlatformSetting::getValue('commission_percentage', 0);

        return response()->json([
            'commission_percentage' => $commissionPercentage,
        ]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'commission_percentage' => 'required|numeric|min:0|max:100',
        ]);

        PlatformSetting::setValue('commission_percentage', $validated['commission_percentage']);

        return response()->json([
            'message'               => 'Persentase komisi platform berhasil diperbarui.',
            'commission_percentage' => (float) $validated['commission_percentage'],
        ]);
    }
}
