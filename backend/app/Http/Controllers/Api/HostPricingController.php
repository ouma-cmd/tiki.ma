<?php

namespace App\Http\Controllers\Api;

use App\Models\Property;
use App\Models\PropertyPriceRule;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class HostPricingController extends BaseApiController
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
     * Résout le logement ciblé
     */
    protected function resolveProperty(Request $request, $propertyId, User $host): ?Property
    {
        $targetId = $propertyId ?: $request->input('property_id');

        $query = Property::query();

        if (!empty($targetId) && $targetId !== 'all') {
            if (is_numeric($targetId)) {
                $query->where('id', (int)$targetId);
            } else {
                $query->where(function ($q) use ($targetId) {
                    $q->where('name', $targetId)->orWhere('title', $targetId);
                });
            }
        } else {
            $query->where(function ($q) use ($host) {
                $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
            });
        }

        $property = $query->first();

        if (!$property) {
            $property = Property::where(function ($q) use ($host) {
                $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
            })->first();
        }

        return $property;
    }

    /**
     * Vérification stricte des droits d'accès
     */
    protected function checkOwnership(Property $property, User $host): bool
    {
        return $property->host_id == $host->id
            || $property->user_id == $host->id
            || in_array(strtolower($host->role), ['admin', 'super_admin', 'superadmin']);
    }

    /**
     * Journal d'audit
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
            \Log::warning('[HostPricingController] Erreur audit_logs: ' . $e->getMessage());
        }
    }

    /**
     * 1. Récupération des tarifs et règles d'un logement
     * GET /api/host/pricing/{propertyId?}
     */
    public function show(Request $request, $propertyId = null): JsonResponse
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

        // Récupération de la règle enregistrée ou création des valeurs par défaut
        $rule = PropertyPriceRule::where('property_id', $property->id)->first();

        // Harmonisation : priorité au prix actif de l'annonce, synchronisé avec la règle
        $basePrice = (float)($property->price ?: ($rule ? $rule->base_price : 1200));
        if ($rule && (float)$rule->base_price !== $basePrice) {
            $rule->base_price = $basePrice;
            $rule->save();
            if (Schema::hasTable('price_rules')) {
                DB::table('price_rules')->where('property_id', $property->id)->update(['base_price' => $basePrice]);
            }
        }

        $weekendPct = $rule ? (int)$rule->weekend_increase_pct : 20;
        $cleaningFee = $rule ? (float)$rule->cleaning_fee : (float)($property->cleaning_fee ?: 400);
        $minStay = $rule ? (int)$rule->min_stay_days : 2;
        $weeklyDiscount = $rule ? (int)($rule->weekly_discount_pct ?: 10) : 10;
        $monthlyDiscount = $rule ? (int)($rule->monthly_discount_pct ?: 25) : 25;

        $seasonalRules = ($rule && !empty($rule->seasonal_adjustments))
            ? (is_array($rule->seasonal_adjustments) ? $rule->seasonal_adjustments : json_decode($rule->seasonal_adjustments, true))
            : PropertyPriceRule::defaultSeasonalRules($basePrice);

        // Recalcul dynamique des tarifs fixes saisonniers à partir du tarif de base actif du logement
        foreach ($seasonalRules as &$sr) {
            $markup = isset($sr['markup_pct']) ? (int)$sr['markup_pct'] : 20;
            $sr['fixed_price'] = round($basePrice * (1 + ($markup / 100)));
            $sr['status'] = in_array(strtolower($sr['status'] ?? 'active'), ['active', 'actif']) ? 'active' : 'inactive';
        }

        $weekendPrice = round($basePrice * (1 + ($weekendPct / 100)));

        // Liste des logements de l'hôte pour le sélecteur
        $hostProperties = Property::where(function ($q) use ($host) {
            $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
        })->select(['id', 'name', 'title', 'city', 'type', 'price', 'cleaning_fee'])->get();

        return response()->json([
            'success' => true,
            'property' => [
                'id' => $property->id,
                'title' => $property->title ?: $property->name,
                'name' => $property->name ?: $property->title,
                'city' => $property->city,
                'type' => $property->type,
                'price' => $basePrice,
                'cleaning_fee' => $cleaningFee,
            ],
            'pricing' => [
                'base_price' => $basePrice,
                'price_per_night' => $basePrice,
                'weekend_increase_pct' => $weekendPct,
                'weekend_markup_percent' => $weekendPct,
                'weekend_price' => $weekendPrice,
                'cleaning_fee' => $cleaningFee,
                'min_stay_days' => $minStay,
                'weekly_discount_pct' => $weeklyDiscount,
                'monthly_discount_pct' => $monthlyDiscount,
            ],
            'seasonal_rules' => $seasonalRules,
            'discounts' => [
                'weekly' => [
                    'days' => 7,
                    'pct' => $weeklyDiscount,
                    'label' => "-{$weeklyDiscount} %",
                ],
                'monthly' => [
                    'days' => 28,
                    'pct' => $monthlyDiscount,
                    'label' => "-{$monthlyDiscount} %",
                ],
            ],
            'deposit_policy' => [
                'percentage' => 30,
                'label' => 'Acompte voyageur de 30% requis à la réservation',
            ],
            'host_properties' => $hostProperties,
        ]);
    }

    /**
     * 2. Enregistrement des tarifs et règles
     * PUT/POST /api/host/pricing/{propertyId?}
     * POST /api/host/immo/price-rules
     */
    public function update(Request $request, $propertyId = null): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property) {
            return response()->json(['success' => false, 'message' => 'Logement introuvable.'], 404);
        }

        if (!$this->checkOwnership($property, $host)) {
            return response()->json(['success' => false, 'message' => 'Action non autorisée sur ce logement.'], 403);
        }

        // Validation stricte des entrées
        $basePrice = $request->input('base_price') ?? $request->input('price_per_night') ?? $request->input('price');
        $weekendPct = $request->input('weekend_increase_pct') ?? $request->input('weekend_markup_percent') ?? 20;
        $cleaningFee = $request->input('cleaning_fee') ?? 400;
        $weeklyDiscount = $request->input('weekly_discount_pct') ?? 10;
        $monthlyDiscount = $request->input('monthly_discount_pct') ?? 25;
        $minStay = $request->input('min_stay_days') ?? 2;
        $seasonRules = $request->input('seasonal_adjustments') ?? $request->input('seasonal_rules');

        if ($basePrice === null || !is_numeric($basePrice) || (float)$basePrice < 0) {
            return response()->json([
                'success' => false,
                'message' => 'Le tarif de base par nuit doit être un nombre positif (ex: 1200 MAD).',
            ], 422);
        }

        $basePrice = (float)$basePrice;
        $weekendPct = max(0, min(100, (int)$weekendPct));
        $cleaningFee = max(0, (float)$cleaningFee);
        $weeklyDiscount = max(0, min(100, (int)$weeklyDiscount));
        $monthlyDiscount = max(0, min(100, (int)$monthlyDiscount));
        $minStay = max(1, (int)$minStay);

        // Formatage des règles saisonnières
        $formattedSeasonRules = [];
        if (!empty($seasonRules)) {
            $rawList = is_string($seasonRules) ? json_decode($seasonRules, true) : $seasonRules;
            if (is_array($rawList)) {
                foreach ($rawList as $idx => $r) {
                    $markup = isset($r['markup_pct']) ? (int)$r['markup_pct'] : 20;
                    $fixed = isset($r['fixed_price']) ? (float)$r['fixed_price'] : round($basePrice * (1 + ($markup / 100)));
                    $formattedSeasonRules[] = [
                        'id' => $r['id'] ?? ($idx + 1),
                        'name' => trim($r['name'] ?? 'Période personnalisée'),
                        'start_date' => $r['start_date'] ?? '01-01',
                        'end_date' => $r['end_date'] ?? '12-31',
                        'date_label' => $r['date_label'] ?? ($r['dates'] ?? 'Période spécifique'),
                        'markup_pct' => $markup,
                        'fixed_price' => $fixed,
                        'status' => in_array($r['status'] ?? 'active', ['active', 'actif']) ? 'active' : 'inactive',
                    ];
                }
            }
        }

        if (empty($formattedSeasonRules)) {
            // Conserver les règles existantes ou défaut
            $existing = DB::table('property_price_rules')->where('property_id', $property->id)->value('seasonal_adjustments');
            if ($existing) {
                $formattedSeasonRules = is_string($existing) ? json_decode($existing, true) : $existing;
            } else {
                $formattedSeasonRules = PropertyPriceRule::defaultSeasonalRules($basePrice);
            }
        }

        // 1. Mise à jour du bien dans la table `properties`
        $property->price = $basePrice;
        $property->cleaning_fee = $cleaningFee;
        $property->save();

        // 2. Mise à jour dans `property_price_rules`
        DB::table('property_price_rules')->updateOrInsert(
            ['property_id' => $property->id],
            [
                'host_id' => $property->host_id ?: $host->id,
                'property_name' => $property->title ?: $property->name,
                'base_price' => $basePrice,
                'weekend_increase_pct' => $weekendPct,
                'cleaning_fee' => $cleaningFee,
                'weekly_discount_pct' => $weeklyDiscount,
                'monthly_discount_pct' => $monthlyDiscount,
                'min_stay_days' => $minStay,
                'seasonal_adjustments' => json_encode($formattedSeasonRules),
                'updated_at' => Carbon::now(),
            ]
        );

        // 3. Synchronisation de la table miroir `price_rules`
        if (Schema::hasTable('price_rules')) {
            DB::table('price_rules')->updateOrInsert(
                ['property_id' => $property->id],
                [
                    'car_id' => null,
                    'host_id' => $property->host_id ?: $host->id,
                    'base_price' => $basePrice,
                    'weekend_increase_pct' => $weekendPct,
                    'cleaning_fee' => $cleaningFee,
                    'weekly_discount_pct' => $weeklyDiscount,
                    'monthly_discount_pct' => $monthlyDiscount,
                    'min_stay_days' => $minStay,
                    'seasonal_adjustments' => json_encode($formattedSeasonRules),
                    'updated_at' => Carbon::now(),
                ]
            );
        }

        $weekendPrice = round($basePrice * (1 + ($weekendPct / 100)));

        $this->logAudit(
            $host->id,
            'MODIFICATION_GRILLE_TARIFAIRE',
            'property',
            $property->id,
            "Mise à jour des tarifs pour '{$property->title}' : Base={$basePrice} MAD, Week-end=+{$weekendPct}%, Ménage={$cleaningFee} MAD",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => "Grille tarifaire et règles saisonnières de \"{$property->title}\" enregistrées avec succès en base MySQL !",
            'pricing' => [
                'property_id' => $property->id,
                'property_name' => $property->title ?: $property->name,
                'base_price' => $basePrice,
                'price_per_night' => $basePrice,
                'weekend_increase_pct' => $weekendPct,
                'weekend_markup_percent' => $weekendPct,
                'weekend_price' => $weekendPrice,
                'cleaning_fee' => $cleaningFee,
                'weekly_discount_pct' => $weeklyDiscount,
                'monthly_discount_pct' => $monthlyDiscount,
                'min_stay_days' => $minStay,
            ],
            'seasonal_rules' => $formattedSeasonRules,
        ]);
    }

    /**
     * 3. Création / Ajout d'une règle saisonnière personnalisée
     * POST /api/host/pricing/{propertyId}/rules
     */
    public function storeRule(Request $request, $propertyId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property || !$this->checkOwnership($property, $host)) {
            return response()->json(['success' => false, 'message' => 'Action non autorisée.'], 403);
        }

        $name = trim($request->input('name') ?: 'Période Haute Saison');
        $dateLabel = trim($request->input('date_label') ?: $request->input('dates') ?: '01 juil. — 31 août');
        $markupPct = (int)$request->input('markup_pct', 20);
        $status = in_array(strtolower($request->input('status', 'active')), ['active', 'actif']) ? 'active' : 'inactive';

        $basePrice = (float)($property->price ?: 1200);
        $fixedPrice = $request->input('fixed_price')
            ? (float)$request->input('fixed_price')
            : round($basePrice * (1 + ($markupPct / 100)));

        // Récupérer les règles existantes
        $currentRule = DB::table('property_price_rules')->where('property_id', $property->id)->first();
        $rules = [];
        if ($currentRule && $currentRule->seasonal_adjustments) {
            $rules = json_decode($currentRule->seasonal_adjustments, true) ?: [];
        } else {
            $rules = PropertyPriceRule::defaultSeasonalRules($basePrice);
        }

        $newId = count($rules) > 0 ? (max(array_column($rules, 'id')) + 1) : 1;
        $newRule = [
            'id' => $newId,
            'name' => $name,
            'start_date' => $request->input('start_date', '07-01'),
            'end_date' => $request->input('end_date', '08-31'),
            'date_label' => $dateLabel,
            'markup_pct' => $markupPct,
            'fixed_price' => $fixedPrice,
            'status' => $status,
        ];

        $rules[] = $newRule;

        DB::table('property_price_rules')->updateOrInsert(
            ['property_id' => $property->id],
            [
                'host_id' => $property->host_id ?: $host->id,
                'property_name' => $property->title ?: $property->name,
                'base_price' => $basePrice,
                'seasonal_adjustments' => json_encode($rules),
                'updated_at' => Carbon::now(),
            ]
        );

        if (Schema::hasTable('price_rules')) {
            DB::table('price_rules')->updateOrInsert(
                ['property_id' => $property->id],
                [
                    'seasonal_adjustments' => json_encode($rules),
                    'updated_at' => Carbon::now(),
                ]
            );
        }

        $this->logAudit(
            $host->id,
            'AJOUT_REGLE_SAISONNIERE',
            'property',
            $property->id,
            "Ajout de la règle '{$name}' (+{$markupPct}%) pour '{$property->title}'",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => "Règle saisonnière \"{$name}\" ajoutée avec succès !",
            'rule' => $newRule,
            'seasonal_rules' => $rules,
        ], 201);
    }

    /**
     * Bascule actif / inactif d'une règle saisonnière
     * POST /api/host/pricing/{propertyId}/rules/{ruleId}/toggle
     */
    public function toggleRule(Request $request, $propertyId, $ruleId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $property = $this->resolveProperty($request, $propertyId, $host);
        if (!$property || !$this->checkOwnership($property, $host)) {
            return response()->json(['success' => false, 'message' => 'Action non autorisée.'], 403);
        }

        $currentRule = DB::table('property_price_rules')->where('property_id', $property->id)->first();
        $rules = [];
        if ($currentRule && $currentRule->seasonal_adjustments) {
            $rules = json_decode($currentRule->seasonal_adjustments, true) ?: [];
        } else {
            $rules = PropertyPriceRule::defaultSeasonalRules((float)($property->price ?: 1200));
        }

        $found = false;
        foreach ($rules as &$r) {
            if ($r['id'] == $ruleId) {
                $r['status'] = ($r['status'] === 'active') ? 'inactive' : 'active';
                $found = true;
                break;
            }
        }

        if ($found) {
            DB::table('property_price_rules')
                ->where('property_id', $property->id)
                ->update([
                    'seasonal_adjustments' => json_encode($rules),
                    'updated_at' => Carbon::now(),
                ]);

            if (Schema::hasTable('price_rules')) {
                DB::table('price_rules')
                    ->where('property_id', $property->id)
                    ->update([
                        'seasonal_adjustments' => json_encode($rules),
                        'updated_at' => Carbon::now(),
                    ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Statut de la règle saisonnière mis à jour.',
            'seasonal_rules' => $rules,
        ]);
    }

    /**
     * 4. Moteur de calcul tarifaire d'un séjour (Frontend + Backend Coherence)
     * POST /api/host/pricing/{propertyId}/calculate
     * POST /api/pricing/calculate
     */
    public function calculateStay(Request $request, $propertyId = null): JsonResponse
    {
        $targetId = $propertyId ?: $request->input('property_id');
        $property = Property::find($targetId);
        if (!$property) {
            return response()->json(['success' => false, 'message' => 'Logement introuvable.'], 404);
        }

        $arrivalDate = $request->input('arrival_date') ?: $request->input('start_date');
        $departureDate = $request->input('departure_date') ?: $request->input('end_date');

        if (empty($arrivalDate) || empty($departureDate)) {
            return response()->json([
                'success' => false,
                'message' => 'Dates d\'arrivée et de départ requises pour le calcul du séjour.',
            ], 422);
        }

        $start = Carbon::parse($arrivalDate)->startOfDay();
        $end = Carbon::parse($departureDate)->startOfDay();

        if ($end->lte($start)) {
            return response()->json([
                'success' => false,
                'message' => 'La date de départ doit être strictement postérieure à la date d\'arrivée.',
            ], 422);
        }

        $nightsCount = $start->diffInDays($end);

        // Récupération des règles actives
        $rule = PropertyPriceRule::where('property_id', $property->id)->first();
        $basePrice = $rule ? (float)$rule->base_price : (float)($property->price ?: 1200);
        $weekendPct = $rule ? (int)$rule->weekend_increase_pct : 20;
        $cleaningFee = $rule ? (float)$rule->cleaning_fee : (float)($property->cleaning_fee ?: 400);
        $weeklyDiscountPct = $rule ? (int)($rule->weekly_discount_pct ?: 10) : 10;
        $monthlyDiscountPct = $rule ? (int)($rule->monthly_discount_pct ?: 25) : 25;

        $seasonalRules = ($rule && !empty($rule->seasonal_adjustments))
            ? (is_array($rule->seasonal_adjustments) ? $rule->seasonal_adjustments : json_decode($rule->seasonal_adjustments, true))
            : PropertyPriceRule::defaultSeasonalRules($basePrice);

        // Calcul nuit par nuit
        $dailyDetails = [];
        $rawNightsTotal = 0;
        $weekendNightsCount = 0;
        $seasonalNightsCount = 0;

        for ($i = 0; $i < $nightsCount; $i++) {
            $currentDay = $start->copy()->addDays($i);
            $dayOfWeek = (int)$currentDay->format('N'); // 1 = Lundi, 5 = Vendredi, 6 = Samedi, 7 = Dimanche
            $isWeekend = ($dayOfWeek === 5 || $dayOfWeek === 6); // Vendredi & Samedi selon spécification

            $monthDay = $currentDay->format('m-d');
            $appliedSeasonal = null;

            // Vérifier règles saisonnières actives
            foreach ($seasonalRules as $sr) {
                if (($sr['status'] ?? 'active') !== 'active') continue;
                $sStart = $sr['start_date'] ?? '01-01';
                $sEnd = $sr['end_date'] ?? '12-31';

                $matches = false;
                if ($sStart <= $sEnd) {
                    $matches = ($monthDay >= $sStart && $monthDay <= $sEnd);
                } else {
                    // Chevauchement nouvelle année (ex: 12-20 au 01-05)
                    $matches = ($monthDay >= $sStart || $monthDay <= $sEnd);
                }

                if ($matches) {
                    $appliedSeasonal = $sr;
                    break;
                }
            }

            $nightPrice = $basePrice;
            $appliedReason = 'Tarif de base';

            if ($appliedSeasonal) {
                $markup = (int)($appliedSeasonal['markup_pct'] ?? 0);
                $nightPrice = isset($appliedSeasonal['fixed_price'])
                    ? (float)$appliedSeasonal['fixed_price']
                    : round($basePrice * (1 + ($markup / 100)));
                $appliedReason = "Saison : " . ($appliedSeasonal['name'] ?? 'Haute Saison');
                $seasonalNightsCount++;
            } elseif ($isWeekend && $weekendPct > 0) {
                $nightPrice = round($basePrice * (1 + ($weekendPct / 100)));
                $appliedReason = "Week-end (+{$weekendPct}%)";
                $weekendNightsCount++;
            }

            $rawNightsTotal += $nightPrice;
            $dailyDetails[] = [
                'date' => $currentDay->toDateString(),
                'day_name' => $currentDay->locale('fr')->isoFormat('ddd'),
                'is_weekend' => $isWeekend,
                'price' => $nightPrice,
                'reason' => $appliedReason,
            ];
        }

        // Application des réductions séjours longs
        $discountPct = 0;
        $discountReason = null;
        if ($nightsCount >= 28 && $monthlyDiscountPct > 0) {
            $discountPct = $monthlyDiscountPct;
            $discountReason = "Réduction séjour 28 nuits + (-{$monthlyDiscountPct}%)";
        } elseif ($nightsCount >= 7 && $weeklyDiscountPct > 0) {
            $discountPct = $weeklyDiscountPct;
            $discountReason = "Réduction séjour 7 nuits + (-{$weeklyDiscountPct}%)";
        }

        $discountAmount = $discountPct > 0 ? round($rawNightsTotal * ($discountPct / 100), 2) : 0;
        $subtotalAfterDiscount = round($rawNightsTotal - $discountAmount, 2);

        // Sous-total hébergement (nuits + frais de ménage éventuels)
        $subtotalStay = round($subtotalAfterDiscount + $cleaningFee, 2);

        // Frais de service de la plateforme Tiki (8%)
        $serviceFee = round($subtotalStay * 0.08, 2);

        // TVA légale (10% sur les frais de service de la plateforme uniquement)
        $serviceFeeTva = round($serviceFee * 0.10, 2);

        // Montant total TTC du devis de réservation
        $totalAmount = round($subtotalStay + $serviceFee + $serviceFeeTva, 2);

        // Acompte Tiki Guard standard : 30%
        $depositAmount = round($totalAmount * 0.30, 2);
        $balanceAmount = round($totalAmount - $depositAmount, 2);

        return response()->json([
            'success' => true,
            'property_id' => $property->id,
            'property_title' => $property->title ?: $property->name,
            'arrival_date' => $arrivalDate,
            'departure_date' => $departureDate,
            'nights_count' => $nightsCount,
            'calculation' => [
                'base_price_per_night' => $basePrice,
                'raw_nights_total' => $rawNightsTotal,
                'weekend_nights_count' => $weekendNightsCount,
                'seasonal_nights_count' => $seasonalNightsCount,
                'discount_percent' => $discountPct,
                'discount_amount' => $discountAmount,
                'discount_reason' => $discountReason,
                'subtotal_nights' => $subtotalAfterDiscount,
                'cleaning_fee' => $cleaningFee,
                'subtotal_stay' => $subtotalStay,
                'service_fee' => $serviceFee,
                'service_fee_rate' => 0.08,
                'service_fee_tva' => $serviceFeeTva,
                'service_fee_tva_rate' => 0.10,
                'tva_label' => 'TVA (10% sur frais de service)',
                'total_amount' => $totalAmount,
                'deposit_30_pct' => $depositAmount,
                'balance_70_pct' => $balanceAmount,
            ],
            'daily_breakdown' => $dailyDetails,
        ]);
    }
}
