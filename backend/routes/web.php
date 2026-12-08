<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\SocialAuthController;
use App\Http\Controllers\Auth\GoogleAuthController;

Route::get('/', function () {
    return response()->json([
        'app' => 'Tiki.ma API (Laravel)',
        'version' => '1.0.0',
        'status' => 'operational',
        'endpoints' => '/api',
    ]);
});

// Authentification Google OAuth (Sanctum SPA Session)
Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GoogleAuthController::class, 'handleGoogleCallback']);

// Routes OAuth génériques (Facebook, etc.)
Route::get('/auth/{provider}/redirect', [SocialAuthController::class, 'redirect']);
Route::get('/auth/{provider}/callback', [SocialAuthController::class, 'callback']);

