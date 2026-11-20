<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PropertyController;
use App\Http\Controllers\Api\CarController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DashboardHubController;
use App\Http\Controllers\Api\DriverMessageController;
use App\Http\Controllers\Api\FleetMessageController;
use App\Http\Controllers\Api\ImmoDashboardController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\TravelerDashboardController;
use App\Http\Controllers\Api\HomeController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\TransferController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminCriticalController;
use App\Http\Controllers\Api\ClientDashboardController;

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
// Statistiques publiques de la plateforme Tiki
// ==========================================
Route::get('/public/platform-stats', [HomeController::class, 'getPlatformStats']);
Route::get('/public/cars-stats', [CarController::class, 'getCarsStats']);
Route::get('/public/transfer-stats', [TransferController::class, 'stats']);

// ==========================================
// 1. Authentification
// ==========================================
Route::post('/login', [AuthController::class, 'login'])->name('login');
Route::post('/register', [AuthController::class, 'register']);
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
Route::get('/me', [AuthController::class, 'me']);
Route::get('/auth/me', [AuthController::class, 'me']);
Route::post('/auth/switch-role', [AuthController::class, 'switchRole']);
Route::post('/switch-role', [AuthController::class, 'switchRole']);

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/switch-role', [AuthController::class, 'switchRole']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/switch-role', [AuthController::class, 'switchRole']);
    });
});

// ==========================================
// 2. Hébergements (Properties)
// ==========================================
Route::prefix('properties')->group(function () {
    Route::get('/', [PropertyController::class, 'index']);
    Route::get('/cities-count', [PropertyController::class, 'citiesCount']);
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
    Route::post('/', [ReviewController::class, 'store']);
});
Route::post('/reviews', [ReviewController::class, 'store']);

// ==========================================
// 5. Conciergerie & Transferts
// ==========================================
Route::get('/services', [ServiceController::class, 'index']);
Route::get('/transfers', [TransferController::class, 'index']);
Route::post('/transfers', [TransferController::class, 'store']);

// ==========================================
// 6. Réservations (Bookings)
// ==========================================
Route::prefix('bookings')->group(function () {
    Route::get('/', [BookingController::class, 'index']);
    Route::post('/', [BookingController::class, 'store']);
    Route::post('/check-availability', [BookingController::class, 'checkAvailability']);
    Route::get('/{reference}/contract', [BookingController::class, 'contractHtml']);
    Route::post('/{reference}/accept', [BookingController::class, 'acceptBooking']);
    Route::post('/{reference}/reject', [BookingController::class, 'rejectBooking']);
    Route::post('/{reference}/pay', [BookingController::class, 'payBooking']);
    Route::post('/{reference}/cancel', [BookingController::class, 'cancelBooking']);
    Route::post('/{reference}/dispute', [BookingController::class, 'disputeBooking']);
    Route::post('/{reference}/payout', [BookingController::class, 'payoutBooking']);
    Route::match(['patch', 'post', 'put'], '/{reference}/status', [BookingController::class, 'updateStatus']);
    Route::get('/{reference}', [BookingController::class, 'show']);
});
Route::post('/car-bookings', [BookingController::class, 'storeCarBooking']);
Route::post('/bookings/check-availability', [BookingController::class, 'checkAvailability']);
Route::get('/bookings/{reference}/contract', [BookingController::class, 'contractHtml']);

// ==========================================
// Téléchargement d'images (Uploads réels)
// ==========================================
Route::post('/contact', [ContactController::class, 'submit']);
Route::post('/upload', [UploadController::class, 'store']);

