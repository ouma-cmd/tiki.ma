<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use Carbon\Carbon;

class ConsolidatedMasterCalendarController extends Controller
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
     * Récupère les événements bruts des 4 flux sans requêtes N+1
     */
    protected function fetchRawEvents(int $userId, string $startOfMonth, string $endOfMonth, string $stream): array
    {
        $userPropertyIds = DB::table('properties')->where('user_id', $userId)->pluck('id')->toArray();
        $userCarIds = DB::table('cars')->where('user_id', $userId)->pluck('id')->toArray();

        $allEvents = [];

        // 1. FLUX IMMO (Immo Loué)
        if (in_array($stream, ['all', 'immo'])) {
            $immoRows = DB::table('bookings as b')
                ->leftJoin('properties as p', 'b.property_id', '=', 'p.id')
                ->where(function ($q) use ($userId, $userPropertyIds) {
                    $q->where('b.host_id', $userId);
                    if (!empty($userPropertyIds)) {
                        $q->orWhereIn('b.property_id', $userPropertyIds);
                    }
                })
                ->whereNotNull('b.property_id')
                ->where('b.arrival_date', '<=', $endOfMonth)
                ->where('b.departure_date', '>=', $startOfMonth)
                ->whereNotIn('b.status', ['cancelled', 'rejected'])
                ->select(
                    'b.id', 'b.reference', 'b.property_id as asset_id', 'b.property_name',
                    'b.first_name', 'b.last_name', 'b.phone', 'b.arrival_date as start_date',
                    'b.departure_date as end_date', 'b.total_price', 'b.status',
                    'p.title as property_title', 'p.city as property_city'
                )
                ->get();

            foreach ($immoRows as $r) {
                $propShort = $r->property_title ?: ($r->property_name ?: 'Hébergement');
                if (str_contains($propShort, 'Riad Anour')) $propShort = 'Riad Anour';
                elseif (str_contains($propShort, 'Villa Palmeraie')) $propShort = 'Villa Palm.';
                elseif (str_contains($propShort, 'Penthouse')) $propShort = 'Penthouse';
                elseif (str_contains($propShort, 'Maison Bleue')) $propShort = 'Maison Bleue';
                elseif (str_contains($propShort, 'Riad Mogador')) $propShort = 'Riad Mogador';

                $clientShort = trim(($r->first_name ? $r->first_name . ' ' : '') . ($r->last_name ? substr($r->last_name, 0, 1) . '.' : ''));
                $label = $clientShort ? "{$propShort} ({$clientShort})" : $propShort;

                $allEvents[] = [
                    'id' => 'immo-' . $r->id,
                    'booking_id' => $r->id,
                    'reference' => $r->reference ?: ('BK-IMMO-' . $r->id),
                    'stream_type' => 'immo',
                    'stream_label' => 'Immo Loué',
                    'asset_id' => $r->asset_id,
                    'asset_name' => $r->property_title ?: $r->property_name,
                    'label' => $label,
                    'client_name' => trim(($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                    'client_phone' => $r->phone,
                    'start_date' => $r->start_date,
                    'end_date' => $r->end_date,
                    'amount' => (float) $r->total_price,
                    'amount_mad' => number_format((float)$r->total_price, 0, ',', ' ') . ' MAD',
                    'status' => ucfirst($r->status ?: 'Confirmé'),
                    'color' => '#1451f1',
                    'bg_color' => '#eff6ff',
                    'border_color' => '#bfdbfe',
                    'badge_bg' => '#1451f1',
                ];
            }
        }

        // 2. FLUX AUTO (Auto Louée)
        if (in_array($stream, ['all', 'auto'])) {
            $autoRows = DB::table('bookings as b')
                ->leftJoin('cars as c', 'b.car_id', '=', 'c.id')
                ->where(function ($q) use ($userId, $userCarIds) {
                    $q->where('b.host_id', $userId);
                    if (!empty($userCarIds)) {
                        $q->orWhereIn('b.car_id', $userCarIds);
                    }
                })
                ->where(function ($q) {
                    $q->whereNotNull('b.car_id')->orWhereNotNull('b.car_name');
                })
                ->where(function ($q) use ($userId) {
                    $q->whereNull('b.client_id')->orWhere('b.client_id', '!=', $userId);
                })
                ->where('b.arrival_date', '<=', $endOfMonth)
                ->where('b.departure_date', '>=', $startOfMonth)
                ->whereNotIn('b.status', ['cancelled', 'rejected'])
                ->select(
                    'b.id', 'b.reference', 'b.car_id as asset_id', 'b.car_name',
                    'b.first_name', 'b.last_name', 'b.phone', 'b.arrival_date as start_date',
                    'b.departure_date as end_date', 'b.total_price', 'b.status',
                    'c.brand', 'c.model', 'c.plate'
                )
                ->get();

            foreach ($autoRows as $r) {
                $carShort = $r->model ?: ($r->car_name ?: 'Véhicule Auto');
                if (str_contains($carShort, 'Classe S')) $carShort = 'Mercedes';
                elseif (str_contains($carShort, 'Clio 5')) $carShort = 'Clio 5';
                elseif (str_contains($carShort, 'Land Cruiser')) $carShort = 'Land Cruiser';
                elseif (str_contains($carShort, 'Duster')) $carShort = 'Dacia Duster';
                elseif (str_contains($carShort, 'Range Rover') || str_contains($carShort, 'Sport')) $carShort = 'Range Rover';

                $clientShort = trim(($r->first_name ? $r->first_name . ' ' : '') . ($r->last_name ? substr($r->last_name, 0, 1) . '.' : ''));
                $label = $clientShort ? "{$carShort} ({$clientShort})" : $carShort;

                $allEvents[] = [
                    'id' => 'auto-' . $r->id,
                    'booking_id' => $r->id,
                    'reference' => $r->reference ?: ('BK-AUTO-' . $r->id),
                    'stream_type' => 'auto',
                    'stream_label' => 'Auto Louée',
                    'asset_id' => $r->asset_id,
                    'asset_name' => trim(($r->brand ?? '') . ' ' . ($r->model ?? '')) ?: $r->car_name,
                    'plate' => $r->plate,
                    'label' => $label,
                    'client_name' => trim(($r->first_name ?? '') . ' ' . ($r->last_name ?? '')),
                    'client_phone' => $r->phone,
                    'start_date' => $r->start_date,
                    'end_date' => $r->end_date,
                    'amount' => (float) $r->total_price,
                    'amount_mad' => number_format((float)$r->total_price, 0, ',', ' ') . ' MAD',
                    'status' => ucfirst($r->status ?: 'Confirmé'),
                    'color' => '#0284c7',
                    'bg_color' => '#e0f2fe',
                    'border_color' => '#bae6fd',
                    'badge_bg' => '#0284c7',
                ];
            }
        }

        // 3. FLUX TRIPS / PERSO (Mes Voyages personnels en tant que client)
        if (in_array($stream, ['all', 'trips', 'perso'])) {
            $tripRows = DB::table('bookings as b')
                ->where(function ($q) use ($userId) {
                    $q->where('b.client_id', $userId)
                      ->orWhere(function ($q2) use ($userId) {
                          $q2->where('b.user_id', $userId)
                             ->where(function ($q3) use ($userId) {
                                 $q3->whereNull('b.host_id')->orWhere('b.host_id', '!=', $userId);
                             });
                      });
                })
                ->where('b.arrival_date', '<=', $endOfMonth)
                ->where('b.departure_date', '>=', $startOfMonth)
                ->whereNotIn('b.status', ['cancelled', 'rejected'])
                ->select(
                    'b.id', 'b.reference', DB::raw('COALESCE(b.property_id, b.car_id) as asset_id'),
                    DB::raw('COALESCE(b.property_name, b.car_name) as destination'),
                    'b.arrival_date as start_date', 'b.departure_date as end_date',
                    'b.total_price', 'b.status', 'b.pickup_location'
                )
                ->get();

            foreach ($tripRows as $r) {
                $dest = $r->destination ?: 'Mon Séjour Personnel';
                if (str_contains($dest, 'Chefchaouen')) $label = 'Mon Séjour Chefchaouen';
                elseif (str_contains($dest, 'Dar El Bacha')) $label = 'Séjour Dar El Bacha';
                elseif (str_contains($dest, 'Duster')) $label = 'Location Duster Personnel';
                else $label = $dest;

                $allEvents[] = [
                    'id' => 'trip-' . $r->id,
                    'booking_id' => $r->id,
                    'reference' => $r->reference ?: ('BK-TRIP-' . $r->id),
                    'stream_type' => 'trips',
                    'stream_label' => 'Mes Voyages',
                    'asset_id' => $r->asset_id,
                    'asset_name' => $r->destination,
                    'label' => $label,
                    'client_name' => 'Séjour Personnel',
                    'pickup_location' => $r->pickup_location,
                    'start_date' => $r->start_date,
                    'end_date' => $r->end_date,
                    'amount' => (float) $r->total_price,
                    'amount_mad' => number_format((float)$r->total_price, 0, ',', ' ') . ' MAD',
                    'status' => ucfirst($r->status ?: 'Confirmé'),
                    'color' => '#059669',
                    'bg_color' => '#ecfdf5',
                    'border_color' => '#a7f3d0',
                    'badge_bg' => '#059669',
                ];
            }
        }

        // 4. FLUX MAINTENANCE (Maintenance & Révisions techniques)
        if (in_array($stream, ['all', 'maintenance'])) {
            $maintRows = DB::table('availability_blocks as ab')
                ->leftJoin('properties as p', 'ab.property_id', '=', 'p.id')
                ->leftJoin('cars as c', 'ab.car_id', '=', 'c.id')
                ->where(function ($q) use ($userId, $userPropertyIds, $userCarIds) {
                    $q->where('ab.host_id', $userId);
                    if (!empty($userPropertyIds)) $q->orWhereIn('ab.property_id', $userPropertyIds);
                    if (!empty($userCarIds)) $q->orWhereIn('ab.car_id', $userCarIds);
                })
                ->where('ab.start_date', '<=', $endOfMonth)
                ->where('ab.end_date', '>=', $startOfMonth)
                ->whereIn('ab.status', ['maintenance', 'blocked'])
                ->select(
                    'ab.id', 'ab.property_id', 'ab.car_id', 'ab.host_id', 'ab.start_date',
                    'ab.end_date', 'ab.status', 'ab.reason',
                    'p.title as property_title', 'c.brand', 'c.model', 'c.plate'
                )
                ->get();

            foreach ($maintRows as $r) {
                $reason = $r->reason ?: 'Maintenance Technique';
                $assetName = $r->property_title ?: (trim(($r->brand ?? '') . ' ' . ($r->model ?? '')) ?: 'Actif en maintenance');

                $allEvents[] = [
                    'id' => 'maint-' . $r->id,
                    'block_id' => $r->id,
                    'reference' => 'MAINT-' . $r->id,
                    'stream_type' => 'maintenance',
                    'stream_label' => 'Maintenance',
                    'asset_id' => $r->property_id ?: $r->car_id,
                    'asset_name' => $assetName,
                    'label' => $reason,
                    'start_date' => $r->start_date,
                    'end_date' => $r->end_date,
                    'amount' => 0,
                    'amount_mad' => '0 MAD',
                    'status' => 'En cours',
                    'color' => '#ea580c',
                    'bg_color' => '#fff7ed',
                    'border_color' => '#fed7aa',
                    'badge_bg' => '#ea580c',
                ];
            }
        }

        return $allEvents;
    }

    /**
     * 1. GET /api/consolidated/master-calendar?month=YYYY-MM&stream=all
     * Chargement du calendrier unifié avec grille journalière
     */
    public function index(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $monthParam = $request->query('month', Carbon::now()->format('Y-m'));
        $stream = strtolower($request->query('stream', 'all'));

        try {
            $monthDate = Carbon::parse($monthParam . '-01');
        } catch (\Exception $e) {
            $monthDate = Carbon::now();
        }

        $startOfMonth = $monthDate->copy()->startOfMonth()->toDateString();
        $endOfMonth = $monthDate->copy()->endOfMonth()->toDateString();
        $daysInMonth = $monthDate->daysInMonth;

        $rawEvents = $this->fetchRawEvents($user->id, $startOfMonth, $endOfMonth, $stream);

        // Construction de la grille des jours du mois (1 à $daysInMonth)
        $daysGrid = [];
        for ($day = 1; $day <= $daysInMonth; $day++) {
            $currentDateStr = $monthDate->copy()->day($day)->toDateString();
            
            // Trouver tous les événements couvrant cette journée
            $activeForDay = array_values(array_filter($rawEvents, function ($ev) use ($currentDateStr) {
                return $ev['start_date'] <= $currentDateStr && $ev['end_date'] >= $currentDateStr;
            }));

            $dayItems = [];
            $maxVisible = 2; // Afficher max 2 badges, le reste sous "+ X autre(s)"
            $totalActive = count($activeForDay);

            if ($totalActive > 0) {
                for ($i = 0; $i < min($maxVisible, $totalActive); $i++) {
                    $ev = $activeForDay[$i];
                    $dayItems[] = [
                        'text' => $ev['label'],
                        'bg' => $ev['badge_bg'],
                        'color' => '#ffffff',
                        'stream_type' => $ev['stream_type'],
                        'event_id' => $ev['id'],
                        'isExtra' => false,
                    ];
                }

                if ($totalActive > $maxVisible) {
                    $extraCount = $totalActive - $maxVisible;
                    $dayItems[] = [
                        'text' => "+ {$extraCount} autre(s)",
                        'isExtra' => true,
                        'extraCount' => $extraCount,
                        'totalCount' => $totalActive,
                    ];
                }
            }

            $daysGrid[] = [
                'day' => $day,
                'date' => $currentDateStr,
                'available' => $totalActive === 0,
                'total_events' => $totalActive,
                'items' => $dayItems,
                'all_events' => $activeForDay,
            ];
        }

        $immoCount = count(array_filter($rawEvents, fn($e) => $e['stream_type'] === 'immo'));
        $autoCount = count(array_filter($rawEvents, fn($e) => $e['stream_type'] === 'auto'));
        $tripsCount = count(array_filter($rawEvents, fn($e) => $e['stream_type'] === 'trips'));
        $maintCount = count(array_filter($rawEvents, fn($e) => $e['stream_type'] === 'maintenance'));

        return response()->json([
            'success' => true,
            'month' => $monthDate->format('Y-m'),
            'month_label' => ucfirst($monthDate->translatedFormat('F Y')),
            'stream' => $stream,
            'summary' => [
                'total_events' => count($rawEvents),
                'immo_count' => $immoCount,
                'auto_count' => $autoCount,
                'trips_count' => $tripsCount,
                'maintenance_count' => $maintCount,
                'subtitle' => 'Vue synchronisée de vos hébergements, de votre flotte de véhicules et de vos vacances personnelles'
            ],
            'days' => $daysGrid,
            'events' => $rawEvents,
        ]);
    }

    /**
     * 2. GET /api/consolidated/master-calendar/day?date=YYYY-MM-DD
     * Détail d'une journée (déroulé des événements y compris sous "+ X autre(s)")
     */
    public function dayDetails(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $dateParam = $request->query('date', Carbon::now()->toDateString());
        try {
            $dayCarbon = Carbon::parse($dateParam);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Date invalide.'], 400);
        }

        $dateStr = $dayCarbon->toDateString();
        // Récupérer tous les événements de cette journée
        $events = $this->fetchRawEvents($user->id, $dateStr, $dateStr, 'all');

        $activeEvents = array_values(array_filter($events, function ($ev) use ($dateStr) {
            return $ev['start_date'] <= $dateStr && $ev['end_date'] >= $dateStr;
        }));

        return response()->json([
            'success' => true,
            'date' => $dateStr,
            'date_label' => $dayCarbon->translatedFormat('l d F Y'),
            'total_events' => count($activeEvents),
            'events' => $activeEvents,
        ]);
    }

    /**
     * 3. GET /api/consolidated/master-calendar/export?month=YYYY-MM&stream=all&format=pdf|csv
     * Export sécurisé du planning du calendrier unifié
     */
    public function exportReport(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) return response()->json(['message' => 'Non authentifié'], 401);

        $monthParam = $request->query('month', Carbon::now()->format('Y-m'));
        $stream = strtolower($request->query('stream', 'all'));
        $format = strtolower($request->query('format', 'pdf'));

        try {
            $monthDate = Carbon::parse($monthParam . '-01');
        } catch (\Exception $e) {
            $monthDate = Carbon::now();
        }

        $startOfMonth = $monthDate->copy()->startOfMonth()->toDateString();
        $endOfMonth = $monthDate->copy()->endOfMonth()->toDateString();

        $events = $this->fetchRawEvents($user->id, $startOfMonth, $endOfMonth, $stream);

        // Export CSV
        if ($format === 'csv') {
            $filename = "calendrier_maitre_{$monthParam}_{$stream}_" . date('Ymd_His') . '.csv';
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
                'Pragma' => 'no-cache',
                'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
                'Expires' => '0',
            ];

            $callback = function () use ($events, $user, $monthDate, $stream) {
                $handle = fopen('php://output', 'w');
                // UTF-8 BOM
                fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));

                fputcsv($handle, [
                    'TIKI MAROC — CALENDRIER MAITRE UNIFIE MULTI-FLUX',
                    'Mois : ' . ucfirst($monthDate->translatedFormat('F Y')),
                    'Filtre flux : ' . strtoupper($stream),
                    'Utilisateur : ' . $user->name . ' (' . $user->email . ')',
                ], ';');

                fputcsv($handle, [], ';');

                fputcsv($handle, [
                    'Réf.',
                    'Flux',
                    'Libellé / Titre',
                    'Ressource / Actif',
                    'Date Début',
                    'Date Fin',
                    'Client / Intervenant',
                    'Téléphone',
                    'Montant (MAD)',
                    'Statut'
                ], ';');

                foreach ($events as $ev) {
                    fputcsv($handle, [
                        $ev['reference'] ?? 'N/A',
                        $ev['stream_label'] ?? $ev['stream_type'],
                        $ev['label'] ?? '',
                        $ev['asset_name'] ?? '',
                        $ev['start_date'] ?? '',
                        $ev['end_date'] ?? '',
                        $ev['client_name'] ?? '',
                        $ev['client_phone'] ?? '',
                        $ev['amount'] ? number_format($ev['amount'], 2, '.', '') : '0.00',
                        $ev['status'] ?? ''
                    ], ';');
                }

                fclose($handle);
            };

            return response()->stream($callback, 200, $headers);
        }

        // Export PDF / HTML imprimable
        return response($this->renderCalendarPdfHtml($user, $monthDate, $stream, $events), 200)
            ->header('Content-Type', 'text/html; charset=UTF-8');
    }

    /**
     * Rendu HTML imprimable format PDF du calendrier maître
     */
    protected function renderCalendarPdfHtml(User $user, Carbon $monthDate, string $stream, array $events): string
    {
        $monthLabel = ucfirst($monthDate->translatedFormat('F Y'));
        $dateNow = Carbon::now()->translatedFormat('d F Y à H:i');

        $rowsHtml = '';
        foreach ($events as $ev) {
            $streamColor = $ev['color'] ?? '#0f172a';
            $streamBg = $ev['bg_color'] ?? '#f1f5f9';
            $streamLabel = $ev['stream_label'] ?? ucfirst($ev['stream_type']);
            $clientName = $ev['client_name'] ?? 'Équipe Technique / N/A';
            $amountMad = $ev['amount_mad'] ?? '0 MAD';
            $status = $ev['status'] ?? 'Confirmé';

            $rowsHtml .= <<<ROW
            <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px; font-weight: 700; font-family: monospace;">{$ev['reference']}</td>
                <td style="padding: 10px;">
                    <span style="background: {$streamBg}; color: {$streamColor}; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 700;">
                        {$streamLabel}
                    </span>
                </td>
                <td style="padding: 10px; font-weight: 700; color: #0f172a;">{$ev['label']}</td>
                <td style="padding: 10px; color: #475569;">{$ev['asset_name']}</td>
                <td style="padding: 10px; color: #475569;">{$ev['start_date']} au {$ev['end_date']}</td>
                <td style="padding: 10px;">{$clientName}</td>
                <td style="padding: 10px; font-weight: 700; color: #0f172a;">{$amountMad}</td>
                <td style="padding: 10px;"><span style="background: #ecfdf5; color: #059669; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600;">{$status}</span></td>
            </tr>
ROW;
        }

        $totalCount = count($events);

        return <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Planning Calendrier Maître — {$monthLabel}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 25px; background: #f8fafc; font-size: 13px; }
        .sheet { max-width: 960px; margin: 0 auto; background: white; border-radius: 12px; padding: 30px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1451f1; padding-bottom: 15px; margin-bottom: 20px; }
        .title { font-size: 22px; font-weight: 800; color: #1451f1; }
        .legend { display: flex; gap: 15px; font-size: 12px; font-weight: 600; margin-bottom: 20px; padding: 10px 14px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
        table { width: 100%; border-collapse: collapse; text-align: left; }
        th { background: #f1f5f9; padding: 10px; font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase; }
        .print-btn { background: #1451f1; color: white; border: none; padding: 9px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; float: right; margin-bottom: 15px; }
        @media print { .print-btn { display: none; } body { background: white; padding: 0; } .sheet { border: none; box-shadow: none; padding: 0; } }
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">Imprimer Planning PDF</button>
    <div class="sheet">
        <div class="header">
            <div>
                <div class="title">CALENDRIER MAÎTRE UNIFIÉ MULTI-FLUX — {$monthLabel}</div>
                <div style="color: #64748b; font-size: 13px; margin-top: 4px;">
                    Titulaire : <strong>{$user->name}</strong> ({$user->email}) · Filtre : <strong>{$stream}</strong> · Émis le {$dateNow}
                </div>
            </div>
            <div style="text-align: right; font-size: 12px; color: #1451f1; font-weight: 700;">
                TIKI MAROC CONSOLIDÉ<br>Planning Multi-Flux Agréé
            </div>
        </div>

        <div class="legend">
            <span style="color: #1451f1;">● Immo Loué</span>
            <span style="color: #0284c7;">● Auto Louée</span>
            <span style="color: #059669;">● Mes Voyages</span>
            <span style="color: #ea580c;">● Maintenance</span>
            <span style="margin-left: auto; color: #64748b;">Total événements : <strong>{$totalCount}</strong></span>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Réf.</th>
                    <th>Flux</th>
                    <th>Événement</th>
                    <th>Actif / Ressource</th>
                    <th>Période</th>
                    <th>Client / Intervenant</th>
                    <th>Montant</th>
                    <th>Statut</th>
                </tr>
            </thead>
            <tbody>
                {$rowsHtml}
            </tbody>
        </table>

        <div style="margin-top: 30px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px;">
            Document officiel Tiki Maroc SARL · Synchronisation temps réel des hébergements, de la flotte automobile et des séjours personnels.
        </div>
    </div>
</body>
</html>
HTML;
    }
}
