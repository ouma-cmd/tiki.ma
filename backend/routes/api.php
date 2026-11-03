<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PropertyController;
use App\Http\Controllers\Api\CarController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DriverMessageController;
use App\Http\Controllers\Api\ImmoDashboardController;
use App\Http\Controllers\Api\MessageController;

/*
|--------------------------------------------------------------------------
| API Routes — Tiki.ma
|--------------------------------------------------------------------------
|
| Toutes les routes ci-dessous sont préfixées par `/api`
| et sont consommées directement par `frontend/src/services/api.js`.
|
*/

// ==========================================
// 1. Authentification
// ==========================================
Route::post('/login', [AuthController::class, 'login'])->name('login');
Route::post('/register', [AuthController::class, 'register']);

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// ==========================================
// 2. Hébergements (Properties)
// ==========================================
Route::prefix('properties')->group(function () {
    Route::get('/', [PropertyController::class, 'index']);
    Route::post('/', [PropertyController::class, 'store']);
    Route::get('/{id}', [PropertyController::class, 'show']);
    Route::put('/{id}', [PropertyController::class, 'update']);
    Route::delete('/{id}', [PropertyController::class, 'destroy']);
    Route::get('/{id}/reviews', [PropertyController::class, 'reviews']);
    Route::get('/{id}/calendar', [PropertyController::class, 'calendar']);
});

// ==========================================
// 3. Flotte Automobile (Cars)
// ==========================================
Route::prefix('cars')->group(function () {
    Route::get('/categories', [CarController::class, 'categories']);
    Route::get('/', [CarController::class, 'index']);
    Route::post('/', [CarController::class, 'store']);
    Route::get('/{id}', [CarController::class, 'show']);
    Route::put('/{id}', [CarController::class, 'update']);
    Route::delete('/{id}', [CarController::class, 'destroy']);
    Route::get('/{id}/reviews', [CarController::class, 'reviews']);
});

// ==========================================
// 4. Avis & Témoignages
// ==========================================
Route::prefix('reviews')->group(function () {
    Route::get('/testimonials', [ReviewController::class, 'testimonials']);
});

// ==========================================
// 5. Conciergerie & Transferts
// ==========================================
Route::get('/services', [ServiceController::class, 'index']);
Route::post('/transfers', [ServiceController::class, 'bookTransfer']);

// ==========================================
// 6. Réservations (Bookings)
// ==========================================
Route::prefix('bookings')->group(function () {
    Route::get('/', [BookingController::class, 'index']);
    Route::post('/', [BookingController::class, 'store']);
    Route::match(['patch', 'post', 'put'], '/{reference}/status', [BookingController::class, 'updateStatus']);
    Route::get('/{reference}', [BookingController::class, 'show']);
});

