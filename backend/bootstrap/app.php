<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

if (class_exists('Illuminate\Foundation\Application')) {
    return Application::configure(basePath: dirname(__DIR__))
        ->withRouting(
            web: __DIR__.'/../routes/web.php',
            api: __DIR__.'/../routes/api.php',
            commands: __DIR__.'/../routes/console.php',
            health: '/up',
        )
        ->withBroadcasting(
            __DIR__.'/../routes/channels.php',
            ['prefix' => 'api', 'middleware' => ['api', \App\Http\Middleware\AuthenticateBroadcast::class]]
        )
        ->withMiddleware(function (Middleware $middleware) {
            $middleware->trustProxies(at: '*');
            $middleware->statefulApi();
            $middleware->validateCsrfTokens(except: [
                'api/*',
                'broadcasting/*',
            ]);
            $middleware->alias([
                'role' => \App\Http\Middleware\EnsureRole::class,
                'admin.2fa' => \App\Http\Middleware\EnsureSuperAdminWithTwoFactor::class,
                'super_admin' => \App\Http\Middleware\EnsureSuperAdminWithTwoFactor::class,
            ]);
        })
        ->withExceptions(function (Exceptions $exceptions) {
            //
        })->create();
}
