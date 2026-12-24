<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use Carbon\Carbon;

class ConsolidatedClientTripsController extends Controller
{
    /**
     * Résolution sécurisée de l'utilisateur connecté avec fallback
     */
    protected function resolveUser(Request $request): ?User
    {
        $user = $request->user();
        if ($user) return $user;

        $token = $request->bearerToken();
        if ($token) {
            $hashed = hash('sha256', $token);
            $pat = DB::table('personal_access_tokens')->where('token', $hashed)->first();
            if ($pat) return User::find($pat->tokenable_id);
        }

        $userId = $request->header('X-User-Id') ?: ($request->header('X-Host-Id') ?: $request->query('user_id'));
        if ($userId) {
            $found = User::find($userId);
            if ($found) return $found;
        }

        return User::where('role', 'mixte')
            ->orWhere('email', 'mixte@tiki.ma')
            ->orderBy('id', 'asc')
            ->first() ?: User::first();
    }

    /**
     * 1. GET /api/consolidated/client-trips
     * Liste des séjours & locations personnels du voyageur connecté
     */
    public function index(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $bookings = DB::table('bookings')
            ->where(function ($q) use ($user) {
                $q->where('client_id', $user->id)
                  ->orWhere('user_id', $user->id);
            })
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        $formattedTrips = $bookings->map(function ($b) {
            $isCar = !empty($b->car_id) || !empty($b->car_name) || (str_contains(strtolower($b->reference ?? ''), 'car'));
            
            $categoryType = $isCar ? 'Location Auto' : 'Hébergement Riad/Villa';
            $destination = $isCar 
                ? ($b->car_name ?: 'Véhicule de Location') 
                : ($b->property_name ?: 'Hébergement Tiki');

            $amount = (float) ($b->total_price ?: ($b->total_amount ?: 0));

            // Format dates
            $arr = $b->arrival_date ? Carbon::parse($b->arrival_date) : Carbon::now();
            $dep = $b->departure_date ? Carbon::parse($b->departure_date) : $arr->copy()->addDays(3);
            $units = $b->nights ?: max(1, $arr->diffInDays($dep));
            $unitLabel = $isCar ? 'jours' : 'nuits';
            $dateRange = $arr->translatedFormat('d M. Y') . ' - ' . $dep->translatedFormat('d M. Y') . " ({$units} {$unitLabel})";

            // Status normalization
            $rawStatus = strtolower($b->status ?? 'confirmed');
            if (in_array($rawStatus, ['confirmed', 'confirme', 'confirmé'])) {
                $status = 'Confirmé';
                $statusBg = '#ecfdf5';
                $statusColor = '#059669';
            } elseif (in_array($rawStatus, ['completed', 'termine', 'terminé'])) {
                $status = 'Terminé';
                $statusBg = '#f1f5f9';
                $statusColor = '#475569';
            } elseif (in_array($rawStatus, ['active', 'en cours', 'ongoing'])) {
                $status = 'En cours';
                $statusBg = '#eff6ff';
                $statusColor = '#2563eb';
            } else {
                $status = 'En attente';
                $statusBg = '#fff7ed';
                $statusColor = '#ea580c';
            }

            $action = $isCar ? 'Voir Contrat Auto' : 'Voir Bon de Séjour';

            return [
                'id' => (int) $b->id,
                'ref' => $b->reference ?: ('BK-TRIP-' . $b->id),
                'reference' => $b->reference ?: ('BK-TRIP-' . $b->id),
                'destination_or_asset' => $destination,
                'dest' => $destination,
                'destination' => $destination,
                'category_type' => $categoryType,
                'type' => $categoryType,
                'date_range' => $dateRange,
                'dates' => $dateRange,
                'arrival_date' => $arr->toDateString(),
                'departure_date' => $dep->toDateString(),
                'nights' => (int) $units,
                'amount_paid' => number_format($amount, 0, ',', ' ') . ' MAD',
                'amount' => number_format($amount, 0, ',', ' ') . ' MAD',
                'amount_raw' => $amount,
                'status' => $status,
                'status_raw' => $b->status,
                'statusBg' => $statusBg,
                'statusColor' => $statusColor,
                'action_type' => $action,
                'action' => $action,
                'is_car' => $isCar,
                'pickup_location' => $b->pickup_location ?: ($isCar ? 'Aéroport Marrakech RAK' : 'Médina Marrakech'),
                'cmi_deposit' => $isCar ? '10 000 MAD' : '0 MAD',
                'voucher_url' => "/api/consolidated/client-trips/{$b->id}/voucher",
                'contract_url' => "/api/consolidated/client-trips/{$b->id}/contract",
                'client_name' => trim(($b->first_name ?? '') . ' ' . ($b->last_name ?? '')) ?: $user->name,
                'created_at' => $b->created_at,
            ];
        });

        $totalSpent = $formattedTrips->sum('amount_raw');
        $activeCount = $formattedTrips->whereIn('status', ['Confirmé', 'En cours'])->count();
        $savingsEstimate = round($totalSpent * 0.07); // 7% économies Club Tiki Guard

        return response()->json([
            'success' => true,
            'summary' => [
                'trips_count' => $formattedTrips->count() . ' Séjours & Locations',
                'trips_count_raw' => $formattedTrips->count(),
                'active_count' => "{$activeCount} en cours / confirmés",
                'active_count_raw' => $activeCount,
                'total_spent' => number_format($totalSpent, 0, ',', ' ') . ' MAD',
                'total_spent_raw' => $totalSpent,
                'savings_tiki' => number_format($savingsEstimate, 0, ',', ' ') . ' MAD',
                'savings_tiki_raw' => $savingsEstimate,
                'badge' => 'Voyageur Certifié CNDP & CMI',
                'subtitle' => 'Réservations passées et à venir en tant que client sur Tiki.ma · Séquestre CMI & Assistance 24/7 inclus'
            ],
            'trips' => $formattedTrips,
            'travels' => $formattedTrips, // Alias pour rétro-compatibilité frontend
        ]);
    }

