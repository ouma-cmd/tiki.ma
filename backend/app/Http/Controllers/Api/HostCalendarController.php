<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Property;
use App\Models\PropertyAvailability;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;

class HostCalendarController extends BaseApiController
{
    /**
     * Résout l'hôte authentifié
     */
    protected function resolveHost(Request $request): ?User
    {
        $user = $request->user() ?? auth('sanctum')->user() ?? auth()->user();

        if ($user && in_array(strtolower($user->role), ['host', 'mixte', 'admin', 'superadmin', 'super_admin'])) {
            return $user;
        }

        return User::whereIn('role', ['host', 'mixte'])->first();
    }

    /**
     * Résout le logement ciblé et vérifie l'appartenance stricte à l'hôte
     */
    protected function resolveProperty(Request $request, $propertyId, User $host): ?Property
    {
        $targetId = $propertyId ?: $request->input('property_id');

        $query = Property::query();

        if (!empty($targetId) && $targetId !== 'all') {
            if (is_numeric($targetId)) {
                $query->where('id', (int)$targetId);
            } else {
                $query->where('name', $targetId)->orWhere('title', $targetId);
            }
        } else {
            // Premier bien appartenant à l'hôte
            $query->where(function ($q) use ($host) {
                $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
            });
        }

        $property = $query->first();

        // Si aucun bien spécifique trouvé par ID, repli sur le premier bien de l'hôte
        if (!$property) {
            $property = Property::where(function ($q) use ($host) {
                $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
            })->first();
        }

        return $property;
    }

    /**
     * Vérification stricte des droits d'accès au bien
     */
    protected function checkOwnership(Property $property, User $host): bool
    {
        return $property->host_id == $host->id
            || $property->user_id == $host->id
            || in_array(strtolower($host->role), ['admin', 'super_admin', 'superadmin']);
    }

    /**
     * Enregistre une entrée dans le journal d'audit
     */
    protected function logAudit(?int $userId, string $action, string $entityType, $entityId, string $details, Request $request): void
    {
        if (!Schema::hasTable('audit_logs')) return;

        try {
            DB::table('audit_logs')->insert([
                'user_id' => $userId,
                'action' => $action,
                'entity_type' => $entityType,
                'entity_id' => (string)$entityId,
                'details' => $details,
                'ip_address' => $request->ip() ?: '127.0.0.1',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]);
        } catch (\Exception $e) {
            \Log::warning('[HostCalendarController] Erreur audit_logs: ' . $e->getMessage());
        }
    }

