<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $b = $this->resource;

        $gross = (float) ($b->gross_amount ?: ($b->total_price ?: ($b->total_amount ?: 0)));
        $commission = round((float) ($b->tiki_commission ?: ($b->commission_amount ?: ($gross * 0.08))), 2);
        $net = round((float) ($b->net_provider_amount ?: ($b->payout_amount ?: ($gross - $commission))), 2);
        $deposit = (float) ($b->deposit_amount ?: 0);

        $isCar = !empty($b->car_id) || !empty($b->car_name);
        $category = $isCar ? 'Véhicule' : 'Logement';

        $itemTitle = $isCar
            ? ($b->car ? trim(($b->car->brand ?? '') . ' ' . ($b->car->model ?? '')) : ($b->car_name ?: 'Véhicule'))
            : ($b->property ? ($b->property->name ?: $b->property->title) : ($b->property_name ?: 'Riad / Villa'));

        $clientName = trim(($b->first_name ?? '') . ' ' . ($b->last_name ?? ''));
        if (empty($clientName) && $b->user) {
            $clientName = $b->user->name;
        }

        $hostName = $b->host ? ($b->host->company_name ?: $b->host->name) : 'Partenaire Tiki';

        $status = $b->status ?: 'pending_host';
        $statusLabels = [
            'pending_host' => 'En attente validation hôte',
            'pending' => 'En attente',
            'confirmed' => 'Confirmée',
            'completed' => 'Terminée',
            'cancelled' => 'Annulée',
            'rejected' => 'Refusée',
        ];

        $escrowStatus = 'En attente validation hôte';
        if ($status === 'confirmed') $escrowStatus = 'Séquestre CMI bloqué';
        elseif ($status === 'completed') $escrowStatus = 'Libéré vers hôte';
        elseif (in_array($status, ['cancelled', 'rejected'])) $escrowStatus = 'Annulé / Remboursé';

        $startFormatted = $b->arrival_date ? Carbon::parse($b->arrival_date)->format('d M. Y') : '14 Nov. 2026';
        $endFormatted = $b->departure_date ? Carbon::parse($b->departure_date)->format('d M. Y') : '18 Nov. 2026';

        return [
            'id' => $b->id,
            'raw_id' => $b->id,
            'booking_id' => $b->id,
            'reference' => $b->reference ?: ('#TK-' . $b->id),
            'category' => $category,
            'category_label' => $category,
            'item_title' => $itemTitle,
            'property_title' => !$isCar ? $itemTitle : null,
            'car_title' => $isCar ? $itemTitle : null,
            'client_name' => $clientName ?: 'Voyageur Tiki',
            'traveler' => $clientName ?: 'Voyageur Tiki',
            'host_name' => $hostName,
            'host_id' => $b->host_id,
            'user_id' => $b->user_id,
            'property_id' => $b->property_id,
            'car_id' => $b->car_id,
            'email' => $b->email ?: ($b->user?->email ?: 'voyageur@tiki.ma'),
            'phone' => $b->phone ?: ($b->user?->phone ?: '+212 6 00 00 00 00'),
            'gross_amount' => $gross,
            'gross' => $gross,
            'total_price' => $gross,
            'total_amount' => $gross,
            'commission_tiki' => $commission,
            'tiki_commission' => $commission,
            'tikiCommission' => $commission,
            'commission_amount' => $commission,
            'net_host_payout' => $net,
            'net_provider_amount' => $net,
            'netHost' => $net,
            'netFleet' => $net,
            'payout_amount' => $net,
            'deposit_amount' => $deposit,
            'deposit' => $deposit,
            'depositCaptured' => $deposit,
            'escrow_status' => $escrowStatus,
            'status' => $status,
            'statusLabel' => $statusLabels[$status] ?? ucfirst($status),
            'payoutStatus' => $b->payout_status ?: 'en_attente',
            'payout_status' => $b->payout_status ?: 'en_attente',
            'car' => $b->relationLoaded('car') && $b->car ? new CarResource($b->car) : ($b->car ? new CarResource($b->car) : null),
            'property' => $b->relationLoaded('property') && $b->property ? new PropertyResource($b->property) : ($b->property ? new PropertyResource($b->property) : null),
            'start' => $startFormatted,
            'end' => $endFormatted,
            'dates' => "{$startFormatted} — {$endFormatted}",
            'nights' => $b->nights ?: 5,
            'duration' => ($b->nights ?: 5) . ($isCar ? ' jours' : ' nuits'),
            'guests_count' => $b->guests_count ?: 2,
            'pickup_location' => $b->pickup_location ?: 'Aéroport Marrakech Menara (RAK)',
            'contract_url' => url('/api/bookings/' . ($b->reference ?: $b->id) . '/contract'),
            'created_at' => $b->created_at ? $b->created_at->toIso8601String() : null,
        ];
    }
}