// ==========================================
// 7. Tableau de bord (Dashboard)
// ==========================================
Route::prefix('dashboard')->group(function () {
    Route::get('/metrics', [DashboardController::class, 'metrics']);
    Route::get('/reservations', [DashboardController::class, 'reservations']);
    Route::get('/sidebar', [DashboardController::class, 'sidebar']);
    Route::get('/top-performers', [DashboardController::class, 'topPerformers']);
    Route::get('/admin', [DashboardController::class, 'adminDashboard']);
    Route::get('/admin/users', [DashboardController::class, 'adminUsers']);
    Route::get('/user', [TravelerDashboardController::class, 'index']);
    Route::get('/traveler', [TravelerDashboardController::class, 'index']);
    Route::get('/auto', [DashboardController::class, 'autoDashboard']);
    Route::get('/auto/schedule', [DashboardController::class, 'shuttleSchedule']);
    Route::get('/auto/finances', [DashboardController::class, 'autoFinances']);
    Route::get('/finances', [DashboardController::class, 'autoFinances']);
    Route::get('/auto/reviews', [ReviewController::class, 'autoReviews']);
    Route::get('/dashboard/auto/reviews', [ReviewController::class, 'autoReviews']);
    Route::get('/auto/stats', [DashboardController::class, 'autoStatistics']);
    Route::get('/auto/statistics', [DashboardController::class, 'autoStatistics']);
    Route::get('/dashboard/auto/stats', [DashboardController::class, 'autoStatistics']);
    Route::get('/dashboard/auto/statistics', [DashboardController::class, 'autoStatistics']);
    Route::get('/recent-bookings', [DashboardController::class, 'recentBookings']);

    // Tableau de bord Immobilier (Immo Dashboard)
    Route::get('/immo', [ImmoDashboardController::class, 'dashboard']);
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
    Route::get('/immo/reviews', [ReviewController::class, 'immoReviews']);
    Route::get('/dashboard/immo/reviews', [ReviewController::class, 'immoReviews']);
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
Route::get('/messages/conversations/{id}', [MessageController::class, 'showConversation']);
Route::post('/messages/conversations/{id}', [MessageController::class, 'storeConversationMessage']);
Route::get('/messages/{contactId}', [MessageController::class, 'show']);
Route::get('/host/messages', [MessageController::class, 'hostMessages']);
Route::get('/immo/messages', [MessageController::class, 'hostMessages']);
Route::post('/messages', [MessageController::class, 'store']);
Route::post('/messages/send', [MessageController::class, 'store']);

Route::get('/fleet/messages', [FleetMessageController::class, 'index']);
Route::get('/auto/messages', [FleetMessageController::class, 'index']);
Route::get('/fleet/conversations', [FleetMessageController::class, 'conversations']);
Route::get('/auto/conversations', [FleetMessageController::class, 'conversations']);
Route::post('/fleet/messages', [FleetMessageController::class, 'store']);
Route::post('/auto/messages', [FleetMessageController::class, 'store']);

// ==========================================
// Espace Voyageur, Auto, Immo & Admin Dashboards directs (V1.1)
// ==========================================
Route::get('/client/dashboard', [ClientDashboardController::class, 'dashboard']);
Route::get('/client/bookings', [ClientDashboardController::class, 'bookings']);
Route::get('/host/immo/dashboard', [DashboardHubController::class, 'hostImmoDashboard']);
Route::get('/host/auto/dashboard', [DashboardHubController::class, 'hostAutoDashboard']);
Route::get('/host/mixte/dashboard', [DashboardHubController::class, 'hostMixteDashboard']);
Route::get('/admin/dashboard', [AdminDashboardController::class, 'dashboard']);
Route::get('/dashboard/admin', [AdminDashboardController::class, 'dashboard']);

Route::post('/host/bookings/{id}/accept', [BookingController::class, 'acceptBooking']);
Route::post('/host/bookings/{id}/reject', [BookingController::class, 'rejectBooking']);
Route::post('/host/bookings/{id}/cancel', [BookingController::class, 'cancelBooking']);
Route::post('/host/bookings', [BookingController::class, 'storeHostManualBooking']);
Route::post('/properties/{id}/toggle-status', [DashboardHubController::class, 'togglePropertyStatus']);
Route::post('/cars/{id}/toggle-status', [DashboardHubController::class, 'toggleCarStatus']);
Route::post('/admin/listings/{id}/approve', [AdminDashboardController::class, 'approveListing']);
Route::post('/admin/listings/{id}/reject', [AdminDashboardController::class, 'rejectListing']);
Route::post('/admin/listings/{id}/suspend', [AdminDashboardController::class, 'suspendListing']);
Route::post('/admin/listings/{id}/moderate', [AdminDashboardController::class, 'moderateListing']);
Route::match(['post', 'put', 'patch'], '/admin/listings/{id}/update', [AdminDashboardController::class, 'updateListing']);
Route::match(['post', 'put', 'patch'], '/admin/listings/{id}', [AdminDashboardController::class, 'updateListing']);
Route::post('/admin/kyc/{id}/approve', [AdminDashboardController::class, 'approveKyc']);
Route::post('/admin/kyc/{id}/verify', [AdminDashboardController::class, 'approveKyc']);
Route::post('/admin/kyc/{id}/reject', [AdminDashboardController::class, 'rejectKyc']);
Route::post('/admin/disputes/{id}/resolve', [AdminDashboardController::class, 'resolveDispute']);
Route::post('/admin/payouts/{id}/execute', [AdminDashboardController::class, 'executePayout']);
Route::post('/admin/users/{id}/toggle-status', [AdminDashboardController::class, 'toggleUserStatus']);
Route::post('/admin/users/{id}/update-role', [AdminDashboardController::class, 'updateUserRole']);
Route::get('/admin/export', [AdminDashboardController::class, 'exportReport']);
Route::get('/admin/reports', [AdminDashboardController::class, 'getReports']);
Route::post('/admin/reports/{id}/resolve', [AdminDashboardController::class, 'resolveReport']);
Route::post('/admin/content-reports/{id}/moderate', [AdminDashboardController::class, 'moderateContentReport']);
Route::post('/admin/content-reports/{id}/resolve', [AdminDashboardController::class, 'moderateContentReport']);
Route::match(['post', 'put'], '/admin/reports/{id}/moderate', [AdminDashboardController::class, 'moderateContentReport']);
Route::get('/admin/settings', [AdminDashboardController::class, 'getSettings']);
Route::match(['post', 'put'], '/admin/settings', [AdminDashboardController::class, 'updateSettings']);

// Fonctions Critiques Super-Admin
Route::post('/admin/critical/force-escrow', [AdminCriticalController::class, 'forceEscrow']);
Route::post('/admin/critical/ban-account', [AdminCriticalController::class, 'banAccount']);
Route::post('/admin/critical/revoke-certification', [AdminCriticalController::class, 'revokeCertification']);
Route::post('/admin/critical/toggle-maintenance', [AdminCriticalController::class, 'toggleMaintenance']);
Route::post('/admin/critical/seal-audit', [AdminCriticalController::class, 'sealAudit']);

// Modules Clients & Voyageurs V1.1
Route::get('/client/dashboard', [ClientDashboardController::class, 'dashboard']);
Route::get('/client/bookings', [ClientDashboardController::class, 'bookings']);
Route::get('/client/favorites', [FavoriteController::class, 'index']);
Route::post('/client/favorites/toggle', [FavoriteController::class, 'toggle']);
Route::get('/client/payments', [DashboardHubController::class, 'clientPayments']);
Route::get('/user/documents', [DashboardHubController::class, 'userDocuments']);
Route::post('/user/documents', [DashboardHubController::class, 'uploadUserDocument']);
Route::match(['put', 'post'], '/user/profile', [DashboardHubController::class, 'updateProfile']);
Route::post('/client/bookings/{id}/cancel', [BookingController::class, 'cancelBooking']);

// Modules Hôte Immobilier V1.1
Route::get('/host/immo/calendar', [DashboardHubController::class, 'getImmoCalendar']);
Route::post('/host/immo/calendar', [DashboardHubController::class, 'saveImmoCalendar']);
Route::get('/host/immo/interventions', [DashboardHubController::class, 'getInterventions']);
Route::post('/host/immo/interventions', [DashboardHubController::class, 'saveIntervention']);
Route::get('/host/immo/crm', [DashboardHubController::class, 'getImmoCrm']);
Route::post('/host/immo/crm', [DashboardHubController::class, 'saveImmoCrm']);

// Modules Avancés Hôte Immobilier V1.2
Route::get('/host/immo/properties', [DashboardHubController::class, 'getHostProperties']);
Route::post('/host/immo/properties', [DashboardHubController::class, 'createHostProperty']);
Route::match(['put', 'patch', 'post'], '/host/immo/properties/{id}', [DashboardHubController::class, 'updateHostProperty']);
Route::delete('/host/immo/properties/{id}', [DashboardHubController::class, 'deleteHostProperty']);
Route::match(['patch', 'post'], '/host/immo/properties/{id}/toggle-status', [DashboardHubController::class, 'togglePropertyStatus']);
Route::post('/host/immo/calendar/block', [DashboardHubController::class, 'saveImmoCalendar']);
Route::post('/host/immo/price-rules', [DashboardHubController::class, 'savePriceRules']);
Route::get('/host/immo/bookings', [DashboardHubController::class, 'getHostBookings']);
Route::get('/host/immo/finances', [DashboardHubController::class, 'getHostFinances']);
Route::match(['patch', 'post'], '/host/immo/interventions/{id}/status', [DashboardHubController::class, 'toggleInterventionStatus']);
Route::get('/host/profile', [DashboardHubController::class, 'getHostProfile']);
Route::match(['put', 'post'], '/host/profile', [DashboardHubController::class, 'updateHostProfile']);


// Modules Loueur Automobile V1.1
Route::get('/host/auto/handovers', [DashboardHubController::class, 'getAutoHandovers']);
Route::post('/host/auto/handovers', [DashboardHubController::class, 'saveAutoHandover']);
Route::get('/host/auto/inspections', [DashboardHubController::class, 'getAutoInspections']);
Route::post('/host/auto/inspections', [DashboardHubController::class, 'saveAutoInspection']);
Route::get('/host/auto/vehicles', [DashboardHubController::class, 'getAutoVehicles']);
Route::post('/host/auto/vehicles', [DashboardHubController::class, 'createAutoVehicle']);
Route::match(['put', 'patch', 'post'], '/host/auto/vehicles/{id}', [DashboardHubController::class, 'updateAutoVehicle']);
Route::delete('/host/auto/vehicles/{id}', [DashboardHubController::class, 'deleteAutoVehicle']);
Route::match(['patch', 'post'], '/host/auto/vehicles/{id}/status', [DashboardHubController::class, 'toggleAutoVehicleStatus']);
Route::get('/host/auto/calendar', [DashboardHubController::class, 'getAutoCalendar']);
Route::post('/host/auto/calendar', [DashboardHubController::class, 'saveAutoCalendar']);
Route::post('/host/auto/calendar/block', [DashboardHubController::class, 'saveAutoCalendar']);
Route::get('/host/auto/hubs', [DashboardHubController::class, 'getAutoHubs']);
Route::post('/host/auto/hubs', [DashboardHubController::class, 'saveAutoHubs']);
Route::get('/host/auto/pricing', [DashboardHubController::class, 'getAutoPricing']);
Route::match(['post', 'put'], '/host/auto/pricing', [DashboardHubController::class, 'saveAutoPricing']);
Route::get('/host/auto/cars/{id}/pricing', [DashboardHubController::class, 'getAutoPricing']);
Route::match(['put', 'patch', 'post'], '/host/auto/cars/{id}/pricing', [DashboardHubController::class, 'saveAutoPricing']);
Route::get('/host/auto/policies', [DashboardHubController::class, 'getAutoPolicies']);
Route::post('/host/auto/policies', [DashboardHubController::class, 'saveAutoPolicies']);
Route::get('/host/auto/documents', [DashboardHubController::class, 'getAutoDocuments']);
Route::post('/host/auto/documents', [DashboardHubController::class, 'saveAutoDocument']);
Route::get('/host/auto/bookings', [DashboardHubController::class, 'getAutoBookings']);
Route::post('/host/auto/bookings', [BookingController::class, 'storeHostManualBooking']);
Route::post('/host/auto/bookings/{id}/accept', [BookingController::class, 'acceptBooking']);
Route::post('/host/auto/bookings/{id}/reject', [BookingController::class, 'rejectBooking']);
Route::post('/host/auto/bookings/{id}/cancel', [BookingController::class, 'cancelBooking']);
Route::get('/host/auto/crm', [DashboardHubController::class, 'getAutoCrm']);
Route::post('/host/auto/crm', [DashboardHubController::class, 'saveAutoCrm']);
Route::get('/host/auto/settings', [DashboardHubController::class, 'getAutoSettings']);
Route::post('/host/auto/settings', [DashboardHubController::class, 'saveAutoSettings']);

Route::get('/messages', [MessageController::class, 'conversations']);

Route::get('/favorites/check', [FavoriteController::class, 'check']);
Route::get('/favorites', [FavoriteController::class, 'index']);
Route::post('/favorites/toggle', [FavoriteController::class, 'toggle']);
Route::get('/traveler/dashboard', [TravelerDashboardController::class, 'index']);
Route::get('/immo/dashboard', [ImmoDashboardController::class, 'dashboard']);
Route::get('/auto/dashboard', [DashboardController::class, 'autoDashboard']);
Route::get('/auto/cars', [CarController::class, 'myCars']);
Route::post('/auto/cars', [CarController::class, 'store']);
Route::get('/admin/users', [DashboardController::class, 'adminUsers']);
Route::post('/admin/properties/{id}/approve', [DashboardController::class, 'approveProperty']);
Route::post('/admin/properties/{id}/reject', [DashboardController::class, 'rejectProperty']);
Route::get('/immo/my-properties', [PropertyController::class, 'myProperties']);

// ==========================================
// 8. Messagerie Chauffeurs & Routes Protégées Sanctum
// ==========================================
Route::middleware('auth:sanctum')->group(function () {
    // Favoris & Espace Client protégés par Sanctum
    Route::get('/client/dashboard', [ClientDashboardController::class, 'dashboard']);
    Route::get('/client/bookings', [ClientDashboardController::class, 'bookings']);
    Route::get('/client/favorites', [FavoriteController::class, 'index']);
    Route::post('/client/favorites/toggle', [FavoriteController::class, 'toggle']);
    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites/toggle', [FavoriteController::class, 'toggle']);
    Route::get('/favorites/check', [FavoriteController::class, 'check']);

    // Messagerie protégée par Sanctum
    Route::get('/messages/conversations', [MessageController::class, 'conversations']);
    Route::get('/messages/conversations/{id}', [MessageController::class, 'showConversation']);
    Route::post('/messages/conversations/{id}', [MessageController::class, 'storeConversationMessage']);

    // Transferts aéroport
    Route::get('/transfers', [TransferController::class, 'index']);

    Route::get('/traveler/dashboard', [TravelerDashboardController::class, 'index']);
    Route::get('/immo/dashboard', [ImmoDashboardController::class, 'dashboard']);
    Route::get('/auto/dashboard', [DashboardController::class, 'autoDashboard']);
    Route::get('/auto/cars', [CarController::class, 'myCars']);
    Route::post('/auto/cars', [CarController::class, 'store']);
    Route::get('/auto/reviews', [ReviewController::class, 'autoReviews']);
    Route::get('/dashboard/auto/reviews', [ReviewController::class, 'autoReviews']);
    Route::get('/auto/stats', [DashboardController::class, 'autoStatistics']);
    Route::get('/auto/statistics', [DashboardController::class, 'autoStatistics']);
    Route::get('/dashboard/auto/stats', [DashboardController::class, 'autoStatistics']);
    Route::get('/dashboard/auto/statistics', [DashboardController::class, 'autoStatistics']);
    Route::get('/admin/users', [DashboardController::class, 'adminUsers']);
    Route::post('/admin/properties/{id}/approve', [DashboardController::class, 'approveProperty']);
    Route::post('/admin/properties/{id}/reject', [DashboardController::class, 'rejectProperty']);
    Route::get('/dashboard/auto/settings', [DashboardController::class, 'getAutoSettings']);
    Route::match(['put', 'post'], '/dashboard/auto/settings', [DashboardController::class, 'updateAutoSettings']);

    // Gestion Immobilière Sanctum (ImmoDashboardController & PropertyController)
    Route::get('/immo/my-properties', [PropertyController::class, 'myProperties']);
    Route::get('/dashboard/immo', [ImmoDashboardController::class, 'dashboard']);
    Route::get('/dashboard/immo/recent-bookings', [ImmoDashboardController::class, 'recentBookings']);
    Route::get('/dashboard/immo/top-properties', [ImmoDashboardController::class, 'topProperties']);
    Route::get('/dashboard/immo/export', [ImmoDashboardController::class, 'exportReport']);
    Route::get('/immo/finances', [ImmoDashboardController::class, 'finances']);
    Route::get('/immo/finances/fiscal-report', [ImmoDashboardController::class, 'fiscalReport']);
    Route::get('/immo/finances/attestation', [ImmoDashboardController::class, 'attestation']);
    Route::get('/dashboard/immo/finances', [ImmoDashboardController::class, 'finances']);
    Route::get('/dashboard/immo/finances/fiscal-report', [ImmoDashboardController::class, 'fiscalReport']);
    Route::get('/dashboard/immo/finances/attestation', [ImmoDashboardController::class, 'attestation']);
    Route::get('/immo/reviews', [ReviewController::class, 'immoReviews']);
    Route::get('/dashboard/immo/reviews', [ReviewController::class, 'immoReviews']);
    Route::get('/immo/stats', [ImmoDashboardController::class, 'stats']);
    Route::get('/immo/statistics', [ImmoDashboardController::class, 'stats']);
    Route::get('/dashboard/immo/statistics', [ImmoDashboardController::class, 'stats']);
    Route::get('/dashboard/immo/stats', [ImmoDashboardController::class, 'stats']);
    Route::post('/properties', [PropertyController::class, 'store']);

    // Messagerie inter-utilisateurs gérée de façon hybride (Sanctum + Headers d'authentification)
    Route::get('/driver-messages/conversations', [DriverMessageController::class, 'conversations']);
    Route::get('/driver-messages/thread', [DriverMessageController::class, 'thread']);
    Route::get('/driver-messages/unread-count', [DriverMessageController::class, 'unreadCount']);
    Route::get('/driver-messages', [DriverMessageController::class, 'index']);
    Route::post('/driver-messages', [DriverMessageController::class, 'store']);

    // Messagerie Flotte & Coordination Chauffeurs isolée par agence
    Route::get('/fleet/messages', [FleetMessageController::class, 'index']);
    Route::get('/auto/messages', [FleetMessageController::class, 'index']);
    Route::get('/fleet/conversations', [FleetMessageController::class, 'conversations']);
    Route::get('/auto/conversations', [FleetMessageController::class, 'conversations']);
    Route::post('/fleet/messages', [FleetMessageController::class, 'store']);
    Route::post('/auto/messages', [FleetMessageController::class, 'store']);
});