// ==========================================
// 7. Tableau de bord (Dashboard)
// ==========================================
Route::prefix('dashboard')->group(function () {
    Route::get('/metrics', [DashboardController::class, 'metrics']);
    Route::get('/reservations', [DashboardController::class, 'reservations']);
    Route::get('/sidebar', [DashboardController::class, 'sidebar']);
    Route::get('/top-performers', [DashboardController::class, 'topPerformers']);
    Route::get('/admin', [DashboardController::class, 'adminStats']);
    Route::get('/user', [DashboardController::class, 'userStats']);
    Route::get('/auto', [DashboardController::class, 'autoStats']);
    Route::get('/auto/schedule', [DashboardController::class, 'shuttleSchedule']);
    Route::get('/auto/finances', [DashboardController::class, 'autoFinances']);
    Route::get('/finances', [DashboardController::class, 'autoFinances']);
    Route::get('/auto/reviews', [DashboardController::class, 'autoReviews']);
    Route::get('/auto/statistics', [DashboardController::class, 'autoStatistics']);
    Route::get('/recent-bookings', [DashboardController::class, 'recentBookings']);

    // Tableau de bord Immobilier (Immo Dashboard)
    Route::get('/immo', [ImmoDashboardController::class, 'overview']);
    Route::get('/immo/recent-bookings', [ImmoDashboardController::class, 'recentBookings']);
    Route::get('/immo/top-properties', [ImmoDashboardController::class, 'topProperties']);
    Route::get('/immo/export', [ImmoDashboardController::class, 'exportReport']);
    Route::get('/immo/reservations', [DashboardController::class, 'immoReservations']);
    Route::match(['post', 'put', 'patch'], '/immo/reservations/{id}/status', [DashboardController::class, 'updateImmoReservationStatus']);
    Route::get('/immo/finances', [ImmoDashboardController::class, 'finances']);
    Route::get('/immo/finances/fiscal-report', [ImmoDashboardController::class, 'fiscalReport']);
    Route::get('/immo/finances/attestation', [ImmoDashboardController::class, 'attestation']);
    Route::get('/dashboard/immo/finances', [ImmoDashboardController::class, 'finances']);
    Route::get('/dashboard/immo/finances/fiscal-report', [ImmoDashboardController::class, 'fiscalReport']);
    Route::get('/dashboard/immo/finances/attestation', [ImmoDashboardController::class, 'attestation']);
    Route::get('/immo/reviews', [DashboardController::class, 'immoReviews']);
    Route::get('/immo/stats', [ImmoDashboardController::class, 'stats']);
    Route::get('/immo/statistics', [ImmoDashboardController::class, 'stats']);
    Route::get('/dashboard/immo/statistics', [ImmoDashboardController::class, 'stats']);
    Route::get('/dashboard/immo/stats', [ImmoDashboardController::class, 'stats']);
    Route::get('/immo/settings', [DashboardController::class, 'getImmoSettings']);
    Route::match(['put', 'post'], '/immo/settings', [DashboardController::class, 'updateImmoSettings']);
});

// ==========================================
// Messagerie Voyageurs Immobilier (Hybride / Sanctum & Direct)
// ==========================================
Route::get('/messages/conversations', [MessageController::class, 'conversations']);
Route::get('/messages/{userId}', [MessageController::class, 'show']);
Route::post('/messages/send', [MessageController::class, 'send']);

// ==========================================
// 8. Messagerie Chauffeurs & Routes Protégées Sanctum
// ==========================================
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/dashboard/auto/settings', [DashboardController::class, 'getAutoSettings']);
    Route::match(['put', 'post'], '/dashboard/auto/settings', [DashboardController::class, 'updateAutoSettings']);

    // Gestion Immobilière Sanctum (ImmoDashboardController)
    Route::get('/dashboard/immo', [ImmoDashboardController::class, 'overview']);
    Route::get('/dashboard/immo/recent-bookings', [ImmoDashboardController::class, 'recentBookings']);
    Route::get('/dashboard/immo/top-properties', [ImmoDashboardController::class, 'topProperties']);
    Route::get('/dashboard/immo/export', [ImmoDashboardController::class, 'exportReport']);
    Route::get('/immo/finances', [ImmoDashboardController::class, 'finances']);
    Route::get('/immo/finances/fiscal-report', [ImmoDashboardController::class, 'fiscalReport']);
    Route::get('/immo/finances/attestation', [ImmoDashboardController::class, 'attestation']);
    Route::get('/dashboard/immo/finances', [ImmoDashboardController::class, 'finances']);
    Route::get('/dashboard/immo/finances/fiscal-report', [ImmoDashboardController::class, 'fiscalReport']);
    Route::get('/dashboard/immo/finances/attestation', [ImmoDashboardController::class, 'attestation']);
    Route::get('/immo/stats', [ImmoDashboardController::class, 'stats']);
    Route::get('/immo/statistics', [ImmoDashboardController::class, 'stats']);
    Route::get('/dashboard/immo/statistics', [ImmoDashboardController::class, 'stats']);
    Route::get('/dashboard/immo/stats', [ImmoDashboardController::class, 'stats']);
    Route::post('/properties', [PropertyController::class, 'store']);

    Route::get('/driver-messages/conversations', [DriverMessageController::class, 'conversations']);
    Route::get('/driver-messages/thread', [DriverMessageController::class, 'thread']);
    Route::get('/driver-messages/unread-count', [DriverMessageController::class, 'unreadCount']);
    Route::get('/driver-messages', [DriverMessageController::class, 'index']);
    Route::post('/driver-messages', [DriverMessageController::class, 'store']);
});
