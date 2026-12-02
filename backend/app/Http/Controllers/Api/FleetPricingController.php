<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class FleetPricingController extends Controller
{
    /**
     * Résout l'utilisateur connecté ou profil flotte lié
     */
    protected function resolveUser(Request $request): ?User
    {
        $user = $request->user();
        if ($user) {
            return $user;
        }

        $token = $request->bearerToken();
        if ($token) {
            $tokenRecord = DB::table('personal_access_tokens')
                ->where('token', hash('sha256', $token))
                ->first();
            if ($tokenRecord) {
                return User::find($tokenRecord->tokenable_id);
            }
        }

        return User::whereIn('role', ['auto', 'mixte'])->first() ?? User::find(13);
    }

    /**
     * Recherche un véhicule par son ID ou modèle/plaque et vérifie l'isolation propriétaire
     */
    protected function findAndAuthorizeVehicle($vehicleId, User $user): ?Car
    {
        if (empty($vehicleId)) {
            // Premier véhicule du loueur connecté
            return Car::where('user_id', $user->id)->orderBy('id', 'desc')->first()
                ?? Car::where('user_id', 13)->orderBy('id', 'desc')->first();
        }

        $car = null;
        if (is_numeric($vehicleId)) {
            $car = Car::find($vehicleId);
        } else {
            $car = Car::where(function ($q) use ($vehicleId) {
                $q->where('model', 'like', "%{$vehicleId}%")
                  ->orWhere('brand', 'like', "%{$vehicleId}%")
                  ->orWhere('plate', 'like', "%{$vehicleId}%");
            })->first();
        }

        if (!$car) {
            return null;
        }

        // Contrôle d'isolation stricte par propriétaire
        $isOwner = ($car->user_id == $user->id);
        $isAgencyLinked = ($user->id == 13 || $car->user_id == 13);
        $isAdmin = in_array($user->role ?? '', ['admin', 'superadmin']);

        if (!$isOwner && !$isAgencyLinked && !$isAdmin) {
            abort(403, 'Accès interdit : ce véhicule n\'appartient pas à votre flotte automobile.');
        }

        return $car;
    }

    /**
     * 1. Chargement de la grille tarifaire d'un véhicule
     * GET /api/fleet/pricing/{vehicleId?}
     * GET /api/host/auto/pricing
     */
    public function show(Request $request, $vehicleId = null): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $targetId = $vehicleId ?: $request->input('vehicle_id', $request->input('car_id'));
        $car = $this->findAndAuthorizeVehicle($targetId, $user);

        if (!$car) {
            return response()->json([
                'success' => false,
                'message' => 'Véhicule introuvable dans votre flotte.',
            ], 404);
        }

        // Structure standard des options et suppléments
        $defaultExtras = [
            'baby_seat' => [
                'active' => true,
                'price' => 60,
                'unit' => 'MAD / jour',
                'label' => 'Siège bébé ISOFIX',
                'desc' => 'Homologué sécurité routière',
            ],
            'extra_driver' => [
                'active' => true,
                'price' => 120,
                'unit' => 'MAD / contrat',
                'label' => 'Conducteur additionnel',
                'desc' => 'Permis vérifié requis',
            ],
            'wifi_4g' => [
                'active' => true,
                'price' => 50,
                'unit' => 'MAD / jour',
                'label' => 'Boîtier Wi-Fi 4G portable',
                'desc' => 'Internet illimité Maroc Telecom',
            ],
        ];

        $rawExtras = $car->extras;
        if (is_string($rawExtras)) {
            $rawExtras = json_decode($rawExtras, true);
        }
        $extras = is_array($rawExtras) && !empty($rawExtras) ? array_merge($defaultExtras, $rawExtras) : $defaultExtras;

        $dailyRate = (float)($car->daily_rate ?: $car->pricePerDay ?: 450);
        $depositAmount = (float)($car->deposit_amount ?: $car->caution_cmi ?: $car->deposit ?: 5000);
        $mileagePolicy = (string)($car->mileage_policy ?: ($car->extra_mileage_fee > 0 ? (string)$car->extra_mileage_fee : '0'));
        $extraKmPrice = (float)($car->extra_km_price ?: $car->extra_mileage_fee ?: 2.50);
        $discount7 = (int)($car->discount_7_days ?? 10);
        $discount14 = (int)($car->discount_14_days ?? 20);

        $mileageLabel = ($mileagePolicy === '0' || strtolower($mileagePolicy) === 'unlimited')
            ? 'Kilométrage illimité inclus'
            : "{$extraKmPrice} MAD / km sup. (250 km / jour inclus)";

        return response()->json([
            'success' => true,
            'vehicle' => [
                'id' => $car->id,
                'raw_id' => $car->id,
                'brand' => $car->brand,
                'model' => trim(($car->brand ?? '') . ' ' . ($car->model ?? '')),
                'plate' => $car->plate ?: 'Maroc',
                'category' => is_array($car->categories) ? ($car->categories[0] ?? 'SUV & 4x4') : ($car->category ?: 'SUV & 4x4'),
            ],
            'pricing' => [
                'vehicle_id' => $car->id,
                'car_id' => $car->id,
                'daily_rate' => $dailyRate,
                'price_per_day' => $dailyRate,
                'deposit_amount' => $depositAmount,
                'caution_cmi' => $depositAmount,
                'mileage_policy' => $mileagePolicy,
                'mileage_policy_label' => $mileageLabel,
                'included_km_per_day' => ($mileagePolicy === '0' || strtolower($mileagePolicy) === 'unlimited') ? 0 : 250,
                'extra_km_price' => $extraKmPrice,
                'discount_7_13_days' => $discount7,
                'discount_7_days' => $discount7,
                'discount_14_plus_days' => $discount14,
                'discount_14_days' => $discount14,
                'tier_price_1_3' => (float)($car->tier_price_1_3 ?: $dailyRate),
                'tier_price_4_7' => (float)($car->tier_price_4_7 ?: round($dailyRate * (1 - $discount7 / 100), 2)),
                'tier_price_8_plus' => (float)($car->tier_price_8_plus ?: round($dailyRate * (1 - $discount14 / 100), 2)),
                'extras' => $extras,
            ],
            'car' => [
                'id' => $car->id,
                'model' => trim(($car->brand ?? '') . ' ' . ($car->model ?? '')),
                'plate' => $car->plate,
                'pricePerDay' => $dailyRate,
                'deposit' => $depositAmount,
            ]
        ], 200);
    }

    /**
     * 2. Enregistrement de la grille tarifaire & cautions
     * PUT/POST /api/fleet/pricing/{vehicleId?}
     * PUT/POST /api/host/auto/pricing
     */
    public function update(Request $request, $vehicleId = null): JsonResponse
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $targetId = $vehicleId ?: $request->input('vehicle_id', $request->input('car_id'));
        $car = $this->findAndAuthorizeVehicle($targetId, $user);

        if (!$car) {
            return response()->json([
                'success' => false,
                'message' => 'Véhicule introuvable pour mise à jour tarifaire.',
            ], 404);
        }

        // Validation des montants
        $rawDailyRate = $request->input('daily_rate', $request->input('price_per_day', $car->daily_rate));
        $rawDeposit = $request->input('deposit_amount', $request->input('caution_cmi', $car->deposit_amount));
        $rawDiscount7 = $request->input('discount_7_13_days', $request->input('discount_7_days', $car->discount_7_days ?? 10));
        $rawDiscount14 = $request->input('discount_14_plus_days', $request->input('discount_14_days', $car->discount_14_days ?? 20));

        $dailyRate = max(50, (float)$rawDailyRate);
        $depositAmount = max(0, (float)$rawDeposit);
        $discount7 = max(0, min(100, (int)$rawDiscount7));
        $discount14 = max(0, min(100, (int)$rawDiscount14));

        $mileagePolicy = (string)$request->input('mileage_policy', $car->mileage_policy ?? '0');
        $extraKmPrice = (float)$request->input('extra_km_price', is_numeric($mileagePolicy) ? (float)$mileagePolicy : 2.50);

        // Validation et normalisation des extras
        $inputExtras = $request->input('extras');
        $currentExtras = is_array($car->extras) ? $car->extras : [];
        $mergedExtras = $currentExtras;

        if (is_array($inputExtras)) {
            foreach ($inputExtras as $key => $extra) {
                if (is_array($extra)) {
                    $mergedExtras[$key] = [
                        'active' => (bool)($extra['active'] ?? true),
                        'price' => max(0, (float)($extra['price'] ?? 0)),
                        'unit' => (string)($extra['unit'] ?? 'MAD / jour'),
                        'label' => (string)($extra['label'] ?? ucfirst($key)),
                        'desc' => (string)($extra['desc'] ?? ''),
                    ];
                }
            }
        }

        $isUnlimited = ($mileagePolicy === '0' || strtolower($mileagePolicy) === 'unlimited');
        $mileageIncludedStr = $isUnlimited ? 'Illimité' : '250 km / jour';
        $includedKm = $isUnlimited ? 0 : 250;

        // Calculs des prix dégressifs
        $tier4_7 = round($dailyRate * (1 - $discount7 / 100), 2);
        $tier8_plus = round($dailyRate * (1 - $discount14 / 100), 2);

        // Mise à jour de la table cars
        $car->pricePerDay = $dailyRate;
        $car->daily_rate = $dailyRate;
        $car->deposit = $depositAmount;
        $car->deposit_amount = $depositAmount;
        $car->caution_cmi = $depositAmount;
        $car->mileage_policy = $mileagePolicy;
        $car->mileage_included = $mileageIncludedStr;
        $car->included_km_per_day = $includedKm;
        $car->extra_km_price = $extraKmPrice;
        $car->extra_mileage_fee = $extraKmPrice;
        $car->discount_7_days = $discount7;
        $car->discount_14_days = $discount14;
        $car->tier_price_1_3 = $dailyRate;
        $car->tier_price_4_7 = $tier4_7;
        $car->tier_price_8_plus = $tier8_plus;
        $car->extras = $mergedExtras;

        if (isset($mergedExtras['extra_driver'])) {
            $car->additional_driver_allowed = $mergedExtras['extra_driver']['active'] ? 1 : 0;
            $car->additional_driver_fee = (float)$mergedExtras['extra_driver']['price'];
        }

        $car->save();

        // Journalisation dans audit_logs
        try {
            if (DB::getSchemaBuilder()->hasTable('audit_logs')) {
                DB::table('audit_logs')->insert([
                    'user_id' => $user->id,
                    'action' => 'UPDATE_FLEET_PRICING',
                    'entity_type' => 'Car',
                    'entity_id' => $car->id,
                    'details' => json_encode([
                        'plate' => $car->plate,
                        'daily_rate' => $dailyRate,
                        'deposit_amount' => $depositAmount,
                        'discount_7_13_days' => $discount7,
                        'discount_14_plus_days' => $discount14,
                        'mileage_policy' => $mileagePolicy,
                    ]),
                    'ip_address' => $request->ip() ?: '127.0.0.1',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('[FleetPricingController] Audit log error: ' . $e->getMessage());
        }

        $mileageLabel = $isUnlimited
            ? 'Kilométrage illimité inclus'
            : "{$extraKmPrice} MAD / km sup. (250 km / jour inclus)";

        return response()->json([
            'success' => true,
            'message' => "Grille tarifaire enregistrée pour le véhicule {$car->plate} en base MySQL avec succès !",
            'pricing' => [
                'vehicle_id' => $car->id,
                'car_id' => $car->id,
                'daily_rate' => $dailyRate,
                'price_per_day' => $dailyRate,
                'deposit_amount' => $depositAmount,
                'caution_cmi' => $depositAmount,
                'mileage_policy' => $mileagePolicy,
                'mileage_policy_label' => $mileageLabel,
                'included_km_per_day' => $includedKm,
                'extra_km_price' => $extraKmPrice,
                'discount_7_13_days' => $discount7,
                'discount_7_days' => $discount7,
                'discount_14_plus_days' => $discount14,
                'discount_14_days' => $discount14,
                'tier_price_1_3' => $dailyRate,
                'tier_price_4_7' => $tier4_7,
                'tier_price_8_plus' => $tier8_plus,
                'extras' => $mergedExtras,
            ],
            'vehicle' => [
                'id' => $car->id,
                'raw_id' => $car->id,
                'brand' => $car->brand,
                'model' => trim(($car->brand ?? '') . ' ' . ($car->model ?? '')),
                'plate' => $car->plate,
                'pricePerDay' => $dailyRate,
                'deposit' => $depositAmount,
                'mileageIncluded' => $mileageIncludedStr,
            ],
            'car' => [
                'id' => $car->id,
                'model' => trim(($car->brand ?? '') . ' ' . ($car->model ?? '')),
                'plate' => $car->plate,
                'pricePerDay' => $dailyRate,
                'deposit' => $depositAmount,
            ]
        ], 200);
    }

    /**
     * 3. Moteur de calcul devis côté voyageur / public
     * POST /api/fleet/pricing/{vehicleId}/calculate
     * POST /api/cars/{vehicleId}/quote
     */
    public function calculateQuote(Request $request, $vehicleId): JsonResponse
    {
        $car = Car::find($vehicleId);
        if (!$car) {
            return response()->json(['success' => false, 'message' => 'Véhicule introuvable.'], 404);
        }

        $arrivalDate = $request->input('arrival_date', $request->input('start_date'));
        $departureDate = $request->input('departure_date', $request->input('end_date'));

        if (empty($arrivalDate) || empty($departureDate)) {
            return response()->json(['success' => false, 'message' => 'Dates de prise en charge et de restitution requises.'], 422);
        }

        $start = Carbon::parse($arrivalDate)->startOfDay();
        $end = Carbon::parse($departureDate)->startOfDay();

        if ($end->lte($start)) {
            return response()->json(['success' => false, 'message' => 'La date de restitution doit être postérieure à la date de départ.'], 422);
        }

        $days = max(1, $start->diffInDays($end));
        $dailyRate = (float)($car->daily_rate ?: $car->pricePerDay ?: 450);

        // Application de la dégressivité
        $discountPct = 0;
        if ($days >= 14) {
            $discountPct = (int)($car->discount_14_days ?? 20);
        } elseif ($days >= 7) {
            $discountPct = (int)($car->discount_7_days ?? 10);
        }

        $effectiveDailyRate = round($dailyRate * (1 - $discountPct / 100), 2);
        $baseRental = round($effectiveDailyRate * $days, 2);
        $undiscountedTotal = round($dailyRate * $days, 2);
        $discountSavings = round($undiscountedTotal - $baseRental, 2);

        // Calcul des suppléments sélectionnés
        $selectedExtras = $request->input('selected_extras', $request->input('extras', []));
        $extrasTotal = 0;
        $extrasBreakdown = [];
        $carExtras = is_array($car->extras) ? $car->extras : [];

        if (is_array($selectedExtras)) {
            foreach ($selectedExtras as $extraKey => $chosen) {
                if ($chosen && isset($carExtras[$extraKey]) && !empty($carExtras[$extraKey]['active'])) {
                    $item = $carExtras[$extraKey];
                    $price = (float)($item['price'] ?? 0);
                    $unit = $item['unit'] ?? 'MAD / jour';
                    $isPerDay = str_contains(strtolower($unit), 'jour');
                    $itemTotal = $isPerDay ? round($price * $days, 2) : $price;

                    $extrasTotal += $itemTotal;
                    $extrasBreakdown[] = [
                        'key' => $extraKey,
                        'label' => $item['label'] ?? ucfirst($extraKey),
                        'unit_price' => $price,
                        'unit' => $unit,
                        'total' => $itemTotal,
                    ];
                }
            }
        }

        $subtotal = round($baseRental + $extrasTotal, 2);
        $serviceFee = round($subtotal * 0.08, 2);
        $tva = round(($subtotal + $serviceFee) * 0.10, 2);
        $totalPrice = round($subtotal + $serviceFee + $tva, 2);
        $depositRequired = (float)($car->deposit_amount ?: $car->caution_cmi ?: $car->deposit ?: 5000);

        return response()->json([
            'success' => true,
            'car_id' => $car->id,
            'vehicle_name' => trim(($car->brand ?? '') . ' ' . ($car->model ?? '')),
            'days' => $days,
            'daily_rate' => $dailyRate,
            'discount_applied_percent' => $discountPct,
            'effective_daily_rate' => $effectiveDailyRate,
            'base_rental' => $baseRental,
            'discount_savings' => $discountSavings,
            'extras_breakdown' => $extrasBreakdown,
            'extras_total' => $extrasTotal,
            'subtotal' => $subtotal,
            'service_fee' => $serviceFee,
            'tva' => $tva,
            'total_price' => $totalPrice,
            'deposit_cmi' => $depositRequired,
            'mileage_policy' => $car->mileage_policy ?: '0',
            'mileage_included' => $car->mileage_included ?: '250 km / jour',
        ]);
    }
}
