<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index()
    {
        $users = User::whereIn('role', ['user', 'organizer'])->get();
        return response()->json(['users' => $users]);
    }

    public function promote(User $user)
    {
        if ($user->role !== 'user') {
            return response()->json(['message' => 'Hanya role user yang bisa dipromosikan.'], 400);
        }

        $user->update(['role' => 'organizer', 'admin_id' => auth()->id()]);

        return response()->json([
            'message' => 'User berhasil dipromosikan menjadi koordinator.',
            'user' => $user
        ]);
    }

    public function demote(User $user)
    {
        if ($user->role !== 'organizer') {
            return response()->json(['message' => 'Hanya koordinator yang bisa diturunkan.'], 400);
        }

        $user->update(['role' => 'user']);

        return response()->json([
            'message' => 'Koordinator berhasil diturunkan menjadi user.',
            'user' => $user
        ]);
    }
}
