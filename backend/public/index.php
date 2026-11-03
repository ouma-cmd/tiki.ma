<?php

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Vérification de la présence de vendor
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

if (file_exists(__DIR__.'/../vendor/autoload.php')) {
    require __DIR__.'/../vendor/autoload.php';
    $app = require_once __DIR__.'/../bootstrap/app.php';
    $kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
    $response = $kernel->handle(
        $request = Request::capture()
    )->send();
    $kernel->terminate($request, $response);
} else {
    // Si vendor n'est pas encore installé via composer
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'message' => 'Tiki.ma Laravel Backend - Veuillez exécuter "composer install" pour initialiser les dépendances PHP.',
        'status' => 'waiting_composer_install',
        'php_version' => PHP_VERSION,
        'database' => 'MySQL (tiki_ma)',
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
