<?php

namespace App\Services;

use App\Models\Booking;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class PayPalService
{
    public function getBaseUrl(): string
    {
        $mode = strtolower((string) config('services.paypal.mode', 'sandbox'));
        return $mode === 'live'
            ? 'https://api-m.paypal.com'
            : 'https://api-m.sandbox.paypal.com';
    }

    /**
     * Calcule côté serveur le montant attendu en MAD (acompte 30% ou total) et sa conversion PayPal.
     */
    public function computeExpectedAmount(Booking $booking): array
    {
        $totalMad = (float) ($booking->gross_amount ?: ($booking->total_price ?: ($booking->total_amount ?: 0)));
        $depositMad = (float) ($booking->deposit_amount ?: round($totalMad * 0.30, 2));
        $payableMad = $depositMad > 0 ? $depositMad : $totalMad;

        if ($payableMad <= 0) {
            throw new RuntimeException('Montant de réservation invalide pour un paiement PayPal.');
        }

        $currency = strtoupper((string) config('services.paypal.currency', 'EUR'));
        $rate = (float) config('services.paypal.mad_to_eur_rate', 0.092);
        if ($rate <= 0) {
            $rate = 0.092;
        }

        $converted = $currency === 'MAD'
            ? round($payableMad, 2)
            : max(0.01, round($payableMad * $rate, 2));

        return [
            'amount_mad' => round($payableMad, 2),
            'amount_paypal' => number_format($converted, 2, '.', ''),
            'currency' => $currency,
        ];
    }

    public function getAccessToken(): string
    {
        $clientId = trim((string) config('services.paypal.client_id'));
        $clientSecret = trim((string) config('services.paypal.client_secret'));

        if ($clientId === '' || $clientSecret === '') {
            throw new RuntimeException('Configuration PayPal Sandbox manquante : renseignez PAYPAL_SANDBOX_CLIENT_ID et PAYPAL_SANDBOX_CLIENT_SECRET dans backend/.env.');
        }

        $response = Http::asForm()
            ->withBasicAuth($clientId, $clientSecret)
            ->timeout(20)
            ->post($this->getBaseUrl() . '/v1/oauth2/token', [
                'grant_type' => 'client_credentials',
            ]);

        if (!$response->successful()) {
            throw new RuntimeException('Impossible d’authentifier la passerelle PayPal Sandbox.');
        }

        $token = $response->json('access_token');
        if (!$token) {
            throw new RuntimeException('Jeton d’accès PayPal Sandbox manquant dans la réponse.');
        }

        return (string) $token;
    }

    public function createOrder(Booking $booking, string $returnUrl, string $cancelUrl): array
    {
        $amounts = $this->computeExpectedAmount($booking);
        $accessToken = $this->getAccessToken();

        $payload = [
            'intent' => 'CAPTURE',
            'purchase_units' => [
                [
                    'reference_id' => (string) ($booking->reference ?: ('BK-' . $booking->id)),
                    'description' => 'Acompte réservation Tiki.ma #' . ($booking->reference ?: $booking->id),
                    'amount' => [
                        'currency_code' => $amounts['currency'],
                        'value' => $amounts['amount_paypal'],
                    ],
                ],
            ],
            'application_context' => [
                'brand_name' => 'Tiki.ma',
                'landing_page' => 'LOGIN',
                'user_action' => 'PAY_NOW',
                'return_url' => $returnUrl,
                'cancel_url' => $cancelUrl,
            ],
        ];

        $response = Http::withToken($accessToken)
            ->acceptJson()
            ->timeout(20)
            ->post($this->getBaseUrl() . '/v2/checkout/orders', $payload);

        if (!$response->successful()) {
            $errMsg = $response->json('message') ?: 'Erreur lors de la création de la commande PayPal.';
            throw new RuntimeException($errMsg);
        }

        $data = $response->json();
        $approveUrl = null;
        foreach (($data['links'] ?? []) as $link) {
            if (($link['rel'] ?? '') === 'approve') {
                $approveUrl = $link['href'] ?? null;
                break;
            }
        }

        return [
            'order_id' => $data['id'] ?? null,
            'status' => $data['status'] ?? 'CREATED',
            'approve_url' => $approveUrl,
            'amount_mad' => $amounts['amount_mad'],
            'amount_paypal' => $amounts['amount_paypal'],
            'currency' => $amounts['currency'],
        ];
    }

    public function captureOrder(string $orderId): array
    {
        $accessToken = $this->getAccessToken();

        $response = Http::withToken($accessToken)
            ->acceptJson()
            ->withHeaders(['Content-Type' => 'application/json'])
            ->timeout(20)
            ->post($this->getBaseUrl() . "/v2/checkout/orders/{$orderId}/capture", (object) []);

        if (!$response->successful()) {
            $errMsg = $response->json('message') ?: 'Échec de la capture du paiement PayPal.';
            throw new RuntimeException($errMsg);
        }

        $data = $response->json();
        $unit = $data['purchase_units'][0] ?? [];
        $capture = $unit['payments']['captures'][0] ?? [];

        return [
            'order_id' => $data['id'] ?? $orderId,
            'status' => $data['status'] ?? ($capture['status'] ?? 'UNKNOWN'),
            'capture_id' => $capture['id'] ?? ($data['id'] ?? $orderId),
            'amount_value' => $capture['amount']['value'] ?? null,
            'currency_code' => $capture['amount']['currency_code'] ?? null,
            'payer_email' => $data['payer']['email_address'] ?? null,
        ];
    }
}
