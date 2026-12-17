<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;

/*
|--------------------------------------------------------------------------
| Public Routes (Tidak perlu login)
|--------------------------------------------------------------------------
*/
Route::get('/events', [\App\Http\Controllers\User\EventController::class, 'index']);
Route::get('/events/latest', [\App\Http\Controllers\User\EventController::class, 'latest']);
Route::get('/events/popular', [\App\Http\Controllers\User\EventController::class, 'popular']);
Route::get('/events/nearby', [\App\Http\Controllers\User\EventController::class, 'nearby']);
Route::get('/events/{slug}', [\App\Http\Controllers\User\EventController::class, 'show']);
Route::get('/events/{id}/seats', [\App\Http\Controllers\User\EventController::class, 'seats']);


Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']); // Admin login
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/google', [AuthController::class, 'googleLogin']); // User Google OAuth
    Route::post('/github', [AuthController::class, 'githubLogin']); // User GitHub OAuth
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::get('/me', [AuthController::class, 'me'])->middleware('auth:sanctum');
});

/*
|--------------------------------------------------------------------------
| Authenticated Routes (Wajib login via Sanctum token)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/orders', [\App\Http\Controllers\User\OrderController::class, 'store']);
    Route::get('/orders', [\App\Http\Controllers\User\OrderController::class, 'index']);
    Route::post('/seats/reserve', [\App\Http\Controllers\User\SeatReservationController::class, 'reserve']);
    Route::delete('/seats/reserve', [\App\Http\Controllers\User\SeatReservationController::class, 'release']);
    
    Route::get('/payment-methods', [\App\Http\Controllers\User\PaymentController::class, 'methods']);
    Route::post('/payments', [\App\Http\Controllers\User\PaymentController::class, 'store']);
    Route::post('/payments/confirm', [\App\Http\Controllers\User\PaymentController::class, 'confirm']);
    Route::get('/payments/{paymentId}/status', [\App\Http\Controllers\User\PaymentController::class, 'status']);
    Route::get('/tickets', [\App\Http\Controllers\User\TicketController::class, 'index']);
    Route::get('/tickets/{ticketNumber}/qr', [\App\Http\Controllers\User\TicketController::class, 'qr']);
    Route::post('/profile', [\App\Http\Controllers\User\ProfileController::class, 'update']);

    // Organizer Application (Customer -> Organizer)
    Route::get('/organizer-applications/me', [\App\Http\Controllers\User\OrganizerApplicationController::class, 'myApplication']);
    Route::post('/organizer-applications', [\App\Http\Controllers\User\OrganizerApplicationController::class, 'apply']);

    // Gate Scanner assignments & Check-in (authorization enforced in controller)
    Route::get('/scanner/assignments', [\App\Http\Controllers\Organizer\EventTeamController::class, 'myAssignments']);
    Route::post('/organizer/checkin', [\App\Http\Controllers\Admin\CheckInController::class, 'scan']);
    Route::post('/reset-demo', [\App\Http\Controllers\Admin\AnalyticsController::class, 'resetDemo']);

    /*
    |----------------------------------------------------------------------
    | Admin Routes (Wajib login + role admin)
    |----------------------------------------------------------------------
    */
    Route::middleware('role:organizer')->prefix('organizer')->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\Organizer\DashboardController::class, 'index']);
        Route::get('/team', [\App\Http\Controllers\Organizer\EventTeamController::class, 'index']);
        Route::post('/team/invite', [\App\Http\Controllers\Organizer\EventTeamController::class, 'invite']);
        Route::post('/team/{member}/revoke', [\App\Http\Controllers\Organizer\EventTeamController::class, 'revoke']);
    });

    Route::middleware('role:admin')->prefix('admin')->group(function () {
        
        Route::get('/analytics', [\App\Http\Controllers\Admin\AnalyticsController::class, 'index']);
        
        Route::get('/categories', [\App\Http\Controllers\Admin\CategoryController::class, 'index']);
        Route::post('/categories', [\App\Http\Controllers\Admin\CategoryController::class, 'store']);
        
        Route::apiResource('events', \App\Http\Controllers\Admin\EventController::class);

        Route::get('/users', [\App\Http\Controllers\Admin\UserController::class, 'index']);
        Route::post('/users/{user}/promote', [\App\Http\Controllers\Admin\UserController::class, 'promote']);
        Route::post('/users/{user}/demote', [\App\Http\Controllers\Admin\UserController::class, 'demote']);

        Route::get('/settings/commission', [\App\Http\Controllers\Admin\PlatformSettingController::class, 'index']);
        Route::put('/settings/commission', [\App\Http\Controllers\Admin\PlatformSettingController::class, 'update']);
        Route::post('/register-admin', [AuthController::class, 'registerAdmin']);

        // Organizer Verification & Audit Logs
        Route::get('/organizer-applications', [\App\Http\Controllers\Admin\SuperAdminController::class, 'organizerApplications']);
        Route::post('/organizer-applications/{application}/approve', [\App\Http\Controllers\Admin\SuperAdminController::class, 'approveOrganizer']);
        Route::post('/organizer-applications/{application}/reject', [\App\Http\Controllers\Admin\SuperAdminController::class, 'rejectOrganizer']);
        Route::get('/audit-logs', [\App\Http\Controllers\Admin\SuperAdminController::class, 'auditLogs']);
    });
});