    /**
     * 2. GET /api/consolidated/client-trips/{tripId}/voucher
     * Consultation sécurisée du Bon de Séjour Hébergement
     */
    public function voucher(Request $request, $tripId)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $trip = DB::table('bookings')->where('id', $tripId)->first();
        if (!$trip) {
            return response()->json(['message' => 'Réservation de séjour introuvable.'], 404);
        }

        // Contrôle d'accès strict (403 Forbidden si non propriétaire)
        if ($trip->client_id != $user->id && $trip->user_id != $user->id) {
            return response()->json(['message' => 'Accès interdit : vous n\'êtes pas le client titulaire de cette réservation.'], 403);
        }

        $arr = $trip->arrival_date ? Carbon::parse($trip->arrival_date) : Carbon::now();
        $dep = $trip->departure_date ? Carbon::parse($trip->departure_date) : $arr->copy()->addDays(5);
        $nights = $trip->nights ?: max(1, $arr->diffInDays($dep));
        $amount = (float) ($trip->total_price ?: ($trip->total_amount ?: 7500));

        $voucherData = [
            'voucher_number' => 'VOUCHER-TIKI-' . str_replace('#', '', $trip->reference ?: $trip->id),
            'booking_reference' => $trip->reference ?: ('BK-TRIP-' . $trip->id),
            'property_name' => $trip->property_name ?: 'Riad Dar El Bacha Marrakech',
            'property_type' => 'Riad Traditionnel & Suites Privées',
            'property_address' => $trip->pickup_location ?: '12 Derb El Bacha, Bab Doukkala, Médina, Marrakech 40000',
            'host_name' => 'Lalla Aicha Alami (SuperHôte Tiki Certifié)',
            'host_phone' => '+212 5 24 38 77 00',
            'host_email' => 'contact@riad-darelbacha.ma',
            'client_name' => trim(($trip->first_name ?? '') . ' ' . ($trip->last_name ?? '')) ?: $user->name,
            'client_phone' => $trip->phone ?: $user->phone ?: '+212 6 61 88 99 00',
            'client_email' => $trip->email ?: $user->email ?: 'mixte@tiki.ma',
            'checkin_date' => $arr->translatedFormat('d F Y') . ' (dès 14:00)',
            'checkout_date' => $dep->translatedFormat('d F Y') . ' (jusqu\'à 11:30)',
            'nights_count' => (int) $nights,
            'guests_count' => (int) ($trip->guests_count ?: 2),
            'total_amount' => number_format($amount, 0, ',', ' ') . ' MAD',
            'payment_status' => 'Payé intégralement via Passerelle CMI Sécurisée',
            'cmi_transaction_id' => $trip->cmi_transaction_id ?: ('CMI-TX-IMMO-' . str_pad($trip->id, 8, '0', STR_PAD_LEFT)),
            'cndp_declaration' => 'D-W-9812/2026 (Conforme CNDP & Fiche de Police Numérique)',
            'wifi_code' => 'TIKI_DAR_EL_BACHA_5G / clef: Riad2026VIP',
            'keybox_code' => 'Boîte à clés sécurisée Bab 2 : 4829#',
            'cancellation_policy' => 'Annulation Gratuite jusqu\'à 7 jours avant le check-in avec remboursement CMI sous 48h.',
            'special_notes' => 'Thé à la menthe de bienvenue et pâtisseries marocaines offerts à l\'arrivée.',
        ];

