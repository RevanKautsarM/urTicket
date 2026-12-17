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

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        if ($user->role !== 'admin' && $user->role !== 'organizer') {
            return response()->json([
                'message' => 'Silakan gunakan Login with Google.',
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
            ]);
        } else {
            $user->update([
                'google_id' => $googleUser->id,
                'avatar'    => $googleUser->avatar,
            ]);
        }

        $user->tokens()->delete();
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login Google berhasil.',
            'user'    => $user,
            'token'   => $token,
        ], 200);
    }

    /**
     * Login with GitHub OAuth (for Users).
     */
    public function githubLogin(\Illuminate\Http\Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
        ]);

        if ($request->access_token === 'dummy_github_token') {
            // Mock GitHub User
            $githubUser = (object) [
                'id' => 'github_dummy_002',
                'name' => 'Siti Rahayu (GitHub Demo)',
                'email' => 'sitidemo@gmail.com',
                'avatar' => 'https://ui-avatars.com/api/?name=Siti+Rahayu&background=ec4899&color=fff&size=128',
            ];
        } else {
            try {
                $githubUser = Socialite::driver('github')->stateless()->userFromToken($request->access_token);
            } catch (\Exception $e) {
                return response()->json(['message' => 'Token GitHub tidak valid atau kedaluwarsa.'], 401);
            }
        }

        $user = User::where('github_id', $githubUser->id)->orWhere('email', $githubUser->email)->first();

        if (!$user) {
            $user = User::create([
                'name'      => $githubUser->name ?? $githubUser->nickname,
                'email'     => $githubUser->email,
                'github_id' => $githubUser->id,
                'avatar'    => $githubUser->avatar,
                'role'      => 'user',
            ]);
        } else {
            $user->update([
                'github_id' => $githubUser->id,
                'avatar'    => $githubUser->avatar,
            ]);
        }

        $user->tokens()->delete();
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login GitHub berhasil.',
            'user'    => $user,
            'token'   => $token,
        ], 200);
    }
}