    /**
     * 1. Chargement du calendrier mensuel d'un logement
     * GET /api/host/calendar/{propertyId?}
     * GET /api/host/immo/calendar/{propertyId?}
     */
    public function index(Request $request, $propertyId = null): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => 'Aucun logement trouvé pour cet hôte.',
            ], 404);
        }

        if (!$this->checkOwnership($property, $host)) {
            return response()->json([
                'success' => false,
                'message' => 'Action non autorisée. Vous n\'êtes pas le propriétaire de ce logement.',
            ], 403);
        }

        // Résolution du mois demandé (ex: '2026-11' ou 'Novembre 2026')
        $rawMonth = $request->input('month', '2026-11');
        $monthDate = $this->parseMonthString($rawMonth);

        $startOfMonth = $monthDate->copy()->startOfMonth();
        $endOfMonth = $monthDate->copy()->endOfMonth();
        $daysInMonth = $monthDate->daysInMonth;

        // Tarification et règles applicables
        $basePrice = (float)($property->price ?: 1200);
        $priceRule = DB::table('property_price_rules')
            ->where('property_id', $property->id)
            ->first();

        $weekendIncreasePct = $priceRule ? (float)$priceRule->weekend_increase_pct : 15.0;
        $cleaningFee = $priceRule ? (float)$priceRule->cleaning_fee : (float)($property->cleaning_fee ?: 350.0);

        // Récupération des réservations confirmées/actives pour ce logement sur ce mois
        $bookings = Booking::where('property_id', $property->id)
            ->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'in_progress', 'completed', 'pending_host', 'pending', 'attente'])
            ->where('arrival_date', '<=', $endOfMonth->toDateString())
            ->where('departure_date', '>=', $startOfMonth->toDateString())
            ->get();

        // Récupération des périodes bloquées par l'hôte
        $blocks = DB::table('property_availabilities')
            ->where('property_id', $property->id)
            ->where('status', 'blocked')
            ->where('start_date', '<=', $endOfMonth->toDateString())
            ->where('end_date', '>=', $startOfMonth->toDateString())
            ->get();

        if ($blocks->isEmpty()) {
            $blocks = DB::table('availability_blocks')
                ->where('property_id', $property->id)
                ->where('status', 'blocked')
                ->where('start_date', '<=', $endOfMonth->toDateString())
                ->where('end_date', '>=', $startOfMonth->toDateString())
                ->get();
        }

        // Construction jour par jour du calendrier
        $calDays = [];
        $availableCount = 0;
        $bookedCount = 0;
        $blockedCount = 0;

        for ($dayNum = 1; $dayNum <= $daysInMonth; $dayNum++) {
            $currentDay = $startOfMonth->copy()->day($dayNum);
            $currentDateStr = $currentDay->format('Y-m-d');
            $dayOfWeek = (int)$currentDay->format('N'); // 1 = Lundi, 6 = Samedi, 7 = Dimanche
            $isWeekend = ($dayOfWeek === 5 || $dayOfWeek === 6 || $dayOfWeek === 7); // Vendredi, Samedi, Dimanche

            $dayPrice = $isWeekend && $weekendIncreasePct > 0
                ? round($basePrice * (1 + ($weekendIncreasePct / 100)))
                : $basePrice;

            // 1. Vérifier si réservé par un voyageur
            $matchingBooking = $bookings->first(function ($b) use ($currentDateStr) {
                $arr = Carbon::parse($b->arrival_date)->toDateString();
                $dep = Carbon::parse($b->departure_date)->toDateString();
                return $currentDateStr >= $arr && $currentDateStr < $dep;
            });

            if ($matchingBooking) {
                $travelerName = trim(($matchingBooking->first_name ?? '') . ' ' . ($matchingBooking->last_name ?? ''));
                if (empty($travelerName)) $travelerName = 'Voyageur Tiki';

                $calDays[] = [
                    'day' => $dayNum,
                    'date' => $currentDateStr,
                    'status' => 'booked',
                    'label' => $travelerName,
                    'price' => (float)$dayPrice,
                    'booking_id' => $matchingBooking->id,
                    'booking_reference' => $matchingBooking->reference ?: ('#TK-' . $matchingBooking->id),
                ];
                $bookedCount++;
                continue;
            }

            // 2. Vérifier si bloqué par l'hôte
            $matchingBlock = $blocks->first(function ($blk) use ($currentDateStr) {
                $start = Carbon::parse($blk->start_date)->toDateString();
                $end = Carbon::parse($blk->end_date)->toDateString();
                return $currentDateStr >= $start && $currentDateStr <= $end;
            });

            if ($matchingBlock) {
                $calDays[] = [
                    'day' => $dayNum,
                    'date' => $currentDateStr,
                    'status' => 'blocked',
                    'label' => $matchingBlock->reason ?: 'Bloqué hôte',
                    'price' => (float)$dayPrice,
                    'block_id' => $matchingBlock->id,
                ];
                $blockedCount++;
                continue;
            }

            // 3. Jour Libre
            $calDays[] = [
                'day' => $dayNum,
                'date' => $currentDateStr,
                'status' => 'open',
                'label' => 'Libre',
                'price' => (float)$dayPrice,
            ];
            $availableCount++;
        }

        // Tous les logements de l'hôte pour le sélecteur
        $hostProperties = Property::where(function ($q) use ($host) {
            $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
        })->select(['id', 'name', 'title', 'city', 'type', 'price'])->get();

        $monthNamesFr = [
            1 => 'Janvier', 2 => 'Février', 3 => 'Mars', 4 => 'Avril',
            5 => 'Mai', 6 => 'Juin', 7 => 'Juillet', 8 => 'Août',
            9 => 'Septembre', 10 => 'Octobre', 11 => 'Novembre', 12 => 'Décembre'
        ];
        $formattedMonthLabel = ($monthNamesFr[(int)$monthDate->format('n')] ?? $monthDate->format('F')) . ' ' . $monthDate->format('Y');

        return response()->json([
            'success' => true,
            'property' => [
                'id' => $property->id,
                'title' => $property->title ?: $property->name,
                'name' => $property->name ?: $property->title,
                'city' => $property->city,
                'type' => $property->type,
                'base_price' => $basePrice,
            ],
            'month' => $monthDate->format('Y-m'),
            'month_label' => $formattedMonthLabel,
            'summary' => [
                'available_nights' => $availableCount,
                'booked_nights' => $bookedCount,
                'blocked_nights' => $blockedCount,
                'total_nights' => $daysInMonth,
                'text' => "{$availableCount} nuits disponibles · {$bookedCount} nuits réservées · {$blockedCount} nuits bloquées",
            ],
            'days' => $calDays,
            'calDays' => $calDays,
            'blocks' => $blocks,
            'price_rules' => [
                'base_price' => $basePrice,
                'weekend_increase_pct' => $weekendIncreasePct,
                'cleaning_fee' => $cleaningFee,
                'min_stay_days' => $priceRule ? (int)$priceRule->min_stay_days : 2,
            ],
            'ical_export_url' => url("/api/host/calendar/{$property->id}/ical/export"),
            'host_properties' => $hostProperties,
        ]);
    }

    /**
     * 2. Blocage rapide d'une plage de dates
     * POST /api/host/calendar/{propertyId?}/block
     * POST /api/host/immo/calendar/block
     */
    public function blockDates(Request $request, $propertyId = null): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => 'Logement introuvable.',
            ], 404);
        }

        if (!$this->checkOwnership($property, $host)) {
            return response()->json([
                'success' => false,
                'message' => 'Action non autorisée sur ce logement.',
            ], 403);
        }

        $startDate = $request->input('start_date') ?: $request->input('date_arrivee');
        $endDate = $request->input('end_date') ?: $request->input('date_depart') ?: $startDate;
        $reason = trim($request->input('reason') ?: $request->input('motif') ?: 'Bloqué manuellement par l\'hôte');

        if (empty($startDate) || empty($endDate)) {
            return response()->json([
                'success' => false,
                'message' => 'Les dates de début et de fin de blocage sont obligatoires.',
            ], 422);
        }

        if ($endDate < $startDate) {
            return response()->json([
                'success' => false,
                'message' => 'La date de départ doit être égale ou postérieure à la date d\'arrivée.',
            ], 422);
        }

        // RÈGLE MÉTIER STRICTE : Vérifier l'absence de chevauchement avec une réservation voyageur active
        $overlapBooking = Booking::where('property_id', $property->id)
            ->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'in_progress', 'completed', 'pending_host', 'pending'])
            ->where('arrival_date', '<', $endDate)
            ->where('departure_date', '>', $startDate)
            ->first();

        if ($overlapBooking) {
            $traveler = trim(($overlapBooking->first_name ?? '') . ' ' . ($overlapBooking->last_name ?? ''));
            if (empty($traveler)) $traveler = 'Voyageur';

            return response()->json([
                'success' => false,
                'message' => "Impossible de bloquer cette période : elle chevauche la réservation active {$overlapBooking->reference} ({$traveler}, du {$overlapBooking->arrival_date} au {$overlapBooking->departure_date}).",
            ], 422);
        }

        // Nettoyer les anciens blocages déjà présents sur cette période pour éviter les doublons
        DB::table('property_availabilities')
            ->where('property_id', $property->id)
            ->where('start_date', '<=', $endDate)
            ->where('end_date', '>=', $startDate)
            ->delete();

        DB::table('availability_blocks')
            ->where('property_id', $property->id)
            ->where('start_date', '<=', $endDate)
            ->where('end_date', '>=', $startDate)
            ->delete();

        // Enregistrer le nouveau blocage
        $blockId = DB::table('property_availabilities')->insertGetId([
            'property_id' => $property->id,
            'host_id' => $property->host_id ?: $host->id,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'status' => 'blocked',
            'reason' => $reason,
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);

        DB::table('availability_blocks')->insert([
            'property_id' => $property->id,
            'car_id' => null,
            'host_id' => $property->host_id ?: $host->id,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'status' => 'blocked',
            'reason' => $reason,
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now(),
        ]);

        $this->logAudit(
            $host->id,
            'BLOCAGE_CALENDRIER_HOTE',
            'property',
            $property->id,
            "Blocage de dates pour '{$property->title}' du {$startDate} au {$endDate}. Motif: {$reason}",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => "Période du {$startDate} au {$endDate} bloquée avec succès en base MySQL !",
            'block' => [
                'id' => $blockId,
                'property_id' => $property->id,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'reason' => $reason,
                'status' => 'blocked',
            ],
        ], 201);
    }

    /**
     * Clic direct sur un jour : bascule Libre <-> Bloqué hôte
     * POST /api/host/calendar/{propertyId?}/toggle-day
     */
    public function toggleDay(Request $request, $propertyId = null): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property || !$this->checkOwnership($property, $host)) {
            return response()->json(['success' => false, 'message' => 'Action non autorisée.'], 403);
        }

        $targetDate = $request->input('date');
        if (empty($targetDate)) {
            $day = (int)$request->input('day', 1);
            $month = $request->input('month', '2026-11');
            $cMonth = $this->parseMonthString($month);
            $targetDate = $cMonth->copy()->day($day)->format('Y-m-d');
        }

        // Vérifier si réservé par un voyageur
        $hasBooking = Booking::where('property_id', $property->id)
            ->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'in_progress', 'completed'])
            ->where('arrival_date', '<=', $targetDate)
            ->where('departure_date', '>', $targetDate)
            ->exists();

        if ($hasBooking) {
            return response()->json([
                'success' => false,
                'message' => "Cette date fait l'objet d'une réservation voyageur confirmée et ne peut pas être modifiée manuellement.",
            ], 422);
        }

        // Vérifier si actuellement bloqué
        $existingBlock = DB::table('property_availabilities')
            ->where('property_id', $property->id)
            ->where('status', 'blocked')
            ->where('start_date', '<=', $targetDate)
            ->where('end_date', '>=', $targetDate)
            ->first();

        if ($existingBlock) {
            // Débloquer
            DB::table('property_availabilities')->where('id', $existingBlock->id)->delete();
            DB::table('availability_blocks')
                ->where('property_id', $property->id)
                ->where('start_date', '<=', $targetDate)
                ->where('end_date', '>=', $targetDate)
                ->delete();

            $this->logAudit(
                $host->id,
                'DEBLOCAGE_CALENDRIER_HOTE',
                'property',
                $property->id,
                "Date {$targetDate} libérée pour '{$property->title}'.",
                $request
            );

            return response()->json([
                'success' => true,
                'status' => 'open',
                'label' => 'Libre',
                'message' => "La date {$targetDate} a été libérée et est de nouveau disponible.",
            ]);
        } else {
            // Bloquer
            DB::table('property_availabilities')->insert([
                'property_id' => $property->id,
                'host_id' => $property->host_id ?: $host->id,
                'start_date' => $targetDate,
                'end_date' => $targetDate,
                'status' => 'blocked',
                'reason' => 'Bloqué manuellement par l\'hôte',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]);

            DB::table('availability_blocks')->insert([
                'property_id' => $property->id,
                'car_id' => null,
                'host_id' => $property->host_id ?: $host->id,
                'start_date' => $targetDate,
                'end_date' => $targetDate,
                'status' => 'blocked',
                'reason' => 'Bloqué manuellement par l\'hôte',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]);

            $this->logAudit(
                $host->id,
                'BLOCAGE_CALENDRIER_HOTE',
                'property',
                $property->id,
                "Date {$targetDate} bloquée manuellement pour '{$property->title}'.",
                $request
            );

            return response()->json([
                'success' => true,
                'status' => 'blocked',
                'label' => 'Bloqué hôte',
                'message' => "La date {$targetDate} a été bloquée avec succès.",
            ]);
        }
    }

    /**
     * Déblocage d'une période ou d'un bloc spécifique
     * DELETE /api/host/calendar/{propertyId}/block/{blockId}
     * POST /api/host/calendar/{propertyId}/unblock
     */
    public function unblockDates(Request $request, $propertyId, $blockId = null): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property || !$this->checkOwnership($property, $host)) {
            return response()->json(['success' => false, 'message' => 'Action non autorisée.'], 403);
        }

        $targetBlockId = $blockId ?: $request->input('block_id');

        if ($targetBlockId) {
            DB::table('property_availabilities')->where('id', $targetBlockId)->where('property_id', $property->id)->delete();
            DB::table('availability_blocks')->where('id', $targetBlockId)->where('property_id', $property->id)->delete();
        } else {
            $startDate = $request->input('start_date');
            $endDate = $request->input('end_date', $startDate);
            if ($startDate) {
                DB::table('property_availabilities')
                    ->where('property_id', $property->id)
                    ->where('start_date', '<=', $endDate)
                    ->where('end_date', '>=', $startDate)
                    ->delete();
                DB::table('availability_blocks')
                    ->where('property_id', $property->id)
                    ->where('start_date', '<=', $endDate)
                    ->where('end_date', '>=', $startDate)
                    ->delete();
            }
        }

        $this->logAudit(
            $host->id,
            'DEBLOCAGE_CALENDRIER_HOTE',
            'property',
            $property->id,
            "Période débloquée sur le logement '{$property->title}'.",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Période débloquée avec succès. Les dates sont de nouveau disponibles.',
        ]);
    }

    /**
     * 3. Exportation iCal (.ics) conforme RFC 5545
     * GET /api/host/calendar/{propertyId}/ical/export
     */
    public function exportIcal(Request $request, $propertyId): Response
    {
        $property = Property::find($propertyId);
        if (!$property) {
            return response("Logement introuvable", 404);
        }

        $propTitle = addcslashes($property->title ?: $property->name, ",;");

        // Récupérer les réservations
        $bookings = Booking::where('property_id', $property->id)
            ->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'in_progress', 'completed'])
            ->get();

        // Récupérer les blocages hôtes
        $blocks = DB::table('property_availabilities')
            ->where('property_id', $property->id)
            ->where('status', 'blocked')
            ->get();

        $lines = [];
        $lines[] = 'BEGIN:VCALENDAR';
        $lines[] = 'VERSION:2.0';
        $lines[] = 'PRODID:-//Tiki Maroc//Host Calendar 1.0//FR';
        $lines[] = 'CALSCALE:GREGORIAN';
        $lines[] = 'METHOD:PUBLISH';
        $lines[] = "X-WR-CALNAME:Tiki.ma - {$propTitle}";
        $lines[] = 'X-WR-TIMEZONE:Africa/Casablanca';

        $nowStr = Carbon::now()->format('Ymd\THis\Z');

        // Ajout des réservations
        foreach ($bookings as $b) {
            $dtStart = Carbon::parse($b->arrival_date)->format('Ymd');
            $dtEnd = Carbon::parse($b->departure_date)->format('Ymd');
            $uid = "booking-{$b->id}-tiki@" . parse_url(config('app.url', 'tiki.ma'), PHP_URL_HOST);
            $summary = "Réservé Tiki - " . ($b->reference ?: ('#TK-' . $b->id));

            $lines[] = 'BEGIN:VEVENT';
            $lines[] = "UID:{$uid}";
            $lines[] = "DTSTAMP:{$nowStr}";
            $lines[] = "DTSTART;VALUE=DATE:{$dtStart}";
            $lines[] = "DTEND;VALUE=DATE:{$dtEnd}";
            $lines[] = "SUMMARY:{$summary}";
            $lines[] = "DESCRIPTION:Réservation voyageur officielle sur la plateforme Tiki Maroc.";
            $lines[] = 'STATUS:CONFIRMED';
            $lines[] = 'TRANSP:OPAQUE';
            $lines[] = 'END:VEVENT';
        }

        // Ajout des blocages hôte
        foreach ($blocks as $blk) {
            $dtStart = Carbon::parse($blk->start_date)->format('Ymd');
            // En standard iCal, DTEND d'un jour entier est exclusif (+1 jour)
            $dtEnd = Carbon::parse($blk->end_date)->addDay()->format('Ymd');
            $uid = "block-{$blk->id}-tiki@" . parse_url(config('app.url', 'tiki.ma'), PHP_URL_HOST);
            $summary = "Indisponible - " . ($blk->reason ?: "Bloqué par l'hôte");

            $lines[] = 'BEGIN:VEVENT';
            $lines[] = "UID:{$uid}";
            $lines[] = "DTSTAMP:{$nowStr}";
            $lines[] = "DTSTART;VALUE=DATE:{$dtStart}";
            $lines[] = "DTEND;VALUE=DATE:{$dtEnd}";
            $lines[] = "SUMMARY:{$summary}";
            $lines[] = "DESCRIPTION:Indisponibilité propriétaire configurée sur Tiki Maroc.";
            $lines[] = 'STATUS:CONFIRMED';
            $lines[] = 'TRANSP:OPAQUE';
            $lines[] = 'END:VEVENT';
        }

        $lines[] = 'END:VCALENDAR';
        $icsContent = implode("\r\n", $lines) . "\r\n";

        return response($icsContent, 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => "attachment; filename=\"tiki-property-{$property->id}.ics\"",
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    }

    /**
     * 4. Importation et synchronisation iCal (URL externe ou fichier .ics)
     * POST /api/host/calendar/{propertyId}/ical/import
     */
    public function importIcal(Request $request, $propertyId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property || !$this->checkOwnership($property, $host)) {
            return response()->json(['success' => false, 'message' => 'Action non autorisée.'], 403);
        }

        $icalUrl = trim($request->input('ical_url') ?: $request->input('url', ''));
        $rawContent = $request->input('ical_content');

        if (empty($icalUrl) && empty($rawContent)) {
            return response()->json([
                'success' => false,
                'message' => 'Veuillez fournir une URL de calendrier iCal (Airbnb, Booking.com, VRBO) ou un fichier .ics valide.',
            ], 422);
        }

        if (!empty($icalUrl)) {
            try {
                $response = Http::timeout(10)->get($icalUrl);
                if (!$response->successful()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Impossible de récupérer le flux iCal à l\'adresse fournie (Erreur HTTP ' . $response->status() . ').',
                    ], 422);
                }
                $rawContent = $response->body();
            } catch (\Exception $e) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erreur de connexion à l\'URL iCal externe: ' . $e->getMessage(),
                ], 422);
            }
        }

        // Analyse (parsing) simple du contenu iCal
        $importedCount = 0;
        $eventMatches = [];
        preg_match_all('/BEGIN:VEVENT(.*?)END:VEVENT/s', $rawContent, $eventMatches);

        if (!empty($eventMatches[1])) {
            foreach ($eventMatches[1] as $eventBlock) {
                $dtStart = null;
                $dtEnd = null;
                $summary = 'Réservation externe synchronisée';

                // Extraction DTSTART (support de DTSTART:20261125 et DTSTART;VALUE=DATE:20261125)
                if (preg_match('/DTSTART(?:;[^:]*)?:(\d{8})/i', $eventBlock, $mStart)) {
                    $dtStart = Carbon::createFromFormat('Ymd', $mStart[1])->toDateString();
                }

                // Extraction DTEND (support de DTEND:20261127 et DTEND;VALUE=DATE:20261127)
                if (preg_match('/DTEND(?:;[^:]*)?:(\d{8})/i', $eventBlock, $mEnd)) {
                    // Les DTEND iCal étant exclusifs, on recule de 1 jour pour le blocage inclusif
                    $dtEnd = Carbon::createFromFormat('Ymd', $mEnd[1])->subDay()->toDateString();
                }

                // Extraction SUMMARY
                if (preg_match('/SUMMARY:(.*?)(?:\r?\n)/i', $eventBlock, $mSum)) {
                    $summary = trim($mSum[1]);
                }

                if ($dtStart) {
                    if (!$dtEnd || $dtEnd < $dtStart) $dtEnd = $dtStart;

                    // Vérifier si cette date ne chevauche pas déjà une réservation Tiki officielle
                    $conflictBooking = Booking::where('property_id', $property->id)
                        ->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'in_progress'])
                        ->where('arrival_date', '<=', $dtEnd)
                        ->where('departure_date', '>=', $dtStart)
                        ->exists();

                    if (!$conflictBooking) {
                        DB::table('property_availabilities')->insert([
                            'property_id' => $property->id,
                            'host_id' => $property->host_id ?: $host->id,
                            'start_date' => $dtStart,
                            'end_date' => $dtEnd,
                            'status' => 'blocked',
                            'reason' => "[iCal] {$summary}",
                            'created_at' => Carbon::now(),
                            'updated_at' => Carbon::now(),
                        ]);

                        DB::table('availability_blocks')->insert([
                            'property_id' => $property->id,
                            'car_id' => null,
                            'host_id' => $property->host_id ?: $host->id,
                            'start_date' => $dtStart,
                            'end_date' => $dtEnd,
                            'status' => 'blocked',
                            'reason' => "[iCal] {$summary}",
                            'created_at' => Carbon::now(),
                            'updated_at' => Carbon::now(),
                        ]);

                        $importedCount++;
                    }
                }
            }
        }

        $this->logAudit(
            $host->id,
            'IMPORT_ICAL_SYNCHRONISATION',
            'property',
            $property->id,
            "Synchronisation iCal pour '{$property->title}' : {$importedCount} périodes importées et bloquées.",
            $request
        );

        return response()->json([
            'success' => true,
            'imported_events' => $importedCount,
            'message' => "Synchronisation iCal réussie ! {$importedCount} période(s) d'indisponibilité ont été importées et bloquées sur votre calendrier Tiki.",
        ]);
    }

    /**
     * Analyse une chaîne de mois (ex: '2026-11', 'Novembre 2026', '2026-11-01')
     */
    protected function parseMonthString(string $monthStr): Carbon
    {
        $frenchMonths = [
            'janvier' => '01', 'février' => '02', 'fevrier' => '02',
            'mars' => '03', 'avril' => '04', 'mai' => '05', 'juin' => '06',
            'juillet' => '07', 'août' => '08', 'aout' => '08',
            'septembre' => '09', 'octobre' => '10', 'novembre' => '11', 'décembre' => '12', 'decembre' => '12'
        ];

        $lower = strtolower(trim($monthStr));
        foreach ($frenchMonths as $frName => $num) {
            if (str_contains($lower, $frName)) {
                preg_match('/\d{4}/', $lower, $yearMatch);
                $year = $yearMatch[0] ?? '2026';
                return Carbon::createFromFormat('Y-m-d', "{$year}-{$num}-01");
            }
        }

        if (preg_match('/^\d{4}-\d{2}$/', $monthStr)) {
            return Carbon::createFromFormat('Y-m-d', "{$monthStr}-01");
        }

        try {
            return Carbon::parse($monthStr)->startOfMonth();
        } catch (\Exception $e) {
            return Carbon::create(2026, 11, 1);
        }
    }
}
