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
use App\Http\Controllers\Api\AdminModerationController;
use App\Http\Controllers\Api\AdminKycController;
use App\Http\Controllers\Api\AdminBookingController;
use App\Http\Controllers\Api\AdminFinanceController;
use App\Http\Controllers\Api\AdminAuditController;
use App\Http\Controllers\Api\AdminSettingsController;
use App\Http\Controllers\Api\HostDashboardController;
use App\Http\Controllers\Api\HostPropertyController;
use App\Http\Controllers\Api\HostCalendarController;
use App\Http\Controllers\Api\HostPricingController;
use App\Http\Controllers\Api\HostPropertyPhotoController;
use App\Http\Controllers\Api\HostFinanceController;
use App\Http\Controllers\Api\HostInterventionController;
use App\Http\Controllers\Api\HostMessageController;
use App\Http\Controllers\Api\HostSettingsController;
use App\Http\Controllers\Api\HostCrmController;
use App\Http\Controllers\Api\FleetPricingController;
use App\Http\Controllers\Api\FleetConditionsController;
use App\Http\Controllers\Api\FleetDocumentController;
use App\Http\Controllers\Api\FleetHandoverController;
use App\Http\Controllers\Api\FleetSettingsController;
use App\Http\Controllers\Api\FleetCrmController;
use App\Http\Controllers\Api\ConsolidatedDashboardController;
use App\Http\Controllers\Api\ConsolidatedHostPropertiesController;
use App\Http\Controllers\Api\ConsolidatedFleetController;
use App\Http\Controllers\Api\ConsolidatedClientTripsController;
use App\Http\Controllers\Api\ConsolidatedMasterCalendarController;
use App\Http\Controllers\Api\ConsolidatedFinancesController;
use App\Http\Controllers\Api\ConsolidatedMessagesController;
use App\Http\Controllers\Api\ConsolidatedAccountSettingsController;
use App\Http\Controllers\Api\SocialAuthController;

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

// Flux public d'exportation iCal (.ics) pour synchronisation externe (Airbnb, Booking.com, VRBO)
Route::get('/ical/sync/{propertyId}.ics', [HostCalendarController::class, 'exportIcal']);
Route::get('/host/calendar/{propertyId}/ical/export', [HostCalendarController::class, 'exportIcal']);

// Moteur de calcul tarifaire public / voyageur
Route::post('/pricing/calculate', [HostPricingController::class, 'calculateStay']);
Route::post('/cars/{vehicleId}/quote', [FleetPricingController::class, 'calculateQuote']);
Route::post('/fleet/pricing/{vehicleId}/calculate', [FleetPricingController::class, 'calculateQuote']);

