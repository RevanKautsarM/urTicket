<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Facades\Socialite;

class AuthController extends Controller
{
    /**
     * Admin login with email & password.
     */
    public function login(LoginRequest $request)
    {
        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        if (empty($user->password)) {
            return response()->json([
                'message' => 'Akun ini terdaftar melalui Google. Silakan gunakan Login dengan Google.',
            ], 403);
        }

        if (!Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        if ($user->is_active === false || $user->is_active === 0) {
            return response()->json([
                'message' => 'Akun Anda telah dinonaktifkan.',
            ], 403);
        }

        // Revoke all existing tokens to enforce single-session
        $user->tokens()->delete();
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login berhasil.',
            'user'    => $user,
            'token'   => $token,
        ], 200);
    }


    /**
     * Register a new User account.
     */
    public function register(\Illuminate\Http\Request $request)
    {
        $request->validate([
            'name'                  => 'required|string|max:255',
            'email'                 => 'required|email|unique:users,email',
            'password'              => 'required|string|min:8|confirmed',
        ]);

        $user = \App\Models\User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => \Illuminate\Support\Facades\Hash::make($request->password),
            'role'     => 'user',
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Registrasi berhasil.',
            'user'    => $user,
            'token'   => $token,
        ], 201);
    }

    /**
     * Register a new Admin account.
     */
    public function registerAdmin(\Illuminate\Http\Request $request)
    {
        if (!$request->user()?->isSuperAdmin()) {
            return response()->json(['message' => 'Hanya Super Admin yang dapat membuat akun Admin.'], 403);
        }
        $request->validate([
            'name'                  => 'required|string|max:255',
            'email'                 => 'required|email|unique:users,email',
            'password'              => 'required|string|min:8|confirmed',
            'nik'                   => 'required|string|size:16|unique:users,nik',
        ]);

        $admin = \App\Models\User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => \Illuminate\Support\Facades\Hash::make($request->password),
            'role'     => 'admin',
            'nik'      => $request->nik,
        ]);

        return response()->json([
            'message' => 'Akun admin berhasil dibuat.',
            'user'    => $admin,
        ], 201);
    }


    /**
     * Logout the authenticated user by revoking their current token.
     */
    public function logout()
    {
        auth()->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout berhasil.',
        ], 200);
    }

    /**
     * Get the authenticated user's profile.
     */
    public function me()
    {
        return response()->json([
            'user' => auth()->user(),
        ], 200);
    }

    /**
     * Login with Google OAuth (for Users).
     */
    public function googleLogin(\Illuminate\Http\Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
        ]);

        try {
            $googleUser = Socialite::driver('google')->stateless()->userFromToken($request->access_token);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Token Google tidak valid atau kedaluwarsa.'], 401);
        }

        $user = User::where('google_id', $googleUser->id)->orWhere('email', $googleUser->email)->first();

        if (!$user) {
            $user = User::create([
                'name'      => $googleUser->name,
                'email'     => $googleUser->email,
                'google_id' => $googleUser->id,
                'avatar'    => $googleUser->avatar,
                'role'      => 'user',
                'is_active' => true,
            ]);
        } else {
            if ($user->is_active === false || $user->is_active === 0) {
                return response()->json([
                    'message' => 'Akun Anda telah dinonaktifkan.',
                ], 403);
            }

            $updateData = ['google_id' => $googleUser->id];
            if (empty($user->avatar) && !empty($googleUser->avatar)) {
                $updateData['avatar'] = $googleUser->avatar;
            }
            $user->update($updateData);
        }

        $user->tokens()->delete();
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login Google berhasil.',
            'user'    => $user,
            'token'   => $token,
        ], 200);
    }
}
