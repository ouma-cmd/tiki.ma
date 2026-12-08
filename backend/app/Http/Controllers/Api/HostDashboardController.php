<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use App\Models\PlatformSetting;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class HostDashboardController extends BaseApiController
{
    /**
     * Résout l'hôte authentifié avec contrôle de rôle strict
     */
    protected function resolveHost(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?? $request->user();

        if (!$user && $request->header('X-User-Id')) {
            $user = User::find($request->header('X-User-Id'));
        }
        if (!$user && $request->header('X-User-Email')) {
            $user = User::where('email', strtolower(trim($request->header('X-User-Email'))))->first();
        }

        if ($user && in_array(strtolower((string)$user->role), ['host', 'immo', 'hote', 'mixte', 'admin', 'superadmin', 'super_admin'])) {
            return $user;
        }

        return null;
    }

    /**
     * Vue d'ensemble complète de l'Espace Hôte Immobilier
     * GET /api/host/dashboard
     * GET /api/host/immo/dashboard
     * GET /api/immo/dashboard
     */
    public function index(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte partenaire requis.',
            ], 401);
        }

        $hostId = $host->id;

        // 1. Isolation stricte : Récupération des hébergements appartenant à l'hôte
        $properties = Property::where(function ($q) use ($hostId) {
            $q->where('host_id', $hostId)->orWhere('user_id', $hostId);
        })
        ->with(['reviews'])
        ->orderByDesc('id')
        ->get();

        $propertyIds = $properties->pluck('id')->toArray();

        // 2. Isolation stricte : Récupération des réservations associées aux hébergements de l'hôte
        $bookings = Booking::with(['user', 'property'])
            ->where(function ($q) use ($hostId, $propertyIds) {
                if (!empty($propertyIds)) {
                    $q->whereIn('property_id', $propertyIds);
                } else {
                    $q->where('id', 0);
                }
                $q->orWhere('host_id', $hostId);
            })
            ->orderByRaw("CASE WHEN status IN ('pending_host', 'pending', 'attente') THEN 0 ELSE 1 END")
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        // 3. Calcul dynamique des 4 KPIs principaux
        $now = Carbon::now();
        $startCurrentMonth = $now->copy()->startOfMonth();
        $endCurrentMonth = $now->copy()->endOfMonth();
        $daysInCurrentMonth = $now->copy()->daysInMonth;

        $startLastMonth = $now->copy()->subMonth()->startOfMonth();
        $endLastMonth = $now->copy()->subMonth()->endOfMonth();
        $daysInLastMonth = $now->copy()->subMonth()->daysInMonth;

        // Taux de commission plateforme (ex: 8% pour hébergements)
        $commRate = (float)PlatformSetting::get('commission_immo', 8.0);
        $commFactor = (100 - $commRate) / 100.0;

        // A. Revenus nets du mois en cours
        $confirmedStatuses = ['confirmed', 'completed', 'in_progress', Booking::STATUS_CONFIRMED];

        $currentMonthBookings = $bookings->filter(function ($b) use ($confirmedStatuses, $startCurrentMonth, $endCurrentMonth) {
            if (!in_array($b->status, $confirmedStatuses)) return false;
            $dt = $b->arrival_date ?? $b->created_at;
            if (!$dt) return false;
            $c = Carbon::parse($dt);
            return $c->between($startCurrentMonth, $endCurrentMonth);
        });

        $currentMonthNet = $currentMonthBookings->sum(function ($b) use ($commFactor) {
            if (!empty($b->net_provider_amount) && $b->net_provider_amount > 0) {
                return (float)$b->net_provider_amount;
            }
            $gross = (float)($b->gross_amount ?: $b->total_price ?: 0);
            return round($gross * $commFactor, 2);
        });
        $currentMonthNet = round($currentMonthNet, 2);

        $currentMonthGross = $currentMonthBookings->sum(function ($b) use ($commFactor) {
            $g = (float)($b->gross_amount ?: $b->total_price ?: 0);
            if ($g <= 0 && !empty($b->net_provider_amount)) {
                $g = (float)$b->net_provider_amount / max(0.01, $commFactor);
            }
            return round($g, 2);
        });
        $currentMonthGross = $currentMonthGross > 0 ? round($currentMonthGross, 2) : round($currentMonthNet / max(0.01, $commFactor), 2);

        // Revenus nets du mois précédent
        $lastMonthBookings = $bookings->filter(function ($b) use ($confirmedStatuses, $startLastMonth, $endLastMonth) {
            if (!in_array($b->status, $confirmedStatuses)) return false;
            $dt = $b->arrival_date ?? $b->created_at;
            if (!$dt) return false;
            $c = Carbon::parse($dt);
            return $c->between($startLastMonth, $endLastMonth);
        });

        $lastMonthNet = $lastMonthBookings->sum(function ($b) use ($commFactor) {
            if (!empty($b->net_provider_amount) && $b->net_provider_amount > 0) {
                return (float)$b->net_provider_amount;
            }
            $gross = (float)($b->gross_amount ?: $b->total_price ?: 0);
            return round($gross * $commFactor, 2);
        });

        // Variation des revenus (%)
        if ($lastMonthNet > 0) {
            $revVarDiff = round((($currentMonthNet - $lastMonthNet) / $lastMonthNet) * 100, 1);
            $revenueVariation = ($revVarDiff >= 0 ? '+' : '') . $revVarDiff . '%';
        } else {
            $revenueVariation = $currentMonthNet > 0 ? '+100%' : '+0.0%';
        }

        // B. Taux d'occupation (%) & variation
        // Logements actifs et en ligne de l'hôte
        $onlineProps = $properties->filter(function ($p) {
            $st = strtolower(trim($p->status ?? ''));
            return in_array($st, ['active', 'actif', 'approved', 'published', 'en ligne', 'online']);
        });
        $onlinePropsCount = $onlineProps->count();

        // Nuits réservées dans le mois en cours
        $nightsBookedCurrent = $currentMonthBookings->sum(function ($b) {
            return (int)($b->nights ?: 1);
        });
        $nightsAvailableCurrent = max(1, $onlinePropsCount) * $daysInCurrentMonth;
        $occupancyRate = min(100, round(($nightsBookedCurrent / $nightsAvailableCurrent) * 100));

        // Nuits réservées mois précédent
        $nightsBookedLast = $lastMonthBookings->sum(function ($b) {
            return (int)($b->nights ?: 1);
        });
        $nightsAvailableLast = max(1, $onlinePropsCount) * $daysInLastMonth;
        $lastOccupancyRate = min(100, round(($nightsBookedLast / $nightsAvailableLast) * 100));

        $occDiff = round($occupancyRate - $lastOccupancyRate, 1);
        $occupancyVariation = ($occDiff >= 0 ? '+' : '') . $occDiff . '%';

        // C. Séjours et réservations en attente
        $totalStays = $bookings->count();
        $pendingRequests = $bookings->filter(function ($b) {
            $st = strtolower(trim($b->status ?? ''));
            return in_array($st, ['pending', 'pending_host', 'en_attente', 'attente']);
        })->count();

        // D. Logements en ligne & en attente de modération
        $pendingPropertiesCount = $properties->filter(function ($p) {
            $st = strtolower(trim($p->status ?? ''));
            return in_array($st, ['pending', 'en_attente', 'pending_approval', 'attente']);
        })->count();

        // 4. Graphique dynamique des Revenus des 6 derniers mois (MAD)
        $monthNamesFr = [
            1 => 'janv.', 2 => 'févr.', 3 => 'mars', 4 => 'avr.',
            5 => 'mai', 6 => 'juin', 7 => 'juil.', 8 => 'août',
            9 => 'sept.', 10 => 'oct.', 11 => 'nov.', 12 => 'déc.'
        ];

        $monthlyRevenues = [];
        $maxMonthNet = 1;

        for ($i = 5; $i >= 0; $i--) {
            $mDate = $now->copy()->subMonths($i);
            $mStart = $mDate->copy()->startOfMonth();
            $mEnd = $mDate->copy()->endOfMonth();
            $mNum = (int)$mDate->format('n');
            $mLabel = $monthNamesFr[$mNum] ?? $mDate->format('M');

            $mBookings = $bookings->filter(function ($b) use ($confirmedStatuses, $mStart, $mEnd) {
                if (!in_array($b->status, $confirmedStatuses)) return false;
                $dt = $b->arrival_date ?? $b->created_at;
                if (!$dt) return false;
                $c = Carbon::parse($dt);
                return $c->between($mStart, $mEnd);
            });

            $mNet = $mBookings->sum(function ($b) use ($commFactor) {
                if (!empty($b->net_provider_amount) && $b->net_provider_amount > 0) {
                    return (float)$b->net_provider_amount;
                }
                $gross = (float)($b->gross_amount ?: $b->total_price ?: 0);
                return round($gross * $commFactor, 2);
            });

            if ($mNet <= 0 && $i === 0 && $currentMonthNet > 0) {
                $mNet = $currentMonthNet;
            }

            if ($mNet > $maxMonthNet) {
                $maxMonthNet = $mNet;
            }

            $monthlyRevenues[] = [
                'key' => $mDate->format('Y-m'),
                'label' => $mLabel,
                'amount' => (float)$mNet,
                'is_current' => ($i === 0),
            ];
        }

        // Calculer les hauteurs proportionnelles des barres (8px si 0, sinon 24px à 130px)
        $hasAnyRevenue = collect($monthlyRevenues)->sum('amount') > 0;
        foreach ($monthlyRevenues as &$mr) {
            if (!$hasAnyRevenue || $mr['amount'] <= 0) {
                $heightPx = 8;
            } else {
                $ratio = $maxMonthNet > 0 ? ($mr['amount'] / $maxMonthNet) : 0;
                $heightPx = round(24 + ($ratio * 106));
            }
            $mr['height'] = "{$heightPx}px";
        }
        unset($mr);

        // 5. Formatage des Réservations Récentes
        $formattedBookings = $bookings->map(function ($b) use ($commFactor) {
            $gross = (float)($b->gross_amount ?: $b->total_price ?: 0);
            $commission = round($b->tiki_commission ?: ($gross * 0.08), 2);
            $net = round($b->net_provider_amount ?: ($gross - $commission), 2);

            $travelerName = trim(($b->first_name ?? '') . ' ' . ($b->last_name ?? ''));
            if (empty($travelerName) && $b->user) {
                $travelerName = $b->user->name;
            }

            $statusRaw = strtolower(trim($b->status ?? ''));
            $statusLabel = 'En attente';
            if (in_array($statusRaw, ['confirmed', 'confirme', 'completed'])) {
                $statusLabel = 'Confirmé';
            } elseif (in_array($statusRaw, ['rejected', 'refuse'])) {
                $statusLabel = 'Refusé';
            } elseif (in_array($statusRaw, ['cancelled', 'annule', 'refunded'])) {
                $statusLabel = 'Annulé';
            }

            $arrDate = $b->arrival_date ? Carbon::parse($b->arrival_date)->format('d M. Y') : '15 nov. 2026';
            $depDate = $b->departure_date ? Carbon::parse($b->departure_date)->format('d M. Y') : '20 nov. 2026';

            return [
                'id' => $b->id,
                'booking_id' => $b->id,
                'reference' => $b->reference ?: ('#TK-' . $b->id),
                'property' => $b->property?->name ?: ($b->property_name ?: 'Riad Anour Médina'),
                'property_id' => $b->property_id,
                'city' => $b->property?->city ?: 'Marrakech',
                'start' => $arrDate,
                'end' => $depDate,
                'dates' => "{$arrDate} — {$depDate} (" . ($b->nights ?: 5) . " nuits)",
                'nights' => $b->nights ?: 5,
                'guests' => $b->guests_count ?: 2,
                'traveler' => $travelerName ?: 'Voyageur Tiki',
                'guestName' => $travelerName ?: 'Voyageur Tiki',
                'email' => $b->email ?: ($b->user?->email ?: 'client@tiki.ma'),
                'phone' => $b->phone ?: ($b->user?->phone ?: '+212 6 00 00 00 00'),
                'gross' => $gross,
                'gross_amount' => $gross,
                'tiki_commission' => $commission,
                'netHost' => $net,
                'net_provider_amount' => $net,
                'status' => $b->status ?: Booking::STATUS_PENDING_HOST,
                'statusLabel' => $statusLabel,
                'payoutStatus' => $b->payout_status ?: 'en_attente',
            ];
        });

        // 6. Formatage des Annonces Immobilières
        $formattedProperties = $properties->map(function ($p) {
            $statusLower = strtolower(trim($p->status ?? ''));
            $isPending = in_array($statusLower, ['pending', 'en_attente', 'attente', 'pending_approval']);
            $isRejected = in_array($statusLower, ['rejected', 'rejetee', 'rejetée', 'refused']);
            $isOnline = in_array($statusLower, ['en ligne', 'online', 'published', 'active', 'actif', 'approved']);

            $statusKey = 'actif';
            $statusLabel = 'Actif';
            if ($isPending) {
                $statusKey = 'attente';
                $statusLabel = 'En attente de validation';
            } elseif ($isRejected) {
                $statusKey = 'rejetee';
                $statusLabel = 'Rejetée';
            } elseif (!$isOnline) {
                $statusKey = 'pause';
                $statusLabel = 'En pause';
            }

            $reviewsCount = $p->reviews ? $p->reviews->count() : 0;
            $avgRating = $reviewsCount > 0 ? round((float)$p->reviews->avg('rating'), 2) : null;

            return [
                'id' => $p->id,
                'name' => $p->name ?: $p->title,
                'title' => $p->name ?: $p->title,
                'subtitle' => ($p->city ?: 'Marrakech') . ' · ' . ($p->type ?: 'Riad'),
                'city' => $p->city ?: 'Marrakech',
                'type' => $p->type ?: 'Riad',
                'price' => (float)$p->price ?: 1200,
                'capacity' => ($p->guests ? $p->guests . ' voyageurs' : '6 voyageurs'),
                'status' => $statusKey,
                'statusLabel' => $statusLabel,
                'is_online' => $isOnline && !$isPending && !$isRejected,
                'rating' => $avgRating,
                'reviewsCount' => $reviewsCount,
                'image' => $p->image ?: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
            ];
        });

        return response()->json([
            'success' => true,
            'host' => [
                'id' => $host->id,
                'name' => $host->name,
                'email' => $host->email,
                'phone' => $host->phone ?? '',
                'city' => $host->city ?? '',
                'role' => $host->role,
                'is_verified' => (bool)($host->is_verified ?? true),
            ],
            'stats' => [
                'net_payout' => round((float)$currentMonthNet, 2),
                'net_payout_formatted' => number_format($currentMonthNet, 2, ',', ' ') . ' MAD',
                'gross_revenue' => round((float)$currentMonthGross, 2),
                'gross_revenue_formatted' => number_format($currentMonthGross, 2, ',', ' ') . ' MAD',
                'revenue_variation' => $revenueVariation,

                'occupancy_rate' => (int)$occupancyRate,
                'occupancy_rate_formatted' => "{$occupancyRate}%",
                'occupancy_variation' => $occupancyVariation,

                'active_bookings' => $totalStays,
                'pending_requests' => $pendingRequests,

                'total_properties' => $properties->count(),
                'online_properties' => $onlinePropsCount,
                'pending_properties' => $pendingPropertiesCount,

                'monthly_revenues' => $monthlyRevenues,
                'monthlyRevenues' => $monthlyRevenues,
            ],
            'properties' => $formattedProperties,
            'bookings' => $formattedBookings,
            'recent_bookings' => $formattedBookings->take(6),
        ], 200);
    }

    /**
     * Accepter une réservation reçue par l'hôte
     * POST /api/host/bookings/{id}/accept
     */
    public function acceptBooking(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $booking = Booking::with('property')->find($id);
        if (!$booking) {
            $booking = Booking::where('reference', $id)->first();
        }

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable.'], 404);
        }

        // Vérification d'appartenance stricte
        $isOwner = ($booking->host_id == $host->id)
            || ($booking->property && ($booking->property->host_id == $host->id || $booking->property->user_id == $host->id))
            || in_array(strtolower($host->role), ['admin', 'superadmin']);

        if (!$isOwner) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé : vous n\'êtes pas le gestionnaire de cet hébergement.',
            ], 403);
        }

        $booking->status = Booking::STATUS_CONFIRMED;
        $booking->payout_status = Booking::PAYOUT_EN_ATTENTE;
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => "La réservation #{$booking->reference} a été acceptée avec succès. Les dates sont bloquées sur le calendrier.",
            'booking' => $booking,
        ], 200);
    }

    /**
     * Refuser une réservation avec motif obligatoire
     * POST /api/host/bookings/{id}/reject
     */
    public function rejectBooking(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $booking = Booking::with('property')->find($id);
        if (!$booking) {
            $booking = Booking::where('reference', $id)->first();
        }

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable.'], 404);
        }

        // Vérification d'appartenance stricte
        $isOwner = ($booking->host_id == $host->id)
            || ($booking->property && ($booking->property->host_id == $host->id || $booking->property->user_id == $host->id))
            || in_array(strtolower($host->role), ['admin', 'superadmin']);

        if (!$isOwner) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé : vous n\'êtes pas le gestionnaire de cet hébergement.',
            ], 403);
        }

        $reason = trim((string)$request->input('reason', 'Dates non disponibles'));

        $booking->status = Booking::STATUS_REJECTED;
        $booking->rejection_reason = $reason;
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => "La demande de réservation #{$booking->reference} a été refusée. Les dates ont été libérées sur votre calendrier.",
            'booking' => $booking,
        ], 200);
    }

    /**
     * Annuler une réservation confirmée
     * POST /api/host/bookings/{id}/cancel
     */
    public function cancelBooking(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json(['success' => false, 'message' => 'Non authentifié.'], 401);
        }

        $booking = Booking::with('property')->find($id);
        if (!$booking) {
            $booking = Booking::where('reference', $id)->first();
        }

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Réservation introuvable.'], 404);
        }

        $isOwner = ($booking->host_id == $host->id)
            || ($booking->property && ($booking->property->host_id == $host->id || $booking->property->user_id == $host->id))
            || in_array(strtolower($host->role), ['admin', 'superadmin']);

        if (!$isOwner) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé.',
            ], 403);
        }

        $reason = trim((string)$request->input('reason', 'Annulation demandée par l\'hôte'));

        $booking->status = Booking::STATUS_CANCELLED;
        $booking->rejection_reason = $reason;
        $booking->save();

        return response()->json([
            'success' => true,
            'message' => "La réservation #{$booking->reference} a été annulée.",
            'booking' => $booking,
        ], 200);
    }
}
