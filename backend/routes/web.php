<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'app' => 'Tiki.ma API (Laravel)',
        'version' => '1.0.0',
        'status' => 'operational',
        'endpoints' => '/api',
    ]);
});
