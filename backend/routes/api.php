<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;

/*
|--------------------------------------------------------------------------
| Public Routes (Tidak perlu login)
|--------------------------------------------------------------------------
*/
Route::get('/events', [\App\Http\Controllers\User\EventController::class, 'index']);
Route::get('/categories', [\App\Http\Controllers\Admin\CategoryController::class, 'index']);
Route::post('/midtrans/webhook', [\App\Http\Controllers\User\PaymentController::class, 'midtransWebhook']);
Route::get('/events/latest', [\App\Http\Controllers\User\EventController::class, 'latest']);
Route::get('/events/popular', [\App\Http\Controllers\User\EventController::class, 'popular']);
Route::get('/events/nearby', [\App\Http\Controllers\User\EventController::class, 'nearby']);
Route::get('/events/{slug}', [\App\Http\Controllers\User\EventController::class, 'show']);
Route::get('/events/{id}/seats', [\App\Http\Controllers\User\EventController::class, 'seats']);


Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']); // Admin login
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/google', [AuthController::class, 'googleLogin']); // User Google OAuth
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
    Route::post('/payments/midtrans/snap', [\App\Http\Controllers\User\PaymentController::class, 'createSnapToken']);
    Route::get('/payments/midtrans/status/{orderNumber}', [\App\Http\Controllers\User\PaymentController::class, 'checkMidtransStatus']);
    Route::get('/payments/{paymentId}/status', [\App\Http\Controllers\User\PaymentController::class, 'status']);
    Route::get('/tickets', [\App\Http\Controllers\User\TicketController::class, 'index']);
    Route::get('/tickets/{ticketNumber}/qr', [\App\Http\Controllers\User\TicketController::class, 'qr']);
    Route::post('/profile', [\App\Http\Controllers\User\ProfileController::class, 'update']);

    // Organizer Application (Customer -> Organizer)
    Route::get('/organizer-applications/me', [\App\Http\Controllers\User\OrganizerApplicationController::class, 'myApplication']);
    Route::post('/organizer-applications', [\App\Http\Controllers\User\OrganizerApplicationController::class, 'apply']);

    // Gate Scanner assignments & Check-in (authorization enforced in controller)
    Route::get('/scanner/assignments', [\App\Http\Controllers\Organizer\EventTeamController::class, 'myAssignments']);
    Route::post('/scanner/assignments/{member}/read', [\App\Http\Controllers\Organizer\EventTeamController::class, 'markAsRead']);
    Route::post('/scanner/assignments/{member}/accept', [\App\Http\Controllers\Organizer\EventTeamController::class, 'accept']);
    Route::post('/scanner/assignments/{member}/reject', [\App\Http\Controllers\Organizer\EventTeamController::class, 'reject']);
    Route::post('/organizer/checkin', [\App\Http\Controllers\Admin\CheckInController::class, 'scan']);

    /*
    |----------------------------------------------------------------------
    | Admin Routes (Wajib login + role admin)
    |----------------------------------------------------------------------
    */
    Route::middleware('role:organizer')->prefix('organizer')->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\Organizer\DashboardController::class, 'index']);
        Route::apiResource('events', \App\Http\Controllers\Admin\EventController::class);
        Route::get('/team', [\App\Http\Controllers\Organizer\EventTeamController::class, 'index']);
        Route::post('/team/lookup', [\App\Http\Controllers\Organizer\EventTeamController::class, 'lookupUser']);
        Route::post('/team/invite', [\App\Http\Controllers\Organizer\EventTeamController::class, 'invite']);
        Route::post('/team/{member}/revoke', [\App\Http\Controllers\Organizer\EventTeamController::class, 'revoke']);
    });

    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/analytics', [\App\Http\Controllers\Admin\AnalyticsController::class, 'index'])->middleware('permission:view_analytics');

        Route::get('/categories', [\App\Http\Controllers\Admin\CategoryController::class, 'index'])->middleware('permission:manage_categories');
        Route::post('/categories', [\App\Http\Controllers\Admin\CategoryController::class, 'store'])->middleware('permission:manage_categories');

        Route::apiResource('events', \App\Http\Controllers\Admin\EventController::class)->middleware('permission:manage_events');

        Route::get('/users', [\App\Http\Controllers\Admin\UserController::class, 'index'])->middleware('permission:manage_users');
        Route::post('/users/{user}/promote', [\App\Http\Controllers\Admin\UserController::class, 'promote'])->middleware('permission:manage_users');
        Route::post('/users/{user}/demote', [\App\Http\Controllers\Admin\UserController::class, 'demote'])->middleware('permission:manage_users');

        Route::get('/organizer-applications', [\App\Http\Controllers\Admin\SuperAdminController::class, 'organizerApplications'])->middleware('permission:verify_organizers');
        Route::post('/organizer-applications/{application}/approve', [\App\Http\Controllers\Admin\SuperAdminController::class, 'approveOrganizer'])->middleware('permission:verify_organizers');
        Route::post('/organizer-applications/{application}/reject', [\App\Http\Controllers\Admin\SuperAdminController::class, 'rejectOrganizer'])->middleware('permission:verify_organizers');
    });

    Route::middleware('role:super_admin')->prefix('super-admin')->group(function () {
        Route::post('/admins', [\App\Http\Controllers\Admin\SuperAdminController::class, 'createAdmin']);
        Route::put('/admins/{user}/permissions', [\App\Http\Controllers\Admin\SuperAdminController::class, 'updateAdminPermissions']);
        Route::post('/admins/{user}/toggle-status', [\App\Http\Controllers\Admin\SuperAdminController::class, 'toggleAdminStatus']);
        Route::get('/settings/commission', [\App\Http\Controllers\Admin\PlatformSettingController::class, 'index']);
        Route::put('/settings/commission', [\App\Http\Controllers\Admin\PlatformSettingController::class, 'update']);
        Route::get('/audit-logs', [\App\Http\Controllers\Admin\SuperAdminController::class, 'auditLogs']);
    });
});