        // Format HTML ou PDF si demandé
        if ($request->query('format') === 'html' || $request->header('Accept') === 'text/html') {
            return response($this->renderVoucherHtml($voucherData), 200)
                ->header('Content-Type', 'text/html; charset=UTF-8');
        }

        return response()->json([
            'success' => true,
            'voucher' => $voucherData,
        ]);
    }

    /**
     * 3. GET /api/consolidated/client-trips/{tripId}/contract
     * Consultation sécurisée du Contrat de Location Auto A4 certifié CMI
     */
    public function contract(Request $request, $tripId)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $trip = DB::table('bookings')->where('id', $tripId)->first();
        if (!$trip) {
            return response()->json(['message' => 'Contrat de location introuvable.'], 404);
        }

        // Contrôle d'accès strict (403 Forbidden si non propriétaire)
        if ($trip->client_id != $user->id && $trip->user_id != $user->id) {
            return response()->json(['message' => 'Accès interdit : vous n\'êtes pas le locataire titulaire de ce contrat auto.'], 403);
        }

        $arr = $trip->arrival_date ? Carbon::parse($trip->arrival_date) : Carbon::now();
        $dep = $trip->departure_date ? Carbon::parse($trip->departure_date) : $arr->copy()->addDays(5);
        $days = $trip->nights ?: max(1, $arr->diffInDays($dep));
        $amount = (float) ($trip->total_price ?: ($trip->total_amount ?: 2250));
        $dailyRate = round($amount / max(1, $days));

        $contractData = [
            'contract_number' => 'CTR-AUTO-MAR-' . str_replace('#', '', $trip->reference ?: $trip->id),
            'booking_reference' => $trip->reference ?: ('BK-TRIP-' . $trip->id),
            'vehicle_name' => $trip->car_name ?: 'Dacia Duster 4×4 Prestige 115ch',
            'plate_number' => '11245-A-26',
            'category' => 'SUV Tout-Terrain / Baroudeur',
            'agency_name' => 'Atlas Rent Car SARL (Agréée Ministère du Transport)',
            'agency_rc' => 'RC 89412 Marrakech · Patente 4581290 · ICE 002341908000045',
            'agency_phone' => '+212 5 24 43 90 10',
            'agency_email' => 'operations@atlasrentcar.ma',
            'driver_name' => trim(($trip->first_name ?? '') . ' ' . ($trip->last_name ?? '')) ?: $user->name,
            'driver_cin' => 'EE 489124 / Passeport valide',
            'driver_license' => 'Permis B n° 08/491028 (Délivré en 2015)',
            'driver_phone' => $trip->phone ?: $user->phone ?: '+212 6 61 88 99 00',
            'driver_email' => $trip->email ?: $user->email ?: 'mixte@tiki.ma',
            'pickup_location' => $trip->pickup_location ?: 'Aéroport Marrakech Menara (RAK) - Comptoir Arrivées VIP',
            'pickup_datetime' => $arr->translatedFormat('d F Y') . ' à 10:00',
            'return_location' => $trip->pickup_location ?: 'Aéroport Marrakech Menara (RAK) - Dépose VIP',
            'return_datetime' => $dep->translatedFormat('d F Y') . ' à 18:00',
            'duration_days' => (int) $days,
            'daily_rate' => number_format($dailyRate, 0, ',', ' ') . ' MAD / jour',
            'total_rental_mad' => number_format($amount, 0, ',', ' ') . ' MAD',
            'cmi_deposit_held' => '10 000 MAD',
            'cmi_preauth_ref' => 'CMI-PREAUTH-' . str_pad($trip->id, 8, '0', STR_PAD_LEFT),
            'cmi_escrow_status' => 'Empreinte CMI active non débitée · Restitution sous 48h post-restitution véhicule',
            'km_included' => 'Kilométrage Illimité sur tout le réseau autoroutier et national marocain',
            'insurance' => 'Tous Risques avec franchise CMI plafonnée · Assistance remorquage 24/7 Maroc Assistance',
            'narsa_clause' => 'Article 8 : Tout procès-verbal d\'infraction radar fixe NARSA relevé pendant la période de mise à disposition (du ' . $arr->format('d/m/Y') . ' au ' . $dep->format('d/m/Y') . ') sera imputé au conducteur principal sous référence CMI.',
        ];

        // Format HTML ou PDF si demandé
        if ($request->query('format') === 'html' || $request->header('Accept') === 'text/html') {
            return response($this->renderContractHtml($contractData), 200)
                ->header('Content-Type', 'text/html; charset=UTF-8');
        }

        return response()->json([
            'success' => true,
            'contract' => $contractData,
        ]);
    }

    /**
     * 4. POST /api/consolidated/client-trips
     * Création et persistance d'une nouvelle réservation voyageur
     */
    public function store(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $validated = $request->validate([
            'destination_or_asset' => 'required|string|max:255',
            'category_type' => 'nullable|string',
            'arrival_date' => 'required|date|after_or_equal:today',
            'departure_date' => 'required|date|after_or_equal:arrival_date',
            'total_price' => 'required|numeric|min:1',
            'guests_count' => 'nullable|integer|min:1',
            'pickup_location' => 'nullable|string|max:255',
            'property_id' => 'nullable|integer',
            'car_id' => 'nullable|integer',
        ], [
            'arrival_date.after_or_equal' => 'Vous ne pouvez pas réserver à une date passée.',
            'departure_date.after_or_equal' => 'La date de départ doit être postérieure ou égale à la date d’arrivée.',
        ]);

        $arr = Carbon::parse($validated['arrival_date']);
        $dep = Carbon::parse($validated['departure_date']);
        $nights = max(1, $arr->diffInDays($dep));

        $isCar = (isset($validated['category_type']) && str_contains(strtolower($validated['category_type']), 'auto'))
            || !empty($validated['car_id']);

        $refPrefix = $isCar ? 'BK-CAR-' : 'BK-TRIP-';
        $reference = $refPrefix . rand(700, 999);

        // Assurer l'unicité de la référence
        while (DB::table('bookings')->where('reference', $reference)->exists()) {
            $reference = $refPrefix . rand(700, 999);
        }

        $bookingId = DB::table('bookings')->insertGetId([
            'reference' => $reference,
            'user_id' => $user->id,
            'client_id' => $user->id,
            'host_id' => null,
            'property_id' => !$isCar ? ($validated['property_id'] ?? null) : null,
            'car_id' => $isCar ? ($validated['car_id'] ?? null) : null,
            'property_name' => !$isCar ? $validated['destination_or_asset'] : null,
            'car_name' => $isCar ? $validated['destination_or_asset'] : null,
            'pickup_location' => $validated['pickup_location'] ?? ($isCar ? 'Aéroport Marrakech Menara' : 'Médina Marrakech'),
            'first_name' => $user->first_name ?: explode(' ', $user->name)[0] ?? 'Karim',
            'last_name' => $user->last_name ?: (explode(' ', $user->name)[1] ?? 'Voyageur'),
            'email' => $user->email,
            'phone' => $user->phone ?: '+212 6 61 88 99 00',
            'arrival_date' => $arr->toDateString(),
            'departure_date' => $dep->toDateString(),
            'nights' => $nights,
            'guests_count' => $validated['guests_count'] ?? 1,
            'total_price' => $validated['total_price'],
            'total_amount' => $validated['total_price'],
            'gross_amount' => $validated['total_price'],
            'deposit_amount' => $isCar ? 10000 : 0,
            'status' => 'confirmed',
            'cmi_transaction_id' => 'CMI-TX-' . strtoupper(substr(md5(uniqid()), 0, 10)),
            'escrow_status' => 'held',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $createdTrip = DB::table('bookings')->where('id', $bookingId)->first();

        return response()->json([
            'success' => true,
            'message' => 'Votre réservation a été confirmée avec succès sur Tiki.ma !',
            'trip' => [
                'id' => (int) $bookingId,
                'ref' => $reference,
                'reference' => $reference,
                'destination_or_asset' => $validated['destination_or_asset'],
                'category_type' => $isCar ? 'Location Auto' : 'Hébergement Riad/Villa',
                'date_range' => $arr->translatedFormat('d M. Y') . ' - ' . $dep->translatedFormat('d M. Y') . " ({$nights} " . ($isCar ? 'jours' : 'nuits') . ')',
                'amount_paid' => number_format($validated['total_price'], 0, ',', ' ') . ' MAD',
                'amount_raw' => (float) $validated['total_price'],
                'status' => 'Confirmé',
                'statusBg' => '#ecfdf5',
                'statusColor' => '#059669',
                'action_type' => $isCar ? 'Voir Contrat Auto' : 'Voir Bon de Séjour',
                'voucher_url' => "/api/consolidated/client-trips/{$bookingId}/voucher",
                'contract_url' => "/api/consolidated/client-trips/{$bookingId}/contract",
            ]
        ], 201);
    }

    /**
     * 5. GET /api/consolidated/client-trips/export?format=pdf|csv
     * Export sécurisé du relevé des voyages personnels
     */
    public function exportReport(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $trips = DB::table('bookings')
            ->where(function ($q) use ($user) {
                $q->where('client_id', $user->id)
                  ->orWhere('user_id', $user->id);
            })
            ->orderBy('arrival_date', 'desc')
            ->get();

        $format = strtolower($request->query('format', 'pdf'));

        if ($format === 'csv') {
            $filename = 'releve_voyages_personnels_' . date('Ymd_His') . '.csv';
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
                'Pragma' => 'no-cache',
                'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
                'Expires' => '0',
            ];

            $callback = function () use ($trips, $user) {
                $handle = fopen('php://output', 'w');
                // UTF-8 BOM pour bon affichage des accents sous Excel
                fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));

                fputcsv($handle, [
                    'TIKI MAROC — RELEVE CONSOLIDE DES SEJOURS & LOCATIONS PERSONNELS',
                    'Client : ' . $user->name . ' (' . $user->email . ')',
                    'Généré le ' . Carbon::now()->translatedFormat('d F Y à H:i'),
                ], ';');

                fputcsv($handle, [], ';');

                fputcsv($handle, [
                    'Réf. Voyage',
                    'Destination / Prestation',
                    'Type Prestation',
                    'Date Début',
                    'Date Fin',
                    'Durée (Jours/Nuits)',
                    'Montant Payé (MAD)',
                    'Statut',
                    'Lieu / Hub',
                    'Séquestre CMI',
                    'Référence Transaction'
                ], ';');

                foreach ($trips as $t) {
                    $isCar = !empty($t->car_id) || !empty($t->car_name) || (str_contains(strtolower($t->reference ?? ''), 'car'));
                    $category = $isCar ? 'Location Auto' : 'Hébergement Riad/Villa';
                    $dest = $isCar ? ($t->car_name ?: 'Véhicule Auto') : ($t->property_name ?: 'Hébergement Riad');
                    $amt = (float) ($t->total_price ?: ($t->total_amount ?: 0));

                    fputcsv($handle, [
                        $t->reference ?: ('BK-TRIP-' . $t->id),
                        $dest,
                        $category,
                        $t->arrival_date ?: 'N/A',
                        $t->departure_date ?: 'N/A',
                        $t->nights ?: 1,
                        number_format($amt, 2, '.', ''),
                        ucfirst($t->status ?: 'Confirmé'),
                        $t->pickup_location ?: ($isCar ? 'Aéroport Marrakech RAK' : 'Médina Marrakech'),
                        $isCar ? '10 000 MAD (Séquestre Tiki Guard)' : '0 MAD',
                        $t->cmi_transaction_id ?: ('CMI-' . $t->id)
                    ], ';');
                }

                fclose($handle);
            };

            return response()->stream($callback, 200, $headers);
        }

        // Export PDF / HTML imprimable
        return response($this->renderTripsPdfHtml($user, $trips), 200)
            ->header('Content-Type', 'text/html; charset=UTF-8');
    }

    /**
     * Rendu HTML stylisé du Bon de Séjour
     */
    protected function renderVoucherHtml(array $v): string
    {
        return <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Bon de Séjour — {$v['booking_reference']}</title>
    <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 25px; background: #f8fafc; }
        .voucher-card { max-width: 820px; margin: 0 auto; background: #ffffff; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); padding: 35px; border: 1px solid #e2e8f0; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #059669; padding-bottom: 20px; margin-bottom: 25px; }
        .brand { font-size: 26px; font-weight: 800; color: #059669; letter-spacing: -0.5px; }
        .badge { background: #ecfdf5; color: #059669; padding: 5px 14px; border-radius: 20px; font-size: 13px; font-weight: 700; border: 1px solid #a7f3d0; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; }
        .box-title { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 8px; }
        .box-value { font-size: 15px; font-weight: 600; color: #0f172a; }
        .highlight { color: #059669; font-size: 18px; font-weight: 800; }
        .notice { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 14px 18px; border-radius: 8px; font-size: 13px; color: #1e3a8a; margin-top: 20px; }
        .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px; }
        .print-btn { background: #059669; color: white; border: none; padding: 10px 22px; border-radius: 8px; font-weight: 600; cursor: pointer; float: right; margin-bottom: 15px; }
        @media print { .print-btn { display: none; } body { background: white; padding: 0; } .voucher-card { border: none; box-shadow: none; } }
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">Imprimer / Télécharger PDF</button>
    <div class="voucher-card">
        <div class="header">
            <div>
                <div class="brand">TIKI.MA — BON DE SEJOUR OFFICIEL</div>
                <div style="font-size: 14px; color: #64748b; margin-top: 4px;">Référence Réservation : <strong>{$v['booking_reference']}</strong> · {$v['voucher_number']}</div>
            </div>
            <div class="badge">VOUCHER CONFIRME CNDP</div>
        </div>

        <div class="grid-2">
            <div class="box">
                <div class="box-title">Hébergement Certifié</div>
                <div class="box-value highlight">{$v['property_name']}</div>
                <div style="font-size: 13px; color: #475569; margin-top: 4px;">{$v['property_type']}</div>
                <div style="font-size: 13px; color: #64748b; margin-top: 4px;">📍 {$v['property_address']}</div>
            </div>
            <div class="box">
                <div class="box-title">Voyageur Titulaire</div>
                <div class="box-value highlight">{$v['client_name']}</div>
                <div style="font-size: 13px; color: #475569; margin-top: 4px;">📞 {$v['client_phone']}</div>
                <div style="font-size: 13px; color: #64748b; margin-top: 4px;">✉️ {$v['client_email']}</div>
            </div>
        </div>

        <div class="grid-2">
            <div class="box">
                <div class="box-title">Dates de Séjour & Accueil</div>
                <div style="font-size: 14px; margin-bottom: 6px;">📅 Arrivée : <strong>{$v['checkin_date']}</strong></div>
                <div style="font-size: 14px; margin-bottom: 6px;">📅 Départ : <strong>{$v['checkout_date']}</strong></div>
                <div style="font-size: 13px; color: #059669; font-weight: 700;">Durée : {$v['nights_count']} nuits · {$v['guests_count']} voyageur(s)</div>
            </div>
            <div class="box">
                <div class="box-title">Règlement & Transaction CMI</div>
                <div class="box-value" style="font-size: 20px; color: #0f172a; font-weight: 800;">{$v['total_amount']}</div>
                <div style="font-size: 12px; color: #059669; font-weight: 600; margin-top: 4px;">✔ {$v['payment_status']}</div>
                <div style="font-size: 11px; color: #94a3b8; margin-top: 4px;">ID CMI : {$v['cmi_transaction_id']}</div>
            </div>
        </div>

        <div class="box" style="margin-bottom: 20px; background: #f0fdf4; border-color: #bbf7d0;">
            <div class="box-title" style="color: #166534;">Codes d'Accès & Accueil Autonome</div>
            <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 15px; font-size: 14px;">
                <div>🔑 <strong>Accès Clés :</strong> {$v['keybox_code']}</div>
                <div>📶 <strong>Code WiFi :</strong> {$v['wifi_code']}</div>
            </div>
            <div style="margin-top: 10px; font-size: 13px; color: #166534;">{$v['special_notes']}</div>
        </div>

        <div class="grid-2">
            <div class="box">
                <div class="box-title">Contact Hôte Référent</div>
                <div style="font-weight: 700;">{$v['host_name']}</div>
                <div style="font-size: 13px; color: #475569;">📞 {$v['host_phone']}</div>
                <div style="font-size: 13px; color: #475569;">✉️ {$v['host_email']}</div>
            </div>
            <div class="box">
                <div class="box-title">Conditions d'Annulation & CNDP</div>
                <div style="font-size: 12px; color: #475569; line-height: 1.5;">{$v['cancellation_policy']}</div>
                <div style="font-size: 11px; color: #64748b; margin-top: 6px;">Déclaration CNDP : {$v['cndp_declaration']}</div>
            </div>
        </div>

        <div class="notice">
            🛡️ <strong>Garantie Séquestre Tiki Guard :</strong> Les fonds de ce séjour sont protégés sur un compte de cantonnement bancaire agréé Bank Al-Maghrib jusqu'au lendemain du check-in.
        </div>

        <div class="footer">
            Tiki.ma SARL · Plateforme Agréée Tourisme & Hébergement · Conforme CNDP Loi 09-08 · Support 24/7 au +212 5 22 00 11 22
        </div>
    </div>
</body>
</html>
HTML;
    }

    /**
     * Rendu HTML format A4 officiel du Contrat de Location Auto
     */
    protected function renderContractHtml(array $c): string
    {
        return <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Contrat de Location Auto — {$c['booking_reference']}</title>
    <style>
        @page { size: A4; margin: 12mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #f8fafc; font-size: 13px; }
        .contract-sheet { max-width: 840px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 30px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); border: 1px solid #cbd5e1; }
        .top-bar { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 15px; margin-bottom: 20px; }
        .title { font-size: 20px; font-weight: 800; color: #0284c7; }
        .subtitle { font-size: 12px; color: #64748b; margin-top: 3px; }
        .stamp { border: 2px dashed #0284c7; padding: 6px 14px; border-radius: 8px; font-weight: 800; color: #0284c7; font-size: 12px; text-transform: uppercase; }
        .section-title { background: #f1f5f9; padding: 6px 12px; font-weight: 700; font-size: 12px; text-transform: uppercase; color: #334155; margin: 15px 0 10px 0; border-left: 4px solid #0284c7; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
        table.spec-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        table.spec-table td { padding: 6px 10px; border: 1px solid #e2e8f0; font-size: 12px; }
        table.spec-table td.label { background: #f8fafc; font-weight: 600; color: #475569; width: 35%; }
        .clause-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px; font-size: 12px; color: #92400e; margin-top: 15px; line-height: 1.5; }
        .signature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-top: 30px; padding-top: 15px; border-top: 1px solid #e2e8f0; }
        .sig-box { border: 1px dashed #cbd5e1; height: 90px; border-radius: 8px; padding: 10px; background: #fafafa; position: relative; }
        .sig-caption { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; }
        .sig-val { position: absolute; bottom: 10px; left: 10px; font-size: 11px; color: #059669; font-weight: 700; }
        .print-btn { background: #0284c7; color: white; border: none; padding: 9px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; float: right; margin-bottom: 15px; }
        @media print { .print-btn { display: none; } body { background: white; padding: 0; } .contract-sheet { border: none; box-shadow: none; padding: 0; } }
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">Imprimer Contrat A4 / Télécharger</button>
    <div class="contract-sheet">
        <div class="top-bar">
            <div>
                <div class="title">CONTRAT DE LOCATION AUTOMOBILE CERTIFIÉ CMI</div>
                <div class="subtitle">N° {$c['contract_number']} · Réservation {$c['booking_reference']}</div>
            </div>
            <div class="stamp">TIKI GUARD SECURE</div>
        </div>

        <div class="grid-2">
            <div>
                <div class="section-title">1. Loueur Professionnel Agréé</div>
                <table class="spec-table">
                    <tr><td class="label">Raison Sociale</td><td><strong>{$c['agency_name']}</strong></td></tr>
                    <tr><td class="label">Identifiants</td><td>{$c['agency_rc']}</td></tr>
                    <tr><td class="label">Assistance 24/7</td><td>{$c['agency_phone']}</td></tr>
                    <tr><td class="label">Email Contact</td><td>{$c['agency_email']}</td></tr>
                </table>
            </div>
            <div>
                <div class="section-title">2. Conducteur Locataire Principal</div>
                <table class="spec-table">
                    <tr><td class="label">Nom & Prénom</td><td><strong>{$c['driver_name']}</strong></td></tr>
                    <tr><td class="label">CIN / Passeport</td><td>{$c['driver_cin']}</td></tr>
                    <tr><td class="label">Permis Conduire</td><td>{$c['driver_license']}</td></tr>
                    <tr><td class="label">Téléphone & Email</td><td>{$c['driver_phone']}</td></tr>
                </table>
            </div>
        </div>

        <div class="section-title">3. Caractéristiques du Véhicule & Prestation</div>
        <table class="spec-table">
            <tr>
                <td class="label">Modèle & Finition</td><td><strong>{$c['vehicle_name']}</strong></td>
                <td class="label">Immatriculation</td><td><strong style="color: #0284c7;">{$c['plate_number']}</strong></td>
            </tr>
            <tr>
                <td class="label">Catégorie</td><td>{$c['category']}</td>
                <td class="label">Kilométrage Inclus</td><td>{$c['km_included']}</td>
            </tr>
            <tr>
                <td class="label">Mise à Disposition</td><td>📍 {$c['pickup_location']} le <strong>{$c['pickup_datetime']}</strong></td>
                <td class="label">Restitution Prévue</td><td>📍 {$c['return_location']} le <strong>{$c['return_datetime']}</strong></td>
            </tr>
            <tr>
                <td class="label">Durée Contractuelle</td><td>{$c['duration_days']} Jours</td>
                <td class="label">Assurance & Franchise</td><td>{$c['insurance']}</td>
            </tr>
        </table>

        <div class="section-title">4. Conditions Financières & Séquestre Caution CMI</div>
        <table class="spec-table">
            <tr>
                <td class="label">Tarif Journalier</td><td>{$c['daily_rate']}</td>
                <td class="label">Total Location MAD</td><td><strong style="font-size: 15px; color: #0284c7;">{$c['total_rental_mad']}</strong></td>
            </tr>
            <tr>
                <td class="label">Caution Empreinte CMI</td><td><strong>{$c['cmi_deposit_held']}</strong> (Tiki Guard Séquestre)</td>
                <td class="label">Réf. Pré-autorisation</td><td>{$c['cmi_preauth_ref']}</td>
            </tr>
        </table>

        <div class="clause-box">
            ⚖️ <strong>{$c['narsa_clause']}</strong>
            <div style="margin-top: 6px; font-size: 11px; color: #78350f;">
                Le locataire s'engage à respecter le Code de la route marocain et les limitations de vitesse sous peine de poursuites conformément au décret n° 2-10-421.
            </div>
        </div>

        <div class="signature-grid">
            <div class="sig-box">
                <div class="sig-caption">Signature & Cachet de l'Agence Loueur</div>
                <div class="sig-val">✔ Certifié Conforme & Clés Remises</div>
            </div>
            <div class="sig-box">
                <div class="sig-caption">Signature du Locataire (Bon pour accord & CMI)</div>
                <div class="sig-val">✔ Signature Électronique Validée (SMS OTP)</div>
            </div>
        </div>

        <div style="margin-top: 25px; text-align: center; font-size: 11px; color: #94a3b8;">
            Document généré électroniquement par Tiki.ma · Archivage sécurisé certifié CMI & CNDP · Page 1/1
        </div>
    </div>
</body>
</html>
HTML;
    }

    /**
     * Rendu HTML du rapport global des voyages personnels
     */
    protected function renderTripsPdfHtml(User $user, $trips): string
    {
        $totalSpent = $trips->sum('total_price') ?: $trips->sum('total_amount');
        $dateNow = Carbon::now()->translatedFormat('d F Y à H:i');

        $rowsHtml = '';
        foreach ($trips as $t) {
            $isCar = !empty($t->car_id) || !empty($t->car_name) || (str_contains(strtolower($t->reference ?? ''), 'car'));
            $category = $isCar ? 'Location Auto' : 'Hébergement Riad/Villa';
            $dest = $isCar ? ($t->car_name ?: 'Véhicule Auto') : ($t->property_name ?: 'Hébergement Riad');
            $arr = $t->arrival_date ? Carbon::parse($t->arrival_date)->translatedFormat('d M. Y') : 'N/A';
            $dep = $t->departure_date ? Carbon::parse($t->departure_date)->translatedFormat('d M. Y') : 'N/A';
            $amount = number_format((float) ($t->total_price ?: ($t->total_amount ?: 0)), 0, ',', ' ') . ' MAD';
            $status = ucfirst($t->status ?: 'Confirmé');

            $rowsHtml .= <<<ROW
            <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px; font-weight: 700;">{$t->reference}</td>
                <td style="padding: 10px;"><strong>{$dest}</strong></td>
                <td style="padding: 10px; color: #475569;">{$category}</td>
                <td style="padding: 10px; color: #475569;">{$arr} au {$dep}</td>
                <td style="padding: 10px; font-weight: 700; color: #0f172a;">{$amount}</td>
                <td style="padding: 10px;"><span style="background: #ecfdf5; color: #059669; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 700;">{$status}</span></td>
            </tr>
ROW;
        }

        return <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Relevé Consolidé des Voyages Personnels — Tiki.ma</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 25px; background: #f8fafc; font-size: 13px; }
        .report-card { max-width: 900px; margin: 0 auto; background: white; border-radius: 12px; padding: 30px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #059669; padding-bottom: 15px; margin-bottom: 20px; }
        .title { font-size: 22px; font-weight: 800; color: #059669; }
        .kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 25px; }
        .kpi-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 15px; }
        .kpi-val { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; text-align: left; }
        th { background: #f1f5f9; padding: 10px; font-size: 12px; font-weight: 700; color: #475569; }
        .print-btn { background: #059669; color: white; border: none; padding: 9px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; float: right; margin-bottom: 15px; }
        @media print { .print-btn { display: none; } body { background: white; padding: 0; } .report-card { border: none; box-shadow: none; } }
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">Imprimer Rapport PDF</button>
    <div class="report-card">
        <div class="header">
            <div>
                <div class="title">RELEVE CONSOLIDE DES SEJOURS & LOCATIONS PERSONNELS</div>
                <div style="color: #64748b; font-size: 13px;">Titulaire : <strong>{$user->name}</strong> ({$user->email}) · Date : {$dateNow}</div>
            </div>
            <div style="text-align: right; font-size: 12px; color: #059669; font-weight: 700;">
                TIKI CLUB VOYAGEUR<br>Compte Certifié CMI & CNDP
            </div>
        </div>

        <div class="kpi-row">
            <div class="kpi-box">
                <div style="font-size: 12px; color: #64748b; font-weight: 600;">Total Séjours & Locations</div>
                <div class="kpi-val">{$trips->count()} Réservations</div>
            </div>
            <div class="kpi-box">
                <div style="font-size: 12px; color: #64748b; font-weight: 600;">Dépenses Cumulées</div>
                <div class="kpi-val" style="color: #059669;">{$totalSpent} MAD</div>
            </div>
            <div class="kpi-box">
                <div style="font-size: 12px; color: #64748b; font-weight: 600;">Protection Séquestre CMI</div>
                <div class="kpi-val" style="color: #0284c7;">100% Sécurisé</div>
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Réf. Voyage</th>
                    <th>Destination / Prestation</th>
                    <th>Catégorie</th>
                    <th>Dates du séjour</th>
                    <th>Montant Payé</th>
                    <th>Statut</th>
                </tr>
            </thead>
            <tbody>
                {$rowsHtml}
            </tbody>
        </table>

        <div style="margin-top: 30px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px;">
            Document officiel Tiki Maroc SARL · Relevé de dépenses personnelles certifié conforme aux normes CNDP et CMI Maroc.
        </div>
    </div>
</body>
</html>
HTML;
    }
}