// ========================================================
// Vue Consolidée 360° (Profil Mixte 3-en-1 : Immo + Auto + Client)
// ========================================================
Route::prefix('consolidated')->group(function () {
    Route::get('/overview', [ConsolidatedDashboardController::class, 'overview']);
    Route::get('/role-cards', [ConsolidatedDashboardController::class, 'roleCards']);
    Route::get('/revenue-chart', [ConsolidatedDashboardController::class, 'revenueChart']);
    Route::get('/agenda', [ConsolidatedDashboardController::class, 'agenda']);
    Route::get('/report', [ConsolidatedDashboardController::class, 'exportReport']);

    // Mes Hébergements en Location (Hôte Immobilier)
    Route::get('/host-properties', [ConsolidatedHostPropertiesController::class, 'index']);
    Route::put('/host-properties/{propertyId}', [ConsolidatedHostPropertiesController::class, 'update']);
    Route::patch('/host-properties/{propertyId}', [ConsolidatedHostPropertiesController::class, 'update']);
    Route::get('/host-properties/{propertyId}/schedule', [ConsolidatedHostPropertiesController::class, 'schedule']);
    Route::get('/host-properties/export', [ConsolidatedHostPropertiesController::class, 'exportReport']);

    // Ma Flotte de Véhicules (Loueur Automobile)
    Route::get('/fleet-vehicles', [ConsolidatedFleetController::class, 'index']);
    Route::get('/fleet-vehicles/export', [ConsolidatedFleetController::class, 'exportReport']);
    Route::get('/fleet-vehicles/{vehicleId}', [ConsolidatedFleetController::class, 'show']);
    Route::put('/fleet-vehicles/{vehicleId}', [ConsolidatedFleetController::class, 'update']);
    Route::patch('/fleet-vehicles/{vehicleId}', [ConsolidatedFleetController::class, 'update']);
    Route::put('/fleet-vehicles/{vehicleId}/status', [ConsolidatedFleetController::class, 'updateStatus']);
    Route::patch('/fleet-vehicles/{vehicleId}/status', [ConsolidatedFleetController::class, 'updateStatus']);
    Route::get('/fleet-vehicles/{vehicleId}/tracking', [ConsolidatedFleetController::class, 'tracking']);
    Route::post('/fleet-vehicles/{vehicleId}/maintenance', [ConsolidatedFleetController::class, 'maintenance']);

    // Mes Séjours & Locations Personnels (Voyageur)
    Route::get('/client-trips', [ConsolidatedClientTripsController::class, 'index']);
    Route::get('/client-trips/export', [ConsolidatedClientTripsController::class, 'exportReport']);
    Route::post('/client-trips', [ConsolidatedClientTripsController::class, 'store']);
    Route::get('/client-trips/{tripId}', [ConsolidatedClientTripsController::class, 'voucher']);
    Route::get('/client-trips/{tripId}/voucher', [ConsolidatedClientTripsController::class, 'voucher']);
    Route::get('/client-trips/{tripId}/contract', [ConsolidatedClientTripsController::class, 'contract']);

    // Calendrier Maître Unifié Multi-Flux
    Route::get('/master-calendar', [ConsolidatedMasterCalendarController::class, 'index']);
    Route::get('/master-calendar/export', [ConsolidatedMasterCalendarController::class, 'exportReport']);
    Route::get('/master-calendar/day', [ConsolidatedMasterCalendarController::class, 'dayDetails']);

    // Finances Consolidées & Virements Bancaires
    Route::get('/finances', [ConsolidatedFinancesController::class, 'index']);
    Route::get('/finances/export', [ConsolidatedFinancesController::class, 'exportReport']);
    Route::get('/finances/attestation-pdf', [ConsolidatedFinancesController::class, 'attestationPdf']);

    // Boîte de Réception Multi-Flux
    Route::get('/messages/threads', [ConsolidatedMessagesController::class, 'threads']);
    Route::get('/messages/threads/{threadId}', [ConsolidatedMessagesController::class, 'messages']);
    Route::post('/messages/threads/{threadId}', [ConsolidatedMessagesController::class, 'sendMessage']);
    Route::post('/messages/threads/{threadId}/read', [ConsolidatedMessagesController::class, 'markAsRead']);

    // Configuration du Compte & Droits Cumulés (Profil Mixte 3-en-1)
    Route::get('/account-settings', [ConsolidatedAccountSettingsController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/account-settings', [ConsolidatedAccountSettingsController::class, 'update']);
    Route::post('/account-settings/verify-accreditations', [ConsolidatedAccountSettingsController::class, 'verifyAccreditations']);
    Route::get('/account-settings/export', [ConsolidatedAccountSettingsController::class, 'exportReport']);
});

Route::get('/host/mixte/consolidated/overview', [ConsolidatedDashboardController::class, 'overview']);
Route::get('/host/mixte/consolidated/role-cards', [ConsolidatedDashboardController::class, 'roleCards']);
Route::get('/host/mixte/consolidated/revenue-chart', [ConsolidatedDashboardController::class, 'revenueChart']);
Route::get('/host/mixte/consolidated/agenda', [ConsolidatedDashboardController::class, 'agenda']);
Route::get('/host/mixte/consolidated/report', [ConsolidatedDashboardController::class, 'exportReport']);

Route::get('/host/mixte/properties', [ConsolidatedHostPropertiesController::class, 'index']);
Route::put('/host/mixte/properties/{propertyId}', [ConsolidatedHostPropertiesController::class, 'update']);
Route::get('/host/mixte/properties/{propertyId}/schedule', [ConsolidatedHostPropertiesController::class, 'schedule']);
Route::get('/host/mixte/properties/export', [ConsolidatedHostPropertiesController::class, 'exportReport']);

Route::get('/host/mixte/client-trips', [ConsolidatedClientTripsController::class, 'index']);
Route::get('/host/mixte/client-trips/export', [ConsolidatedClientTripsController::class, 'exportReport']);
Route::post('/host/mixte/client-trips', [ConsolidatedClientTripsController::class, 'store']);
Route::get('/host/mixte/client-trips/{tripId}/voucher', [ConsolidatedClientTripsController::class, 'voucher']);
Route::get('/host/mixte/client-trips/{tripId}/contract', [ConsolidatedClientTripsController::class, 'contract']);

Route::get('/host/mixte/master-calendar', [ConsolidatedMasterCalendarController::class, 'index']);
Route::get('/host/mixte/master-calendar/export', [ConsolidatedMasterCalendarController::class, 'exportReport']);
Route::get('/host/mixte/master-calendar/day', [ConsolidatedMasterCalendarController::class, 'dayDetails']);

Route::get('/host/mixte/finances', [ConsolidatedFinancesController::class, 'index']);
Route::get('/host/mixte/finances/export', [ConsolidatedFinancesController::class, 'exportReport']);
Route::get('/host/mixte/finances/attestation-pdf', [ConsolidatedFinancesController::class, 'attestationPdf']);

Route::get('/host/mixte/messages/threads', [ConsolidatedMessagesController::class, 'threads']);
Route::get('/host/mixte/messages/threads/{threadId}', [ConsolidatedMessagesController::class, 'messages']);
Route::post('/host/mixte/messages/threads/{threadId}', [ConsolidatedMessagesController::class, 'sendMessage']);

Route::get('/host/mixte/account-settings', [ConsolidatedAccountSettingsController::class, 'show']);
Route::match(['put', 'patch', 'post'], '/host/mixte/account-settings', [ConsolidatedAccountSettingsController::class, 'update']);
Route::post('/host/mixte/account-settings/verify-accreditations', [ConsolidatedAccountSettingsController::class, 'verifyAccreditations']);
Route::get('/host/mixte/account-settings/export', [ConsolidatedAccountSettingsController::class, 'exportReport']);

// ==========================================
// 1. Authentification
// ==========================================
Route::post('/login', [AuthController::class, 'login'])->name('login');
Route::post('/register', [AuthController::class, 'register']);
Route::post('/auth/check-identifier', [AuthController::class, 'checkIdentifier'])->middleware('throttle:20,1');
Route::post('/auth/send-otp', [AuthController::class, 'sendRegistrationOtp'])->middleware('throttle:10,1');
Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:10,1');
Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
Route::get('/me', [AuthController::class, 'me']);
Route::get('/auth/me', [AuthController::class, 'me']);
Route::post('/auth/switch-role', [AuthController::class, 'switchRole']);
Route::post('/switch-role', [AuthController::class, 'switchRole']);

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/switch-role', [AuthController::class, 'switchRole']);

    // Authentification OAuth (Google & Facebook)
    Route::get('/{provider}/redirect', [SocialAuthController::class, 'redirect']);
    Route::get('/{provider}/callback', [SocialAuthController::class, 'callback']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/switch-role', [AuthController::class, 'switchRole']);
        Route::post('/become-host', [AuthController::class, 'becomeHost']);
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
    Route::match(['patch', 'post'], '/{id}/toggle-status', [DashboardHubController::class, 'togglePropertyStatus']);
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
    Route::match(['patch', 'post'], '/{id}/toggle-status', [DashboardHubController::class, 'toggleCarStatus']);
    Route::get('/{id}/reviews', [CarController::class, 'reviews']);
});

// ==========================================
// 4. Avis & Témoignages
// ==========================================
Route::prefix('reviews')->group(function () {
    Route::get('/testimonials', [ReviewController::class, 'testimonials']);
    Route::get('/eligibility', [ReviewController::class, 'eligibility']);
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
    Route::post('/{reference}/paypal/create-order', [BookingController::class, 'createPayPalOrder']);
    Route::post('/{reference}/paypal/capture-order', [BookingController::class, 'capturePayPalOrder']);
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
// Messagerie & Conversations en Temps Réel (Reverb WebSockets)
// ==========================================
Route::get('/messages/conversations', [MessageController::class, 'conversations']);
Route::get('/messages/conversations/{id}', [MessageController::class, 'showConversation']);
Route::post('/messages/conversations/{id}', [MessageController::class, 'storeConversationMessage']);
Route::get('/conversations', [MessageController::class, 'conversations']);
Route::post('/conversations', [MessageController::class, 'createConversation']);
Route::get('/conversations/{id}', [MessageController::class, 'showConversation']);
Route::post('/conversations/{id}/messages', [MessageController::class, 'storeConversationMessage']);
Route::get('/users/hosts', [MessageController::class, 'getHosts']);
Route::get('/messages/{contactId}', [MessageController::class, 'show']);
Route::get('/host/messages', [HostMessageController::class, 'conversations']);
Route::get('/host/messages/conversations', [HostMessageController::class, 'conversations']);
Route::get('/host/messages/conversations/{id}', [HostMessageController::class, 'show']);
Route::post('/host/messages/conversations/{id}/messages', [HostMessageController::class, 'sendMessage']);
Route::post('/host/messages/conversations/{id}', [HostMessageController::class, 'sendMessage']);
Route::post('/host/messages/conversations/{id}/read', [HostMessageController::class, 'markAsRead']);
Route::get('/host/messages/unread-count', [HostMessageController::class, 'unreadCount']);
Route::get('/immo/messages', [HostMessageController::class, 'conversations']);
Route::post('/messages', [MessageController::class, 'store']);
Route::post('/messages/send', [MessageController::class, 'store']);

Route::get('/fleet/messages', [FleetMessageController::class, 'index']);
Route::get('/auto/messages', [FleetMessageController::class, 'index']);
Route::get('/fleet/conversations', [FleetMessageController::class, 'conversations']);
Route::get('/auto/conversations', [FleetMessageController::class, 'conversations']);
Route::post('/fleet/messages', [FleetMessageController::class, 'store']);
Route::post('/auto/messages', [FleetMessageController::class, 'store']);

// ==========================================
// Espace Super Admin Protégé (Role: admin)
// ==========================================
Route::middleware(['admin.2fa'])->group(function () {
    Route::get('/admin/overview', [AdminDashboardController::class, 'overview']);
    Route::get('/admin/dashboard', [AdminDashboardController::class, 'overview']);
    Route::get('/dashboard/admin', [AdminDashboardController::class, 'overview']);
    Route::get('/admin/users', [DashboardController::class, 'adminUsers']);
    // Modération du Catalogue (Hébergements & Véhicules)
    Route::get('/admin/moderation/listings', [AdminModerationController::class, 'index']);
    Route::get('/admin/moderation/listings/{id}', [AdminModerationController::class, 'show']);
    Route::match(['post', 'patch'], '/admin/moderation/listings/{id}/approve', [AdminModerationController::class, 'approve']);
    Route::match(['post', 'patch'], '/admin/moderation/listings/{id}/pending', [AdminModerationController::class, 'pending']);
    Route::match(['post', 'patch'], '/admin/moderation/listings/{id}/reject', [AdminModerationController::class, 'reject']);

    Route::post('/admin/listings/{id}/approve', [AdminDashboardController::class, 'approveListing']);
    Route::post('/admin/listings/{id}/reject', [AdminDashboardController::class, 'rejectListing']);
    Route::post('/admin/listings/{id}/suspend', [AdminDashboardController::class, 'suspendListing']);
    Route::post('/admin/listings/{id}/moderate', [AdminDashboardController::class, 'moderateListing']);
    Route::match(['post', 'put', 'patch'], '/admin/listings/{id}/update', [AdminDashboardController::class, 'updateListing']);
    Route::match(['post', 'put', 'patch'], '/admin/listings/{id}', [AdminDashboardController::class, 'updateListing']);
    // Dossiers de Vérification KYC / KYB Fournisseurs
    Route::get('/admin/kyc/providers', [AdminKycController::class, 'index']);
    Route::get('/admin/kyc', [AdminKycController::class, 'index']);
    Route::get('/admin/kyc/providers/{id}/documents', [AdminKycController::class, 'documents']);
    Route::get('/admin/kyc/providers/{id}/documents/{docId}/preview', [AdminKycController::class, 'previewDocument']);
    Route::match(['post', 'patch'], '/admin/kyc/providers/{id}/approve', [AdminKycController::class, 'approve']);
    Route::match(['post', 'patch'], '/admin/kyc/providers/{id}/reject', [AdminKycController::class, 'reject']);
    Route::match(['post', 'patch'], '/admin/kyc/{id}/approve', [AdminKycController::class, 'approve']);
    Route::match(['post', 'patch'], '/admin/kyc/{id}/verify', [AdminKycController::class, 'approve']);
    Route::match(['post', 'patch'], '/admin/kyc/{id}/reject', [AdminKycController::class, 'reject']);

    // Supervision des Réservations Plateforme & Litiges (Admin / Super-Admin)
    Route::get('/admin/bookings', [AdminBookingController::class, 'index']);
    Route::get('/admin/bookings/{id}', [AdminBookingController::class, 'show']);
    Route::match(['post', 'patch'], '/admin/bookings/{id}/arbitrate', [AdminBookingController::class, 'arbitrate']);
    Route::match(['post', 'patch'], '/admin/disputes/{id}/resolve', [AdminBookingController::class, 'arbitrate']);
    Route::post('/admin/disputes/{id}/resolve-legacy', [AdminDashboardController::class, 'resolveDispute']);

    // Reversements Hôtes & Séquestre Tiki Guard (Admin / Super-Admin)
    Route::get('/admin/finances/payouts', [AdminFinanceController::class, 'index']);
    Route::get('/admin/finances', [AdminFinanceController::class, 'index']);
    Route::match(['post', 'patch'], '/admin/finances/payouts/{id}/execute', [AdminFinanceController::class, 'executePayout']);
    Route::match(['post', 'patch'], '/admin/payouts/{id}/execute', [AdminFinanceController::class, 'executePayout']);

    // Journal d'Audit Immuable & Sécurité (Admin / Super-Admin)
    Route::get('/admin/audit-logs', [AdminAuditController::class, 'index']);
    Route::get('/admin/audit-logs/export', [AdminAuditController::class, 'exportCsv']);
    Route::get('/admin/audit', [AdminAuditController::class, 'index']);
    Route::get('/admin/audit/export', [AdminAuditController::class, 'exportCsv']);

    Route::post('/admin/users/{id}/toggle-status', [AdminDashboardController::class, 'toggleUserStatus']);
    Route::post('/admin/users/{id}/update-role', [AdminDashboardController::class, 'updateUserRole']);
    Route::get('/admin/export', [AdminDashboardController::class, 'exportReport']);
    Route::get('/admin/reports/export', [AdminDashboardController::class, 'exportReport']);
    Route::get('/admin/reports', [AdminDashboardController::class, 'getReports']);
    Route::post('/admin/reports/{id}/resolve', [AdminDashboardController::class, 'resolveReport']);
    Route::post('/admin/content-reports/{id}/moderate', [AdminDashboardController::class, 'moderateContentReport']);
    Route::post('/admin/content-reports/{id}/resolve', [AdminDashboardController::class, 'moderateContentReport']);
    Route::match(['post', 'put'], '/admin/reports/{id}/moderate', [AdminDashboardController::class, 'moderateContentReport']);
    Route::get('/admin/settings/global', [AdminSettingsController::class, 'index']);
    Route::match(['post', 'put'], '/admin/settings/global', [AdminSettingsController::class, 'update']);
    Route::get('/admin/settings', [AdminSettingsController::class, 'index']);
    Route::match(['post', 'put'], '/admin/settings', [AdminSettingsController::class, 'update']);

    // Fonctions Critiques Super-Admin V1.2
    Route::post('/admin/critical/escrow/{bookingId}/force-action', [AdminCriticalController::class, 'forceEscrow']);
    Route::post('/admin/critical/force-escrow', [AdminCriticalController::class, 'forceEscrow']);

    Route::post('/admin/critical/accounts/{userId}/restrict', [AdminCriticalController::class, 'restrictAccount']);
    Route::post('/admin/critical/ban-account', [AdminCriticalController::class, 'restrictAccount']);

    Route::post('/admin/critical/providers/{providerId}/revoke-accreditation', [AdminCriticalController::class, 'revokeAccreditation']);
    Route::post('/admin/critical/revoke-certification', [AdminCriticalController::class, 'revokeAccreditation']);

    Route::post('/admin/critical/maintenance/toggle', [AdminCriticalController::class, 'toggleMaintenance']);
    Route::post('/admin/critical/toggle-maintenance', [AdminCriticalController::class, 'toggleMaintenance']);

    Route::post('/admin/critical/audit/seal', [AdminCriticalController::class, 'sealAudit']);
    Route::post('/admin/critical/seal-audit', [AdminCriticalController::class, 'sealAudit']);
    Route::post('/admin/properties/{id}/approve', [DashboardController::class, 'approveProperty']);
    Route::post('/admin/properties/{id}/reject', [DashboardController::class, 'rejectProperty']);
});

// ==========================================
// Espace Voyageur Protégé (Role: traveler, client, user)
// ==========================================
Route::middleware(['role:traveler,client,user'])->group(function () {
    Route::get('/client/dashboard', [ClientDashboardController::class, 'dashboard']);
    Route::get('/client/stays', [ClientDashboardController::class, 'stays']);
    Route::get('/client/stays/export', [ClientDashboardController::class, 'exportCsvStays']);
    Route::get('/client/stays/export-csv', [ClientDashboardController::class, 'exportCsvStays']);
    Route::get('/client/stays/{id}', [ClientDashboardController::class, 'stayDetail']);
    Route::match(['post', 'patch'], '/client/stays/{id}/cancel', [ClientDashboardController::class, 'cancelStay']);
    Route::post('/client/stays/{id}/conversation', [ClientDashboardController::class, 'stayConversation']);

    // Alias routes Traveler
    Route::get('/traveler/stays', [ClientDashboardController::class, 'stays']);
    Route::get('/traveler/stays/export', [ClientDashboardController::class, 'exportCsvStays']);
    Route::get('/traveler/stays/{id}', [ClientDashboardController::class, 'stayDetail']);
    Route::match(['post', 'patch'], '/traveler/stays/{id}/cancel', [ClientDashboardController::class, 'cancelStay']);
    Route::post('/traveler/stays/{id}/conversation', [ClientDashboardController::class, 'stayConversation']);

    Route::get('/client/cars', [ClientDashboardController::class, 'cars']);
    Route::post('/client/cars', [ClientDashboardController::class, 'bookCar']);
    Route::get('/client/cars/export', [ClientDashboardController::class, 'exportCsvCars']);
    Route::get('/client/cars/export-csv', [ClientDashboardController::class, 'exportCsvCars']);
    Route::get('/client/cars/{id}', [ClientDashboardController::class, 'carDetail']);
    Route::match(['post', 'patch'], '/client/cars/{id}/cancel', [ClientDashboardController::class, 'cancelCar']);
    Route::post('/client/cars/{id}/conversation', [ClientDashboardController::class, 'carConversation']);

    // Alias routes Traveler Car Rentals
    Route::get('/traveler/car-rentals', [ClientDashboardController::class, 'cars']);
    Route::post('/traveler/car-rentals', [ClientDashboardController::class, 'bookCar']);
    Route::get('/traveler/car-rentals/export', [ClientDashboardController::class, 'exportCsvCars']);
    Route::get('/traveler/car-rentals/{id}', [ClientDashboardController::class, 'carDetail']);
    Route::match(['post', 'patch'], '/traveler/car-rentals/{id}/cancel', [ClientDashboardController::class, 'cancelCar']);
    Route::post('/traveler/car-rentals/{id}/conversation', [ClientDashboardController::class, 'carConversation']);
    Route::get('/client/bookings', [ClientDashboardController::class, 'dashboard']);
    Route::post('/client/bookings/{id}/cancel', [ClientDashboardController::class, 'cancelStay']);
    Route::get('/client/favorites', [FavoriteController::class, 'index']);
    Route::post('/client/favorites/toggle', [FavoriteController::class, 'toggle']);
    Route::get('/client/payments', [ClientDashboardController::class, 'payments']);
    Route::get('/client/payments/export', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/client/payments/export-csv', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/client/payments/{id}/receipt', [ClientDashboardController::class, 'receipt']);
    Route::get('/traveler/payments', [ClientDashboardController::class, 'payments']);
    Route::get('/traveler/payments/export', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/traveler/payments/export-csv', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/traveler/payments/{id}/receipt', [ClientDashboardController::class, 'receipt']);
    Route::get('/client/payment-cards', [ClientDashboardController::class, 'paymentCards']);
    Route::post('/client/payment-cards', [ClientDashboardController::class, 'storePaymentCard']);
    Route::delete('/client/payment-cards/{id}', [ClientDashboardController::class, 'deletePaymentCard']);
    Route::patch('/client/payment-cards/{id}/default', [ClientDashboardController::class, 'setDefaultPaymentCard']);
    Route::get('/traveler/payment-cards', [ClientDashboardController::class, 'paymentCards']);
    Route::post('/traveler/payment-cards', [ClientDashboardController::class, 'storePaymentCard']);
    Route::delete('/traveler/payment-cards/{id}', [ClientDashboardController::class, 'deletePaymentCard']);
    Route::patch('/traveler/payment-cards/{id}/default', [ClientDashboardController::class, 'setDefaultPaymentCard']);

    // Paramètres & Profil Voyageur
    Route::get('/traveler/settings', [ClientDashboardController::class, 'settings']);
    Route::match(['put', 'patch', 'post'], '/traveler/settings/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/traveler/settings/password', [ClientDashboardController::class, 'updatePassword']);
    Route::delete('/traveler/account', [ClientDashboardController::class, 'deleteAccount']);

    // Alias routes Client & User Profile
    Route::get('/client/settings', [ClientDashboardController::class, 'settings']);
    Route::get('/client/profile', [ClientDashboardController::class, 'settings']);
    Route::get('/user/profile', [ClientDashboardController::class, 'settings']);
    Route::match(['put', 'patch', 'post'], '/client/settings/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/client/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/user/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/client/settings/password', [ClientDashboardController::class, 'updatePassword']);
    Route::match(['put', 'patch', 'post'], '/client/profile/password', [ClientDashboardController::class, 'updatePassword']);
    Route::delete('/client/account', [ClientDashboardController::class, 'deleteAccount']);
    Route::get('/user/documents', [DashboardHubController::class, 'userDocuments']);
    Route::post('/user/documents', [DashboardHubController::class, 'uploadUserDocument']);
    Route::match(['put', 'post'], '/user/profile', [ClientDashboardController::class, 'updateProfile']);
});

// ==========================================
// Espace Hôte Immobilier Protégé (Role: host, mixte)
// ==========================================
Route::middleware(['role:host,mixte'])->group(function () {
    Route::get('/host/immo/dashboard', [HostDashboardController::class, 'index']);
    Route::get('/host/dashboard', [HostDashboardController::class, 'index']);
    Route::get('/host/mixte/dashboard', [DashboardHubController::class, 'hostMixteDashboard']);
    // Calendriers & Disponibilités Espace Hôte (HostCalendarController)
    Route::get('/host/calendar/{propertyId?}', [HostCalendarController::class, 'index']);
    Route::post('/host/calendar/{propertyId?}/block', [HostCalendarController::class, 'blockDates']);
    Route::post('/host/calendar/{propertyId?}/toggle-day', [HostCalendarController::class, 'toggleDay']);
    Route::delete('/host/calendar/{propertyId}/block/{blockId?}', [HostCalendarController::class, 'unblockDates']);
    Route::post('/host/calendar/{propertyId}/unblock', [HostCalendarController::class, 'unblockDates']);
    Route::get('/host/calendar/{propertyId}/ical/export', [HostCalendarController::class, 'exportIcal']);
    Route::post('/host/calendar/{propertyId}/ical/import', [HostCalendarController::class, 'importIcal']);

    // Alias compatibles /host/immo/calendar
    Route::get('/host/immo/calendar/{propertyId?}', [HostCalendarController::class, 'index']);
    Route::post('/host/immo/calendar/block', [HostCalendarController::class, 'blockDates']);
    Route::post('/host/immo/calendar', [HostCalendarController::class, 'blockDates']);
    Route::post('/host/immo/calendar/toggle-day', [HostCalendarController::class, 'toggleDay']);
    Route::get('/host/immo/calendar/{propertyId}/ical/export', [HostCalendarController::class, 'exportIcal']);
    Route::post('/host/immo/calendar/{propertyId}/ical/import', [HostCalendarController::class, 'importIcal']);
    // Interventions & Ménage Espace Hôte (HostInterventionController)
    Route::get('/host/interventions', [HostInterventionController::class, 'index']);
    Route::post('/host/interventions', [HostInterventionController::class, 'store']);
    Route::match(['patch', 'post'], '/host/interventions/{id}/toggle-status', [HostInterventionController::class, 'toggleStatus']);
    Route::match(['put', 'patch', 'post'], '/host/interventions/{id}', [HostInterventionController::class, 'update']);
    Route::delete('/host/interventions/{id}', [HostInterventionController::class, 'destroy']);
    Route::get('/host/interventions/export', [HostInterventionController::class, 'exportCsv']);

    // Alias compatibles /host/immo/interventions
    Route::get('/host/immo/interventions', [HostInterventionController::class, 'index']);
    Route::post('/host/immo/interventions', [HostInterventionController::class, 'store']);
    Route::match(['patch', 'post'], '/host/immo/interventions/{id}/status', [HostInterventionController::class, 'toggleStatus']);
    Route::match(['patch', 'post'], '/host/immo/interventions/{id}/toggle-status', [HostInterventionController::class, 'toggleStatus']);
    Route::delete('/host/immo/interventions/{id}', [HostInterventionController::class, 'destroy']);
    Route::get('/host/immo/interventions/export', [HostInterventionController::class, 'exportCsv']);
    // ==========================================
    // Mini CRM Voyageurs & Fiches DGSN (HostCrmController)
    // ==========================================
    Route::get('/host/crm/dashboard', [HostCrmController::class, 'dashboard']);
    Route::get('/host/crm/summary', [HostCrmController::class, 'summary']);
    Route::get('/host/crm/clients', [HostCrmController::class, 'clients']);
    Route::post('/host/crm/clients', [HostCrmController::class, 'storeClient']);
    Route::get('/host/crm/leads', [HostCrmController::class, 'leads']);
    Route::post('/host/crm/leads', [HostCrmController::class, 'storeLead']);
    Route::patch('/host/crm/leads/{id}/stage', [HostCrmController::class, 'updateLeadStage']);
    Route::post('/host/crm/leads/{id}/remind', [HostCrmController::class, 'remindLead']);
    Route::get('/host/crm/dgsn-register', [HostCrmController::class, 'dgsnRegister']);
    Route::get('/host/crm/dgsn-register/{guestId}/pdf', [HostCrmController::class, 'downloadGuestPdf']);
    Route::get('/host/crm/dgsn-register/monthly-pdf', [HostCrmController::class, 'downloadMonthlyPdf']);
    Route::get('/host/crm/export-csv', [HostCrmController::class, 'exportCsv']);

    // Rétrocompatibilité /host/immo/crm et /host/crm
    Route::get('/host/crm', [HostCrmController::class, 'dashboard']);
    Route::get('/host/immo/crm', [HostCrmController::class, 'clients']);
    Route::post('/host/immo/crm', [HostCrmController::class, 'storeClient']);
    // Annonces de logements de l'Hôte Immobilier (HostPropertyController)
    Route::get('/host/immo/properties', [HostPropertyController::class, 'index']);
    Route::post('/host/immo/properties', [HostPropertyController::class, 'store']);
    Route::match(['put', 'patch', 'post'], '/host/immo/properties/{id}', [HostPropertyController::class, 'update']);
    Route::delete('/host/immo/properties/{id}', [HostPropertyController::class, 'destroy']);
    Route::match(['patch', 'post'], '/host/immo/properties/{id}/toggle-status', [HostPropertyController::class, 'toggleStatus']);

    // Messagerie Voyageurs Espace Hôte (HostMessageController)
    Route::get('/host/messages/conversations', [HostMessageController::class, 'conversations']);
    Route::get('/host/messages/conversations/{id}', [HostMessageController::class, 'show']);
    Route::post('/host/messages/conversations/{id}/messages', [HostMessageController::class, 'sendMessage']);
    Route::post('/host/messages/conversations/{id}', [HostMessageController::class, 'sendMessage']);
    Route::post('/host/messages/conversations/{id}/read', [HostMessageController::class, 'markAsRead']);
    Route::get('/host/messages/unread-count', [HostMessageController::class, 'unreadCount']);
    Route::get('/host/immo/messages/conversations', [HostMessageController::class, 'conversations']);

Route::get('/host/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'index']);
Route::post('/host/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'store']);
Route::match(['patch', 'post'], '/host/properties/{propertyId}/photos/{photoId}/cover', [HostPropertyPhotoController::class, 'setCover']);
Route::delete('/host/properties/{propertyId}/photos/{photoId}', [HostPropertyPhotoController::class, 'destroy']);

Route::get('/host/finances/summary', [HostFinanceController::class, 'summary']);
Route::get('/host/finances', [HostFinanceController::class, 'summary']);
Route::get('/host/immo/finances', [HostFinanceController::class, 'summary']);
Route::match(['put', 'patch', 'post'], '/host/finances/rib', [HostFinanceController::class, 'updateRib']);
Route::get('/host/finances/payouts', [HostFinanceController::class, 'payouts']);
Route::get('/host/finances/payouts/{payoutId}/slip', [HostFinanceController::class, 'downloadSlip']);
Route::get('/host/finances/statement', [HostFinanceController::class, 'downloadStatement']);

Route::get('/host/interventions', [HostInterventionController::class, 'index']);
Route::post('/host/interventions', [HostInterventionController::class, 'store']);
Route::match(['patch', 'post'], '/host/interventions/{id}/toggle-status', [HostInterventionController::class, 'toggleStatus']);
Route::match(['put', 'patch', 'post'], '/host/interventions/{id}', [HostInterventionController::class, 'update']);
Route::delete('/host/interventions/{id}', [HostInterventionController::class, 'destroy']);
Route::get('/host/interventions/export', [HostInterventionController::class, 'exportCsv']);

    // Alias /host/properties
    Route::get('/host/properties', [HostPropertyController::class, 'index']);
    Route::post('/host/properties', [HostPropertyController::class, 'store']);
    Route::match(['put', 'patch', 'post'], '/host/properties/{id}', [HostPropertyController::class, 'update']);
    Route::delete('/host/properties/{id}', [HostPropertyController::class, 'destroy']);
    Route::match(['patch', 'post'], '/host/properties/{id}/toggle-status', [HostPropertyController::class, 'toggleStatus']);
    // Tarifs & Saisonnalité Espace Hôte (HostPricingController)
    Route::get('/host/pricing/{propertyId?}', [HostPricingController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/host/pricing/{propertyId?}', [HostPricingController::class, 'update']);
    Route::post('/host/pricing/{propertyId}/rules', [HostPricingController::class, 'storeRule']);
    Route::post('/host/pricing/{propertyId}/rules/{ruleId}/toggle', [HostPricingController::class, 'toggleRule']);
    Route::post('/host/pricing/{propertyId}/calculate', [HostPricingController::class, 'calculateStay']);

    // Photos & Galerie du bien Espace Hôte (HostPropertyPhotoController)
    Route::get('/host/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'index']);
    Route::post('/host/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'store']);
    Route::match(['patch', 'post'], '/host/properties/{propertyId}/photos/{photoId}/cover', [HostPropertyPhotoController::class, 'setCover']);
    Route::delete('/host/properties/{propertyId}/photos/{photoId}', [HostPropertyPhotoController::class, 'destroy']);

Route::get('/host/finances/summary', [HostFinanceController::class, 'summary']);
Route::get('/host/finances', [HostFinanceController::class, 'summary']);
Route::get('/host/immo/finances', [HostFinanceController::class, 'summary']);
Route::match(['put', 'patch', 'post'], '/host/finances/rib', [HostFinanceController::class, 'updateRib']);
Route::get('/host/finances/payouts', [HostFinanceController::class, 'payouts']);
Route::get('/host/finances/payouts/{payoutId}/slip', [HostFinanceController::class, 'downloadSlip']);
Route::get('/host/finances/statement', [HostFinanceController::class, 'downloadStatement']);

Route::get('/host/interventions', [HostInterventionController::class, 'index']);
Route::post('/host/interventions', [HostInterventionController::class, 'store']);
Route::match(['patch', 'post'], '/host/interventions/{id}/toggle-status', [HostInterventionController::class, 'toggleStatus']);
Route::match(['put', 'patch', 'post'], '/host/interventions/{id}', [HostInterventionController::class, 'update']);
Route::delete('/host/interventions/{id}', [HostInterventionController::class, 'destroy']);
Route::get('/host/interventions/export', [HostInterventionController::class, 'exportCsv']);

    // Alias compatibles /host/immo/properties/{propertyId}/photos
    Route::get('/host/immo/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'index']);
    Route::post('/host/immo/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'store']);
    Route::match(['patch', 'post'], '/host/immo/properties/{propertyId}/photos/{photoId}/cover', [HostPropertyPhotoController::class, 'setCover']);
    Route::delete('/host/immo/properties/{propertyId}/photos/{photoId}', [HostPropertyPhotoController::class, 'destroy']);

    // Revenus & Versements Espace Hôte (HostFinanceController)
    Route::get('/host/finances/summary', [HostFinanceController::class, 'summary']);
    Route::get('/host/finances', [HostFinanceController::class, 'summary']);
    Route::get('/host/immo/finances', [HostFinanceController::class, 'summary']);
    Route::match(['put', 'patch', 'post'], '/host/finances/rib', [HostFinanceController::class, 'updateRib']);
    Route::get('/host/finances/payouts', [HostFinanceController::class, 'payouts']);
    Route::get('/host/finances/payouts/{payoutId}/slip', [HostFinanceController::class, 'downloadSlip']);
    Route::get('/host/finances/statement', [HostFinanceController::class, 'downloadStatement']);

Route::get('/host/interventions', [HostInterventionController::class, 'index']);
Route::post('/host/interventions', [HostInterventionController::class, 'store']);
Route::match(['patch', 'post'], '/host/interventions/{id}/toggle-status', [HostInterventionController::class, 'toggleStatus']);
Route::match(['put', 'patch', 'post'], '/host/interventions/{id}', [HostInterventionController::class, 'update']);
Route::delete('/host/interventions/{id}', [HostInterventionController::class, 'destroy']);
Route::get('/host/interventions/export', [HostInterventionController::class, 'exportCsv']);

    // ==========================================
    // Paramètres Hôte (Host Settings, Profil & RIB)
    // ==========================================
    Route::get('/host/settings', [HostSettingsController::class, 'index']);
    Route::match(['put', 'patch', 'post'], '/host/settings/profile', [HostSettingsController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/host/settings/bank-account', [HostSettingsController::class, 'updateBankAccount']);

    // Rétrocompatibilité /host/immo/price-rules et /host/profile
    Route::get('/host/immo/price-rules/{propertyId?}', [HostPricingController::class, 'show']);
    Route::match(['post', 'put'], '/host/immo/price-rules', [HostPricingController::class, 'update']);
    Route::get('/host/immo/bookings', [DashboardHubController::class, 'getHostBookings']);
    Route::get('/host/profile', [HostSettingsController::class, 'index']);
    Route::match(['put', 'patch', 'post'], '/host/profile', [HostSettingsController::class, 'updateProfile']);
});

// ==========================================
// Espace Loueur Automobile Protégé (Role: auto, mixte, host, loueur, fleet)
// ==========================================
Route::middleware(['role:auto,mixte,host,loueur,fleet'])->group(function () {
    Route::get('/host/auto/dashboard', [DashboardHubController::class, 'hostAutoDashboard']);

    // Remises de clés & États des Lieux numériques (FleetHandoverController)
    Route::get('/fleet/handovers', [FleetHandoverController::class, 'index']);
    Route::post('/fleet/handovers', [FleetHandoverController::class, 'store']);
    Route::get('/fleet/handovers/{id}', [FleetHandoverController::class, 'show']);
    Route::get('/fleet/handovers/{id}/sheet', [FleetHandoverController::class, 'sheet']);
    Route::get('/fleet/handovers/{id}/pdf', [FleetHandoverController::class, 'sheet']);

    // Alias compatibles espace loueur
    Route::get('/host/auto/handovers', [FleetHandoverController::class, 'index']);
    Route::post('/host/auto/handovers', [FleetHandoverController::class, 'store']);
    Route::get('/host/auto/handovers/{id}', [FleetHandoverController::class, 'show']);
    Route::get('/host/auto/handovers/{id}/sheet', [FleetHandoverController::class, 'sheet']);
    Route::get('/host/auto/inspections', [FleetHandoverController::class, 'index']);
    Route::post('/host/auto/inspections', [FleetHandoverController::class, 'store']);
    Route::get('/host/auto/inspections/{id}', [FleetHandoverController::class, 'show']);
    Route::get('/host/auto/inspections/{id}/sheet', [FleetHandoverController::class, 'sheet']);

    Route::get('/host/auto/vehicles', [DashboardHubController::class, 'getAutoVehicles']);
    Route::post('/host/auto/vehicles', [DashboardHubController::class, 'createAutoVehicle']);
    Route::get('/fleet/vehicles', [DashboardHubController::class, 'getAutoVehicles']);
    Route::post('/fleet/vehicles', [DashboardHubController::class, 'createAutoVehicle']);
    Route::get('/owner/vehicles', [DashboardHubController::class, 'getAutoVehicles']);
    Route::post('/owner/vehicles', [DashboardHubController::class, 'createAutoVehicle']);
    Route::match(['put', 'patch', 'post'], '/host/auto/vehicles/{id}', [DashboardHubController::class, 'updateAutoVehicle']);
    Route::delete('/host/auto/vehicles/{id}', [DashboardHubController::class, 'deleteAutoVehicle']);
    Route::match(['patch', 'post'], '/host/auto/vehicles/{id}/status', [DashboardHubController::class, 'toggleAutoVehicleStatus']);
    Route::get('/host/auto/calendar', [DashboardHubController::class, 'getAutoCalendar']);
    Route::post('/host/auto/calendar', [DashboardHubController::class, 'saveAutoCalendar']);
    Route::post('/host/auto/calendar/block', [DashboardHubController::class, 'saveAutoCalendar']);
    Route::get('/host/auto/hubs', [DashboardHubController::class, 'getAutoHubs']);
    Route::post('/host/auto/hubs', [DashboardHubController::class, 'saveAutoHubs']);
    // Grille tarifaire, Cautions & Options Flotte Loueur Auto (FleetPricingController)
    Route::get('/fleet/pricing/{vehicleId?}', [FleetPricingController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/fleet/pricing/{vehicleId?}', [FleetPricingController::class, 'update']);
    Route::get('/host/auto/pricing', [FleetPricingController::class, 'show']);
    Route::match(['post', 'put'], '/host/auto/pricing', [FleetPricingController::class, 'update']);
    Route::get('/host/auto/cars/{id}/pricing', [FleetPricingController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/host/auto/cars/{id}/pricing', [FleetPricingController::class, 'update']);
    // Conditions de location & Garanties Loueur Auto (FleetConditionsController)
    Route::get('/fleet/conditions', [FleetConditionsController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/fleet/conditions', [FleetConditionsController::class, 'update']);
    Route::get('/host/auto/policies', [FleetConditionsController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/host/auto/policies', [FleetConditionsController::class, 'update']);
    // Documents Réglementaires & Cartes Grises (FleetDocumentController)
    Route::get('/fleet/documents', [FleetDocumentController::class, 'index']);
    Route::post('/fleet/documents/upload', [FleetDocumentController::class, 'upload']);
    Route::post('/fleet/documents/vehicles/{vehicleId}/renew', [FleetDocumentController::class, 'renewVehicleDocument']);
    Route::get('/fleet/documents/vehicles/{vehicleId}/pdf', [FleetDocumentController::class, 'viewVehiclePdf']);
    Route::get('/fleet/documents/contracts/{contractId}/download', [FleetDocumentController::class, 'downloadContract']);

    // Alias compatibles
    Route::get('/host/auto/documents', [FleetDocumentController::class, 'index']);
    Route::post('/host/auto/documents', [FleetDocumentController::class, 'upload']);
    Route::post('/host/auto/documents/renew', [FleetDocumentController::class, 'renewVehicleDocument']);
    Route::get('/host/auto/bookings', [DashboardHubController::class, 'getAutoBookings']);
    Route::post('/host/auto/bookings', [BookingController::class, 'storeHostManualBooking']);
    Route::post('/host/auto/bookings/{id}/accept', [BookingController::class, 'acceptBooking']);
    Route::post('/host/auto/bookings/{id}/reject', [BookingController::class, 'rejectBooking']);
    Route::post('/host/auto/bookings/{id}/cancel', [BookingController::class, 'cancelBooking']);
    // Mini CRM Conducteurs & PV Radars NARSA & Cautions CMI (FleetCrmController)
    Route::get('/fleet/crm/summary', [FleetCrmController::class, 'summary']);
    Route::get('/fleet/crm/drivers', [FleetCrmController::class, 'drivers']);
    Route::post('/fleet/crm/drivers', [FleetCrmController::class, 'storeDriver']);
    Route::get('/fleet/crm/drivers/{id}/profile', [FleetCrmController::class, 'driver360']);
    Route::get('/fleet/crm/radars', [FleetCrmController::class, 'radars']);
    Route::post('/fleet/crm/radars', [FleetCrmController::class, 'storeRadar']);
    Route::post('/fleet/crm/radars/{id}/impute', [FleetCrmController::class, 'imputeRadar']);
    Route::get('/fleet/crm/radars/{id}/receipt', [FleetCrmController::class, 'radarReceipt']);
    Route::get('/fleet/crm/cmi-deposits', [FleetCrmController::class, 'cmiDeposits']);
    Route::get('/fleet/crm/cmi-deposits/{contractRef}', [FleetCrmController::class, 'cmiDetails']);
    Route::get('/fleet/crm/cmi-deposits/{contractRef}/release-certificate', [FleetCrmController::class, 'releaseCertificate']);
    Route::get('/fleet/crm/export-csv', [FleetCrmController::class, 'exportCsv']);

    // Alias compatibles espace loueur auto
    Route::get('/host/auto/crm', [FleetCrmController::class, 'drivers']);
    Route::post('/host/auto/crm', [FleetCrmController::class, 'storeDriver']);
    Route::get('/host/auto/crm/summary', [FleetCrmController::class, 'summary']);
    Route::get('/host/auto/crm/radars', [FleetCrmController::class, 'radars']);
    Route::post('/host/auto/crm/radars', [FleetCrmController::class, 'storeRadar']);
    Route::post('/host/auto/crm/radars/{id}/impute', [FleetCrmController::class, 'imputeRadar']);
    Route::get('/host/auto/crm/radars/{id}/receipt', [FleetCrmController::class, 'radarReceipt']);
    Route::get('/host/auto/crm/cmi-deposits', [FleetCrmController::class, 'cmiDeposits']);
    Route::get('/host/auto/crm/export-csv', [FleetCrmController::class, 'exportCsv']);


    // Paramètres de l'Agence de Location & RIB Séquestre CMI (FleetSettingsController)
    Route::get('/fleet/settings', [FleetSettingsController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/fleet/settings/agency', [FleetSettingsController::class, 'updateAgency']);
    Route::match(['put', 'patch', 'post'], '/fleet/settings/bank-account', [FleetSettingsController::class, 'updateBankAccount']);
    Route::match(['post', 'put'], '/fleet/settings', [FleetSettingsController::class, 'saveSettings']);

    // Alias compatibles espace loueur
    Route::get('/host/auto/settings', [FleetSettingsController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/host/auto/settings/agency', [FleetSettingsController::class, 'updateAgency']);
    Route::match(['put', 'patch', 'post'], '/host/auto/settings/bank-account', [FleetSettingsController::class, 'updateBankAccount']);
    Route::match(['post', 'put'], '/host/auto/settings', [FleetSettingsController::class, 'saveSettings']);

    Route::get('/dashboard/auto/settings', [FleetSettingsController::class, 'show']);
    Route::match(['put', 'patch', 'post'], '/dashboard/auto/settings', [FleetSettingsController::class, 'saveSettings']);
    Route::match(['put', 'patch', 'post'], '/dashboard/auto/settings/agency', [FleetSettingsController::class, 'updateAgency']);
    Route::match(['put', 'patch', 'post'], '/dashboard/auto/settings/bank-account', [FleetSettingsController::class, 'updateBankAccount']);
});

// Actions partagées hôtes & items
Route::get('/host/properties', [HostPropertyController::class, 'index']);
Route::post('/host/properties', [HostPropertyController::class, 'store']);
Route::match(['put', 'patch', 'post'], '/host/properties/{id}', [HostPropertyController::class, 'update']);
Route::delete('/host/properties/{id}', [HostPropertyController::class, 'destroy']);
Route::match(['patch', 'post'], '/host/properties/{id}/toggle-status', [HostPropertyController::class, 'toggleStatus']);

Route::get('/host/immo/properties', [HostPropertyController::class, 'index']);
Route::post('/host/immo/properties', [HostPropertyController::class, 'store']);
Route::match(['put', 'patch', 'post'], '/host/immo/properties/{id}', [HostPropertyController::class, 'update']);
Route::delete('/host/immo/properties/{id}', [HostPropertyController::class, 'destroy']);
Route::match(['patch', 'post'], '/host/immo/properties/{id}/toggle-status', [HostPropertyController::class, 'toggleStatus']);

Route::get('/host/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'index']);
Route::post('/host/properties/{propertyId}/photos', [HostPropertyPhotoController::class, 'store']);
Route::match(['patch', 'post'], '/host/properties/{propertyId}/photos/{photoId}/cover', [HostPropertyPhotoController::class, 'setCover']);
Route::delete('/host/properties/{propertyId}/photos/{photoId}', [HostPropertyPhotoController::class, 'destroy']);

Route::get('/host/finances/summary', [HostFinanceController::class, 'summary']);
Route::get('/host/finances', [HostFinanceController::class, 'summary']);
Route::get('/host/immo/finances', [HostFinanceController::class, 'summary']);
Route::match(['put', 'patch', 'post'], '/host/finances/rib', [HostFinanceController::class, 'updateRib']);
Route::get('/host/finances/payouts', [HostFinanceController::class, 'payouts']);
Route::get('/host/finances/payouts/{payoutId}/slip', [HostFinanceController::class, 'downloadSlip']);
Route::get('/host/finances/statement', [HostFinanceController::class, 'downloadStatement']);

Route::get('/host/interventions', [HostInterventionController::class, 'index']);
Route::post('/host/interventions', [HostInterventionController::class, 'store']);
Route::match(['patch', 'post'], '/host/interventions/{id}/toggle-status', [HostInterventionController::class, 'toggleStatus']);
Route::match(['put', 'patch', 'post'], '/host/interventions/{id}', [HostInterventionController::class, 'update']);
Route::delete('/host/interventions/{id}', [HostInterventionController::class, 'destroy']);
Route::get('/host/interventions/export', [HostInterventionController::class, 'exportCsv']);

Route::post('/host/bookings/{id}/accept', [HostDashboardController::class, 'acceptBooking']);
Route::post('/host/bookings/{id}/reject', [HostDashboardController::class, 'rejectBooking']);
Route::post('/host/bookings/{id}/cancel', [HostDashboardController::class, 'cancelBooking']);
Route::post('/host/bookings', [BookingController::class, 'storeHostManualBooking']);
Route::post('/properties/{id}/toggle-status', [DashboardHubController::class, 'togglePropertyStatus']);
Route::post('/cars/{id}/toggle-status', [DashboardHubController::class, 'toggleCarStatus']);

Route::get('/messages', [MessageController::class, 'conversations']);
Route::get('/traveler/dashboard', [TravelerDashboardController::class, 'index']);
Route::get('/immo/dashboard', [ImmoDashboardController::class, 'dashboard']);
Route::get('/auto/dashboard', [DashboardController::class, 'autoDashboard']);
Route::get('/auto/cars', [CarController::class, 'myCars']);
Route::post('/auto/cars', [CarController::class, 'store']);
Route::get('/immo/my-properties', [PropertyController::class, 'myProperties']);



// ==========================================
// 8. Messagerie Chauffeurs & Routes Protégées Sanctum
// ==========================================
Route::middleware('auth:sanctum')->group(function () {
    // Favoris & Espace Client protégés par Sanctum
    Route::get('/client/dashboard', [ClientDashboardController::class, 'dashboard']);
    Route::get('/client/stays', [ClientDashboardController::class, 'stays']);
    Route::get('/client/stays/export', [ClientDashboardController::class, 'exportCsvStays']);
    Route::get('/client/stays/export-csv', [ClientDashboardController::class, 'exportCsvStays']);
    Route::get('/client/stays/{id}', [ClientDashboardController::class, 'stayDetail']);
    Route::match(['post', 'patch'], '/client/stays/{id}/cancel', [ClientDashboardController::class, 'cancelStay']);
    Route::post('/client/stays/{id}/conversation', [ClientDashboardController::class, 'stayConversation']);

    // Alias routes Traveler
    Route::get('/traveler/stays', [ClientDashboardController::class, 'stays']);
    Route::get('/traveler/stays/export', [ClientDashboardController::class, 'exportCsvStays']);
    Route::get('/traveler/stays/{id}', [ClientDashboardController::class, 'stayDetail']);
    Route::match(['post', 'patch'], '/traveler/stays/{id}/cancel', [ClientDashboardController::class, 'cancelStay']);
    Route::post('/traveler/stays/{id}/conversation', [ClientDashboardController::class, 'stayConversation']);

    Route::get('/client/cars', [ClientDashboardController::class, 'cars']);
    Route::post('/client/cars', [ClientDashboardController::class, 'bookCar']);
    Route::get('/client/cars/export', [ClientDashboardController::class, 'exportCsvCars']);
    Route::get('/client/cars/export-csv', [ClientDashboardController::class, 'exportCsvCars']);
    Route::get('/client/cars/{id}', [ClientDashboardController::class, 'carDetail']);
    Route::match(['post', 'patch'], '/client/cars/{id}/cancel', [ClientDashboardController::class, 'cancelCar']);
    Route::post('/client/cars/{id}/conversation', [ClientDashboardController::class, 'carConversation']);

    // Alias routes Traveler Car Rentals
    Route::get('/traveler/car-rentals', [ClientDashboardController::class, 'cars']);
    Route::post('/traveler/car-rentals', [ClientDashboardController::class, 'bookCar']);
    Route::get('/traveler/car-rentals/export', [ClientDashboardController::class, 'exportCsvCars']);
    Route::get('/traveler/car-rentals/{id}', [ClientDashboardController::class, 'carDetail']);
    Route::match(['post', 'patch'], '/traveler/car-rentals/{id}/cancel', [ClientDashboardController::class, 'cancelCar']);
    Route::post('/traveler/car-rentals/{id}/conversation', [ClientDashboardController::class, 'carConversation']);
    Route::get('/client/bookings', [ClientDashboardController::class, 'dashboard']);
    Route::get('/client/payments', [ClientDashboardController::class, 'payments']);
    Route::get('/client/payments/export', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/client/payments/export-csv', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/client/payments/{id}/receipt', [ClientDashboardController::class, 'receipt']);
    Route::get('/traveler/payments', [ClientDashboardController::class, 'payments']);
    Route::get('/traveler/payments/export', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/traveler/payments/export-csv', [ClientDashboardController::class, 'exportCsvPayments']);
    Route::get('/traveler/payments/{id}/receipt', [ClientDashboardController::class, 'receipt']);
    Route::get('/client/payment-cards', [ClientDashboardController::class, 'paymentCards']);
    Route::post('/client/payment-cards', [ClientDashboardController::class, 'storePaymentCard']);
    Route::delete('/client/payment-cards/{id}', [ClientDashboardController::class, 'deletePaymentCard']);
    Route::patch('/client/payment-cards/{id}/default', [ClientDashboardController::class, 'setDefaultPaymentCard']);
    Route::get('/traveler/payment-cards', [ClientDashboardController::class, 'paymentCards']);
    Route::post('/traveler/payment-cards', [ClientDashboardController::class, 'storePaymentCard']);
    Route::delete('/traveler/payment-cards/{id}', [ClientDashboardController::class, 'deletePaymentCard']);
    Route::patch('/traveler/payment-cards/{id}/default', [ClientDashboardController::class, 'setDefaultPaymentCard']);

    // Paramètres & Profil Voyageur
    Route::get('/traveler/settings', [ClientDashboardController::class, 'settings']);
    Route::match(['put', 'patch', 'post'], '/traveler/settings/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/traveler/settings/password', [ClientDashboardController::class, 'updatePassword']);
    Route::delete('/traveler/account', [ClientDashboardController::class, 'deleteAccount']);

    // Alias routes Client & User Profile
    Route::get('/client/settings', [ClientDashboardController::class, 'settings']);
    Route::get('/client/profile', [ClientDashboardController::class, 'settings']);
    Route::get('/user/profile', [ClientDashboardController::class, 'settings']);
    Route::match(['put', 'patch', 'post'], '/client/settings/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/client/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/user/profile', [ClientDashboardController::class, 'updateProfile']);
    Route::match(['put', 'patch', 'post'], '/client/settings/password', [ClientDashboardController::class, 'updatePassword']);
    Route::match(['put', 'patch', 'post'], '/client/profile/password', [ClientDashboardController::class, 'updatePassword']);
    Route::delete('/client/account', [ClientDashboardController::class, 'deleteAccount']);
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

    Route::post('/admin/users/promote-gmail', [AdminDashboardController::class, 'promoteAdminByGmail']);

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
