<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\User;
use App\Models\Property;
use App\Models\Car;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BookingService
{
    protected AuditLoggerService $auditLogger;

    public function __construct(AuditLoggerService $auditLogger)
    {
        $this->auditLogger = $auditLogger;
    }

    /**
     * Purge automatique des réservations en attente expirées
     */
    public function purgeExpiredBookings(): void
    {
        try {
            Booking::where('status', Booking::STATUS_PENDING_HOST)
                ->where('expires_at', '<', Carbon::now())
                ->update(['status' => Booking::STATUS_EXPIRED]);

            Booking::where('status', Booking::STATUS_ACCEPTED_PAYMENT_PENDING)
                ->where('expires_at', '<', Carbon::now())
                ->update(['status' => Booking::STATUS_EXPIRED]);
        } catch (\Throwable $e) {
            // Silencieux
        }
    }

    /**
     * Création d'une réservation (Immobilier ou Véhicule)
     */
    public function createBooking(array $payload, ?User $user, ?string $ipAddress = null): Booking
    {
        $this->purgeExpiredBookings();

        // 1. Extraction et tolérance complète sur les alias de dates
        $arrivalDate = $payload['arrival_date'] ?? $payload['arrivalDate'] ?? $payload['start_date'] ?? $payload['startDate'] ?? $payload['check_in'] ?? null;
        $departureDate = $payload['departure_date'] ?? $payload['departureDate'] ?? $payload['end_date'] ?? $payload['endDate'] ?? $payload['check_out'] ?? null;

        if ($arrivalDate) {
            try {
                $arrivalDate = Carbon::parse($arrivalDate)->format('Y-m-d');
            } catch (\Throwable $e) {}
        }
        if ($departureDate) {
            try {
                $departureDate = Carbon::parse($departureDate)->format('Y-m-d');
            } catch (\Throwable $e) {}
        }

        if ($arrivalDate && $departureDate && $departureDate < $arrivalDate) {
            throw ValidationException::withMessages([
                'dates' => 'La date de restitution doit être postérieure ou égale à la date de prise en charge.'
            ]);
        }

        $todayStr = Carbon::today()->toDateString();
        if (($arrivalDate && $arrivalDate < $todayStr) || ($departureDate && $departureDate < $todayStr)) {
            throw ValidationException::withMessages([
                'dates' => 'Vous ne pouvez pas réserver à une date passée.'
            ]);
        }

        // Calcul dynamique des nuits / jours
        $nights = $payload['nights'] ?? $payload['days'] ?? null;
        if (!$nights && $arrivalDate && $departureDate) {
            try {
                $nights = Carbon::parse($arrivalDate)->diffInDays(Carbon::parse($departureDate));
            } catch (\Throwable $e) {
                $nights = 1;
            }
        }
        $nights = max(1, (int) ($nights ?? 1));

        // 2. Coordonnées voyageur
        $traveler = $payload['traveler'] ?? [];
        $firstName = $payload['first_name'] ?? $payload['firstName'] ?? ($traveler['firstName'] ?? ($user ? $user->name : 'Voyageur'));
        $lastName = $payload['last_name'] ?? $payload['lastName'] ?? ($traveler['lastName'] ?? 'Tiki');
        $email = $payload['email'] ?? ($traveler['email'] ?? ($user ? $user->email : 'traveler@tiki.ma'));
        $phone = $payload['phone'] ?? ($traveler['phone'] ?? ($user ? $user->phone : '+212 6 00 00 00 00'));

        $userId = $user ? $user->id : ($payload['user_id'] ?? ($payload['userId'] ?? ($payload['client_id'] ?? null)));
        if (!$userId && $email) {
            $foundUser = User::where('email', $email)->first();
            if ($foundUser) {
                $userId = $foundUser->id;
            }
        }

        // 3. Identification du bien & propriétaire
        $propertyId = $payload['property_id'] ?? $payload['propertyId'] ?? null;
        $propertyName = $payload['property_name'] ?? $payload['propertyName'] ?? null;
        $hostId = $payload['host_id'] ?? null;

        if ($propertyId) {
            $prop = Property::find($propertyId);
            if ($prop) {
                $propertyName = $propertyName ?: ($prop->title ?? $prop->name);
                $hostId = $prop->user_id ?: ($prop->host_id ?: $hostId);
            }
            if (!$hostId) {
                $firstHost = User::whereIn('role', ['host', 'mixte'])->first();
                $hostId = $firstHost ? $firstHost->id : 12;
            }
        }

        $carId = $payload['car_id'] ?? $payload['carId'] ?? null;
        $carName = $payload['car_name'] ?? $payload['carName'] ?? null;
        $isCar = !empty($carId) || (($payload['type'] ?? '') === 'car');

        $car = null;
        if ($carId) {
            $car = Car::find($carId);
            if ($car) {
                $carStatus = mb_strtolower(trim((string)($car->status ?? '')), 'UTF-8');
                if (in_array($carStatus, ['pending', 'en_attente', 'attente', 'en attente', 'en attente de validation', 'pending_approval', 'rejected', 'rejetee', 'rejetée', 'refused', 'refuse', 'rejeté'])) {
                    throw ValidationException::withMessages([
                        'car' => 'Ce véhicule est en attente de validation par Tiki.ma et ne peut pas encore être réservé.'
                    ]);
                }
                $carName = $carName ?: ($car->name ?? trim(($car->brand ?? '') . ' ' . ($car->model ?? '')));
                if (!$hostId) {
                    $hostId = $car->user_id ?? $car->host_id;
                }
            }
            if (!$hostId) {
                $firstAuto = User::whereIn('role', ['auto', 'mixte'])->first();
                $hostId = $firstAuto ? $firstAuto->id : 13;
            }
        }

        if (!$propertyId && !$carId) {
            throw ValidationException::withMessages([
                'booking' => 'Veuillez spécifier un hébergement (property_id) ou un véhicule (car_id) pour effectuer la réservation.'
            ]);
        }

        // 4. Vérification des conflits de dates
        if ($arrivalDate && $departureDate) {
            $conflictQuery = Booking::where(function ($q) use ($userId) {
                $q->whereIn('status', [
                    Booking::STATUS_CONFIRMED,
                    Booking::STATUS_ACCEPTED_PAYMENT_PENDING,
                    'in_progress'
                ])->orWhere(function ($sub) use ($userId) {
                    $sub->where('status', Booking::STATUS_PENDING_HOST)
                        ->where(function ($exp) {
                            $exp->whereNull('expires_at')->orWhere('expires_at', '>', Carbon::now());
                        });
                    if ($userId) {
                        $sub->where('user_id', '!=', $userId);
                    }
                });
            })
            ->where(function ($q) use ($arrivalDate, $departureDate) {
                $q->where('arrival_date', '<', $departureDate)
                  ->where('departure_date', '>', $arrivalDate);
            });

            if ($isCar && $carId) {
                $conflictQuery->where('car_id', $carId);
                $conflict = $conflictQuery->first();
                if ($conflict) {
                    throw ValidationException::withMessages([
                        'dates' => 'Ce véhicule est indisponible du ' . Carbon::parse($conflict->arrival_date)->format('d/m/Y') . ' au ' . Carbon::parse($conflict->departure_date)->format('d/m/Y') . '.'
                    ]);
                }
            } elseif ($propertyId) {
                $conflictQuery->where('property_id', $propertyId);
                $conflict = $conflictQuery->first();
                if ($conflict) {
                    throw ValidationException::withMessages([
                        'dates' => 'Cet hébergement est indisponible du ' . Carbon::parse($conflict->arrival_date)->format('d/m/Y') . ' au ' . Carbon::parse($conflict->departure_date)->format('d/m/Y') . '.'
                    ]);
                }
            }
        }

        // 5. Calculs financiers
        $guestsCount = (int) ($payload['guests_count'] ?? $payload['guestsCount'] ?? 1);
        $guestsCount = max(1, $guestsCount);

        $total = (float) ($payload['total_price'] ?? ($payload['totalPrice'] ?? ($payload['totalAmount'] ?? ($payload['pricing']['total'] ?? 0))));
        if ($total <= 0 && $isCar && $car) {
            $daily = (float) ($car->pricePerDay ?: ($car->price_per_day ?: 0));
            if ($daily > 0) {
                $base = $daily * $nights;
                $fee = round($base * 0.08);
                $tva = round(($base + $fee) * 0.10);
                $total = $base + $fee + $tva;
            }
        }
        $pickupLocation = $payload['pickup_location'] ?? $payload['pickupLocation'] ?? null;

        $reference = ($isCar ? 'TK-AUTO-' : 'TK-PROP-') . strtoupper(Str::random(6));

        $commissionRate = $isCar ? 0.08 : 0.10;
        $commissionAmount = round($total * $commissionRate, 2);
        $depositAmount = round($total * 0.30, 2);
        $balanceAmount = round($total - $depositAmount, 2);
        $payoutAmount = round($total - $commissionAmount, 2);
        $expiresAt = Carbon::now()->addHours(24);

        $cleanPricing = is_array($payload['pricing'] ?? null) ? $payload['pricing'] : [];
        $cancellationPolicy = $payload['cancellation_policy'] ?? 'moderee';

        // 6. Enregistrement de la réservation
        $booking = Booking::create([
            'reference' => $reference,
            'user_id' => $userId,
            'client_id' => $userId,
            'host_id' => $hostId,
            'property_id' => $propertyId,
            'property_name' => $propertyName,
            'car_id' => $carId,
            'car_name' => $carName,
            'pickup_location' => $pickupLocation,
            'first_name' => $firstName ?: 'Voyageur',
            'last_name' => $lastName ?: 'Tiki',
            'email' => $email ?: 'traveler@tiki.ma',
            'phone' => $phone ?: '+212 6 00 00 00 00',
            'arrival_date' => $arrivalDate,
            'departure_date' => $departureDate,
            'nights' => $nights,
            'guests_count' => $guestsCount,
            'total_price' => $total,
            'total_amount' => $total,
            'deposit_amount' => $depositAmount,
            'balance_amount' => $balanceAmount,
            'commission_amount' => $commissionAmount,
            'payout_amount' => $payoutAmount,
            'payout_status' => Booking::PAYOUT_EN_ATTENTE,
            'cancellation_policy' => $cancellationPolicy,
            'expires_at' => $expiresAt,
            'pricing_details' => array_merge(
                $cleanPricing,
                [
                    'gross_total' => $total,
                    'deposit_required' => $depositAmount,
                    'balance_due' => $balanceAmount,
                    'tiki_commission' => $commissionAmount,
                    'supplier_payout' => $payoutAmount,
                    'pickup_location' => $pickupLocation,
                    'cancellation_policy' => $cancellationPolicy,
                ]
            ),
            'status' => Booking::STATUS_PENDING_HOST,
        ]);

        // 7. Création automatique de conversation & message de bienvenue
        if ($hostId && $userId) {
            try {
                $subject = $propertyName ?: ($carName ?: "Réservation {$reference}");
                $conversation = Conversation::create([
                    'client_id' => $userId,
                    'host_id' => $hostId,
                    'booking_id' => $booking->id,
                    'subject' => $subject,
                    'last_message' => "Nouvelle demande de réservation pour {$subject} ({$reference}).",
                    'last_message_at' => now(),
                ]);

                Message::create([
                    'conversation_id' => $conversation->id,
                    'sender_id' => $userId,
                    'receiver_id' => $hostId,
                    'booking_id' => $booking->id,
                    'body' => "Bonjour ! J'ai effectué une demande de réservation pour {$subject} du {$arrivalDate} au {$departureDate} (Réf : {$reference}, Montant : {$total} MAD).",
                    'is_system' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (\Throwable $e) {}
        }

        // 8. Si véhicule : enregistrement automatique dans vehicle_inspections & vehicle_handovers
        if ($carId) {
            try {
                $clientDisplayName = trim("{$firstName} {$lastName}");
                $insId = DB::table('vehicle_inspections')->insertGetId([
                    'booking_id' => $booking->id,
                    'car_id' => $carId,
                    'booking_reference' => $reference,
                    'vehicle_title' => $carName,
                    'registration_plate' => $payload['plate'] ?? '12345-A-26',
                    'client_name' => $clientDisplayName,
                    'client_phone' => $phone,
                    'location' => $pickupLocation ?: 'Aéroport Marrakech Menara (RAK)',
                    'inspection_type' => 'depart',
                    'scheduled_date' => $arrivalDate ?: now()->format('Y-m-d'),
                    'scheduled_time' => '10h30',
                    'mileage' => 42500,
                    'fuel_level' => '8/8 (Plein)',
                    'body_condition' => 'Conforme / 0 rayure signalée',
                    'status' => 'valide',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                if (\Illuminate\Support\Facades\Schema::hasTable('vehicle_handovers')) {
                    DB::table('vehicle_handovers')->insert([
                        'booking_id' => $booking->id,
                        'car_id' => $carId,
                        'user_id' => $userId,
                        'reference' => $reference,
                        'type' => 'depart',
                        'scheduled_at' => $arrivalDate ?: now(),
                        'location' => $pickupLocation ?: 'Aéroport Marrakech Menara (RAK)',
                        'status' => 'pending',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            } catch (\Throwable $e) {}
        }

        // 9. Traçabilité Audit Log
        $this->auditLogger->log(
            $userId,
            'NOUVELLE_RESERVATION',
            $isCar ? 'Véhicule' : 'Logement',
            $booking->id,
            [
                'reference' => $reference,
                'amount' => $total,
                'host_id' => $hostId,
                'pickup_location' => $pickupLocation,
            ],
            $ipAddress
        );

        return $booking;
    }

    /**
     * Validation d'une réservation par l'hôte / loueur
     */
    public function acceptBooking(Booking $booking, ?User $actor, ?string $ipAddress = null): Booking
    {
        $booking->update([
            'status' => Booking::STATUS_CONFIRMED,
            'payout_status' => 'bloque_sequestre_cmi',
        ]);

        // Si véhicule : création automatique / confirmation de remise de clés et inspection départ
        if ($booking->car_id) {
            try {
                $car = Car::find($booking->car_id);
                $plate = $car?->plate ?: ($car?->registration_number ?: '12345-A-26');
                $carTitle = $car ? trim(($car->brand ?? '') . ' ' . ($car->model ?? '')) : ($booking->car_name ?: 'Véhicule Flotte');
                $vehicleWithPlate = $carTitle . ($plate ? " · {$plate}" : '');
                $clientName = trim(($booking->first_name ?? '') . ' ' . ($booking->last_name ?? ''));
                if (empty($clientName) && $booking->user) {
                    $clientName = $booking->user->name;
                }
                $clientName = $clientName ?: 'Voyageur';
                $clientPhone = $booking->phone ?: ($booking->user?->phone ?: '+212 6 00 00 00 00');
                $location = $booking->pickup_location ?: 'Aéroport Casablanca Mohammed V (CMN)';

                DB::table('vehicle_inspections')->updateOrInsert(
                    [
                        'booking_id' => $booking->id,
                        'inspection_type' => 'depart',
                    ],
                    [
                        'car_id' => $booking->car_id,
                        'host_id' => $booking->host_id,
                        'booking_reference' => $booking->reference,
                        'vehicle_title' => $vehicleWithPlate,
                        'registration_plate' => $plate,
                        'client_name' => $clientName,
                        'client_phone' => $clientPhone,
                        'mileage' => $car?->mileage ?: 28500,
                        'fuel_level' => '4/4 Plein',
                        'body_condition' => 'RAS',
                        'tires_condition' => 'Conforme',
                        'accessories' => json_encode(['Roue de secours', 'Gilet', 'Triangle', 'Câble']),
                        'observations' => "État des lieux de départ pour la réservation #{$booking->reference}",
                        'signature_certified' => 1,
                        'status' => 'valide',
                        'location' => $location,
                        'scheduled_time' => '10h30',
                        'scheduled_date' => $booking->arrival_date ? Carbon::parse($booking->arrival_date)->toDateString() : Carbon::now()->toDateString(),
                        'created_at' => Carbon::now(),
                        'updated_at' => Carbon::now(),
                    ]
                );

                if (\Illuminate\Support\Facades\Schema::hasTable('vehicle_handovers')) {
                    DB::table('vehicle_handovers')->updateOrInsert(
                        [
                            'booking_id' => $booking->id,
                            'type' => 'depart',
                        ],
                        [
                            'car_id' => $booking->car_id,
                            'host_id' => $booking->host_id,
                            'vehicle_title' => $vehicleWithPlate,
                            'client_name' => $clientName,
                            'client_phone' => $clientPhone,
                            'location' => $location,
                            'mileage' => $car?->mileage ?: 28500,
                            'fuel_level' => 'Plein 100%',
                            'body_condition' => 'Bon état (0 rayure neuve)',
                            'deposit_locked' => 1,
                            'status' => 'valide',
                            'handover_date' => $booking->arrival_date ? Carbon::parse($booking->arrival_date) : Carbon::now(),
                            'created_at' => Carbon::now(),
                            'updated_at' => Carbon::now(),
                        ]
                    );
                }
            } catch (\Throwable $e) {}
        }

        // Notification de confirmation dans la conversation
        try {
            $conv = Conversation::where('booking_id', $booking->id)->first();
            if ($conv) {
                Message::create([
                    'conversation_id' => $conv->id,
                    'sender_id' => $actor ? $actor->id : $booking->host_id,
                    'receiver_id' => $booking->user_id ?: $booking->client_id,
                    'booking_id' => $booking->id,
                    'property_id' => $booking->property_id,
                    'body' => "Votre réservation #{$booking->reference} a été validée par l'hôte. Elle est maintenant confirmée !",
                    'content' => "Votre réservation #{$booking->reference} a été validée par l'hôte. Elle est maintenant confirmée !",
                    'is_read' => false,
                ]);
                $conv->touch();
            }
        } catch (\Throwable $e) {}

        $this->auditLogger->log(
            $actor ? $actor->id : $booking->host_id,
            'VALIDATION_RESERVATION',
            $booking->car_id ? 'Véhicule' : 'Logement',
            $booking->id,
            [
                'reference' => $booking->reference,
                'action' => 'accept',
                'amount' => $booking->total_price,
            ],
            $ipAddress
        );

        return $booking;
    }

    /**
     * Refus d'une réservation par l'hôte / loueur
     */
    public function rejectBooking(Booking $booking, ?User $actor, ?string $reason = null, ?string $ipAddress = null): Booking
    {
        $finalReason = $reason ?: 'Non disponible aux dates demandées';
        $booking->update([
            'status' => Booking::STATUS_REJECTED,
            'rejection_reason' => $finalReason,
        ]);

        try {
            $conv = Conversation::where('booking_id', $booking->id)->first();
            if ($conv) {
                Message::create([
                    'conversation_id' => $conv->id,
                    'sender_id' => $actor ? $actor->id : $booking->host_id,
                    'receiver_id' => $booking->user_id ?: $booking->client_id,
                    'booking_id' => $booking->id,
                    'property_id' => $booking->property_id,
                    'body' => "Votre demande de réservation #{$booking->reference} a été refusée par l'hôte. Motif : {$finalReason}",
                    'content' => "Votre demande de réservation #{$booking->reference} a été refusée par l'hôte. Motif : {$finalReason}",
                    'is_read' => false,
                ]);
                $conv->touch();
            }
        } catch (\Throwable $e) {}

        $this->auditLogger->log(
            $actor ? $actor->id : $booking->host_id,
            'REFUS_RESERVATION',
            $booking->car_id ? 'Véhicule' : 'Logement',
            $booking->id,
            [
                'reference' => $booking->reference,
                'reason' => $finalReason,
            ],
            $ipAddress
        );

        return $booking;
    }

    /**
     * Annulation d'une réservation
     */
    public function cancelBooking(Booking $booking, ?User $actor, ?string $reason = null, ?string $ipAddress = null): Booking
    {
        $finalReason = $reason ?: 'Annulation demandée par le client/hôte';
        $booking->update([
            'status' => Booking::STATUS_CANCELLED,
            'cancellation_reason' => $finalReason,
            'rejection_reason' => $finalReason,
        ]);

        $this->auditLogger->log(
            $actor ? $actor->id : $booking->user_id,
            'ANNULATION_RESERVATION',
            $booking->car_id ? 'Véhicule' : 'Logement',
            $booking->id,
            [
                'reference' => $booking->reference,
                'reason' => $finalReason,
            ],
            $ipAddress
        );

        return $booking;
    }

    /**
     * Validation forcée par le Super Admin
     */
    public function forceValidateBooking(Booking $booking, ?User $admin, ?string $ipAddress = null): Booking
    {
        $booking->update([
            'status' => Booking::STATUS_CONFIRMED,
            'payout_status' => 'bloque_sequestre_cmi',
        ]);

        $this->auditLogger->log(
            $admin ? $admin->id : 14,
            'ADMIN_FORCE_VALIDATE',
            'Booking',
            $booking->id,
            [
                'reference' => $booking->reference,
                'forced_by_admin' => $admin ? $admin->name : 'Super Administrateur',
            ],
            $ipAddress
        );

        return $booking;
    }

    /**
     * Libération du séquestre CMI vers le fournisseur par l'Admin
     */
    public function releaseEscrow(Booking $booking, ?User $admin, ?string $ipAddress = null): Booking
    {
        $booking->update([
            'status' => 'completed',
            'payout_status' => 'paye',
        ]);

        $this->auditLogger->log(
            $admin ? $admin->id : 14,
            'ADMIN_RELEASE_ESCROW',
            'Booking',
            $booking->id,
            [
                'reference' => $booking->reference,
                'net_amount' => $booking->payout_amount ?: round(($booking->total_price ?: 0) * 0.92, 2),
            ],
            $ipAddress
        );

        return $booking;
    }

    /**
     * Remboursement du voyageur par l'Admin (Litige)
     */
    public function refundBooking(Booking $booking, ?User $admin, ?string $reason = null, ?string $ipAddress = null): Booking
    {
        $booking->update([
            'status' => Booking::STATUS_CANCELLED,
            'payout_status' => 'rembourse',
            'cancellation_reason' => $reason ?: 'Litige résolu par Super Admin avec remboursement intégral.',
        ]);

        $this->auditLogger->log(
            $admin ? $admin->id : 14,
            'ADMIN_REFUND_BOOKING',
            'Booking',
            $booking->id,
            [
                'reference' => $booking->reference,
                'reason' => $reason,
                'refunded_amount' => $booking->total_price,
            ],
            $ipAddress
        );

        return $booking;
    }
}
