<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\SocialAuthController;

Route::get('/', function () {
    return response()->json([
        'app' => 'Tiki.ma API (Laravel)',
        'version' => '1.0.0',
        'status' => 'operational',
        'endpoints' => '/api',
    ]);
});

// Routes OAuth directes (Google & Facebook)
Route::get('/auth/{provider}/redirect', [SocialAuthController::class, 'redirect']);
Route::get('/auth/{provider}/callback', [SocialAuthController::class, 'callback']);

