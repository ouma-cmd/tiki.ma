<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Google, Facebook, etc.
    |
    */

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', env('APP_URL', 'http://localhost:8000') . '/auth/google/callback'),
    ],

    'facebook' => [
        'client_id' => env('FACEBOOK_CLIENT_ID'),
        'client_secret' => env('FACEBOOK_CLIENT_SECRET'),
        'redirect' => env('FACEBOOK_REDIRECT_URI', env('APP_URL', 'http://127.0.0.1:8000') . '/api/auth/facebook/callback'),
    ],

    'brevo' => [
        'key' => env('BREVO_API_KEY'),
        'smtp_host' => env('MAIL_HOST', 'smtp-relay.brevo.com'),
        'smtp_port' => env('MAIL_PORT', 587),
        'smtp_username' => env('BREVO_SMTP_LOGIN', env('MAIL_USERNAME')),
        'smtp_password' => env('BREVO_SMTP_KEY', env('MAIL_PASSWORD')),
        'sender_email' => env('MAIL_FROM_ADDRESS'),
        'sender_name' => env('MAIL_FROM_NAME', 'Tiki.ma'),
    ],

    'paypal' => [
        'mode' => env('PAYPAL_MODE', 'sandbox'),
        'client_id' => env('PAYPAL_SANDBOX_CLIENT_ID', env('PAYPAL_CLIENT_ID')),
        'client_secret' => env('PAYPAL_SANDBOX_CLIENT_SECRET', env('PAYPAL_CLIENT_SECRET')),
        'currency' => env('PAYPAL_CURRENCY', 'EUR'),
        'mad_to_eur_rate' => (float) env('PAYPAL_MAD_TO_EUR_RATE', 0.092),
    ],

];
