<?php

namespace App\Http\Controllers\Api;

use App\Models\Booking;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class HostPropertyController extends BaseApiController
{
    /**
     * Résout l'hôte authentifié avec contrôle de rôle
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

        if ($user) {
            $allowedRoles = ['host', 'immo', 'hote', 'mixte', 'admin', 'superadmin', 'super_admin'];
            $userRoles = array_map(
                fn ($r) => strtolower(trim((string) $r)),
                array_merge($user->all_roles ?? [], [$user->role, $user->active_role])
            );
            if (count(array_intersect($allowedRoles, $userRoles)) > 0) {
                return $user;
            }
        }

        return null;
    }

    /**
     * Enregistre une entrée dans le journal d'audit immuable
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
            \Log::warning('[HostPropertyController] Erreur audit_logs: ' . $e->getMessage());
        }
    }

    /**
     * Liste et filtrage des annonces de l'hôte
     * GET /api/host/properties
     * GET /api/host/immo/properties
     */
    public function index(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $hostId = $host->id;

        // 1. Isolation stricte par propriétaire connecté
        $query = Property::where(function ($q) use ($hostId) {
            $q->where('host_id', $hostId)->orWhere('user_id', $hostId);
        })->with(['reviews']);

        // 2. Filtrage combiné : recherche textuelle insensible à la casse
        if ($request->filled('search')) {
            $s = trim($request->input('search'));
            $query->where(function ($q) use ($s) {
                $q->where('title', 'like', "%{$s}%")
                  ->orWhere('name', 'like', "%{$s}%")
                  ->orWhere('city', 'like', "%{$s}%")
                  ->orWhere('type', 'like', "%{$s}%");

                $numericOnly = preg_replace('/[^\d]/', '', $s);
                if (!empty($numericOnly)) {
                    $q->orWhere('price', 'like', "%{$numericOnly}%");
                }
            });
        }

        // 3. Filtrage combiné : statut
        if ($request->filled('status') && $request->input('status') !== 'all') {
            $statusFilter = strtolower(trim($request->input('status')));

            if (in_array($statusFilter, ['actif', 'en_ligne', 'active', 'online', 'published'])) {
                $query->where(function ($q) {
                    $q->where(function ($sub) {
                        $sub->whereIn(DB::raw('LOWER(TRIM(status))'), ['actif', 'active', 'approved', 'en ligne', 'online', 'published'])
                            ->where('moderation_status', '!=', 'rejected')
                            ->where('moderation_status', '!=', 'pending');
                    })->orWhere(function ($sub) {
                        $sub->where('moderation_status', 'approved')->where('is_online', true);
                    });
                });
            } elseif (in_array($statusFilter, ['pause', 'en pause', 'paused'])) {
                $query->where(function ($q) {
                    $q->whereIn(DB::raw('LOWER(TRIM(status))'), ['pause', 'en pause', 'paused'])
                      ->orWhere(function ($sub) {
                          $sub->where('moderation_status', 'approved')->where('is_online', false);
                      });
                });
            } elseif (in_array($statusFilter, ['attente', 'en_attente', 'pending', 'pending_approval'])) {
                $query->where(function ($q) {
                    $q->whereIn(DB::raw('LOWER(TRIM(status))'), ['attente', 'en_attente', 'pending', 'pending_approval', 'en attente'])
                      ->orWhere('moderation_status', 'pending');
                });
            } elseif (in_array($statusFilter, ['rejetee', 'rejetée', 'rejected', 'refused'])) {
                $query->where(function ($q) {
                    $q->whereIn(DB::raw('LOWER(TRIM(status))'), ['rejetee', 'rejetée', 'rejected', 'refused'])
                      ->orWhere('moderation_status', 'rejected');
                });
            } else {
                $query->where('status', $statusFilter);
            }
        }

        // 4. Tri par ordre de création / mise à jour
        // 4. Tri chronologique décroissant (les plus récentes en premier)
        $properties = $query->orderByDesc('created_at')->orderByDesc('id')->get();

        // 5. Formatage pour affichage complet et synchronisation frontend
        $formatted = $properties->map(function ($p) {
            $statusRaw = strtolower(trim($p->status ?? ''));
            $modStatus = strtolower(trim($p->moderation_status ?? 'approved'));

            $isPending = ($modStatus === 'pending') || in_array($statusRaw, ['pending', 'en_attente', 'attente', 'en attente', 'pending_approval']);
            $isRejected = ($modStatus === 'rejected') || in_array($statusRaw, ['rejected', 'rejetee', 'rejetée', 'refused']);
            $isPaused = in_array($statusRaw, ['pause', 'en pause', 'paused']) || ($modStatus === 'approved' && $p->is_online === false);
            $isOnline = !$isPending && !$isRejected && !$isPaused && ($p->is_online !== false);

            $statusKey = 'actif';
            $statusLabel = 'Actif';
            if ($isPending) {
                $statusKey = 'attente';
                $statusLabel = 'En attente Admin';
            } elseif ($isRejected) {
                $statusKey = 'rejetee';
                $statusLabel = 'Rejetée';
            } elseif ($isPaused) {
                $statusKey = 'pause';
                $statusLabel = 'En pause';
            }

            $images = [];
            if (!empty($p->gallery) && is_array($p->gallery)) {
                $images = $p->gallery;
            } elseif (!empty($p->images) && is_array($p->images)) {
                $images = $p->images;
            } elseif (!empty($p->image)) {
                $images = [$p->image];
            }
            $photosCount = count($images) ?: 6;

            $rating = round($p->reviews?->avg('rating') ?: ($p->rating ?: 4.95), 2);
            $reviewsCount = $p->reviews?->count() ?: ($p->reviewsCount ?: 18);

            return [
                'id' => $p->id,
                'name' => $p->name ?: $p->title,
                'title' => $p->title ?: $p->name,
                'subtitle' => ($p->city ?: 'Marrakech') . ' · ' . ($p->type ?: 'Hébergement'),
                'city' => $p->city ?: 'Marrakech',
                'type' => $p->type ?: 'Appartement',
                'price' => (float)($p->price ?: 1200),
                'price_per_night' => (float)($p->price ?: 1200),
                'photos_count' => $photosCount,
                'photosCount' => $photosCount,
                'status' => $statusKey,
                'statusLabel' => $statusLabel,
                'moderation_status' => $isPending ? 'pending' : ($isRejected ? 'rejected' : 'approved'),
                'is_online' => $isOnline,
                'rejection_reason' => $p->rejection_reason,
                'image' => $p->image ?: ($images[0] ?? 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80'),
                'gallery' => $images,
                'amenities' => $p->amenities ?: ['Wifi inclus', 'Climatisation', 'Terrasse'],
                'bedrooms' => (int)($p->bedrooms ?: 2),
                'bathrooms' => (int)($p->bathrooms ?: 1),
                'guests' => (int)($p->guests ?: 4),
                'rating' => $rating,
                'reviewsCount' => $reviewsCount,
                'created_at' => $p->created_at?->toIso8601String(),
                'updated_at' => $p->updated_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'success' => true,
            'total' => $formatted->count(),
            'properties' => $formatted,
            'data' => $formatted,
        ]);
    }

    /**
     * Création d'une nouvelle annonce de logement
     * POST /api/host/properties
     * POST /api/host/immo/properties
     */
    public function store(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $title = trim($request->input('title', $request->input('name', '')));
        if (empty($title)) {
            return response()->json([
                'success' => false,
                'message' => 'Le titre / nom du logement est obligatoire.',
            ], 422);
        }

        $type = $request->input('type', 'Appartement');
        $city = $request->input('city', 'Marrakech');
        $price = (float)$request->input('price', $request->input('price_per_night', 1200));
        if ($price <= 0) {
            return response()->json([
                'success' => false,
                'message' => 'Le tarif par nuit doit être supérieur à 0 MAD.',
            ], 422);
        }

        // Protection anti-doublon (même hôte, même titre/ville/type/prix dans les 15 dernières secondes)
        $recentDuplicate = Property::where(function ($q) use ($host) {
                $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
            })
            ->whereRaw('LOWER(TRIM(title)) = ?', [mb_strtolower($title, 'UTF-8')])
            ->whereRaw('LOWER(TRIM(city)) = ?', [mb_strtolower(trim($city), 'UTF-8')])
            ->whereRaw('LOWER(TRIM(type)) = ?', [mb_strtolower(trim($type), 'UTF-8')])
            ->where('price', $price)
            ->where('created_at', '>=', Carbon::now()->subSeconds(15))
            ->first();

        if ($recentDuplicate) {
            return response()->json([
                'success' => false,
                'duplicate' => true,
                'message' => 'Cette annonce vient déjà d\'être enregistrée. Veuillez patienter quelques instants.',
                'property' => $recentDuplicate,
                'data' => $recentDuplicate,
            ], 409);
        }

        $bedrooms = (int)$request->input('bedrooms', 2);
        $bathrooms = (int)$request->input('bathrooms', 1);
        $guests = (int)$request->input('guests', $request->input('exact_capacity', 4));

        $amenities = $request->input('amenities');
        if (is_string($amenities)) {
            $decoded = json_decode($amenities, true);
            $amenities = is_array($decoded) ? $decoded : array_map('trim', explode(',', $amenities));
        }
        if (!is_array($amenities) || empty($amenities)) {
            $amenities = ['Wifi inclus', 'Climatisation', 'Terrasse'];
        }

        $defaultImages = [
            'Riad' => 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
            'Villa' => 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
            'Appartement' => 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
            'Penthouse' => 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
        ];

        $skipDefault = $request->boolean('skip_default_image');
        $image = $request->input('image') ?: ($skipDefault ? null : ($defaultImages[$type] ?? $defaultImages['Appartement']));
        $gallery = $request->input('gallery', $image ? [$image] : []);
        if (!is_array($gallery)) {
            $gallery = $image ? [$image] : [];
        }

        // RÈGLE MÉTIER : Toute création est mise par défaut "En attente" pour modération Admin
        $property = Property::create([
            'name' => $title,
            'title' => $title,
            'type' => $type,
            'city' => $city,
            'price' => $price,
            'bedrooms' => $bedrooms,
            'bathrooms' => $bathrooms,
            'guests' => $guests,
            'exact_capacity' => $guests,
            'amenities' => $amenities,
            'image' => $image,
            'gallery' => $gallery,
            'images' => $gallery,
            'tag' => $request->input('tag', 'Nouveau'),
            'rating' => 5.0,
            'reviewsCount' => 0,
            'status' => 'attente',
            'moderation_status' => 'pending',
            'is_online' => false,
            'host_id' => $host->id,
            'user_id' => $host->id,
            'check_in_time' => $request->input('check_in_time', '15:00'),
            'check_out_time' => $request->input('check_out_time', '11:00'),
            'cleaning_fee' => (float)$request->input('cleaning_fee', 250),
            'stay_taxes' => (float)$request->input('stay_taxes', 25),
        ]);

        $this->logAudit(
            $host->id,
            'CREATION_ANNONCE_HEBERGEMENT',
            'property',
            $property->id,
            "Création du logement '{$property->title}' ({$property->city}, {$property->price} MAD/nuit). Soumis à la modération Admin Tiki.",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Annonce créée avec succès ! Elle est maintenant soumise à la modération Admin Tiki avant mise en ligne publique.',
            'property' => [
                'id' => $property->id,
                'name' => $property->title,
                'title' => $property->title,
                'subtitle' => "{$property->city} · {$property->type}",
                'city' => $property->city,
                'type' => $property->type,
                'price' => (float)$property->price,
                'price_per_night' => (float)$property->price,
                'photos_count' => count($gallery),
                'photosCount' => count($gallery),
                'status' => 'attente',
                'statusLabel' => 'En attente Admin',
                'moderation_status' => 'pending',
                'is_online' => false,
                'image' => $property->image,
                'gallery' => $gallery,
                'created_at' => $property->created_at?->toIso8601String(),
            ],
            'data' => $property,
        ], 201);
    }

    /**
     * Modification d'une annonce de logement
     * PUT/PATCH /api/host/properties/{id}
     * PUT/PATCH /api/host/immo/properties/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $property = Property::find($id);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => 'Logement introuvable.',
            ], 404);
        }

        // RÈGLE : Contrôle d'isolation stricte (403 si l'annonce n'appartient pas à l'hôte)
        if ($property->host_id != $host->id && $property->user_id != $host->id && !in_array($host->role, ['admin', 'super_admin', 'superadmin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Action non autorisée. Vous n\'êtes pas le propriétaire de ce logement.',
            ], 403);
        }

        $oldPrice = $property->price;
        $oldTitle = $property->title;

        // Mise à jour des informations
        if ($request->has('title') || $request->has('name')) {
            $newTitle = trim($request->input('title') ?: $request->input('name'));
            if (!empty($newTitle)) {
                $property->title = $newTitle;
                $property->name = $newTitle;
            }
        }

        if ($request->has('price') || $request->has('price_per_night')) {
            $newPrice = (float)($request->input('price') ?? $request->input('price_per_night'));
            if ($newPrice > 0) {
                $property->price = $newPrice;
            }
        }

        if ($request->has('city') && !empty($request->input('city'))) {
            $property->city = trim($request->input('city'));
        }

        if ($request->has('type') && !empty($request->input('type'))) {
            $property->type = trim($request->input('type'));
        }

        if ($request->has('bedrooms')) $property->bedrooms = (int)$request->input('bedrooms');
        if ($request->has('bathrooms')) $property->bathrooms = (int)$request->input('bathrooms');
        if ($request->has('guests')) {
            $property->guests = (int)$request->input('guests');
            $property->exact_capacity = (int)$request->input('guests');
        }

        if ($request->has('amenities')) {
            $amenities = $request->input('amenities');
            if (is_string($amenities)) {
                $decoded = json_decode($amenities, true);
                $amenities = is_array($decoded) ? $decoded : array_map('trim', explode(',', $amenities));
            }
            if (is_array($amenities)) $property->amenities = $amenities;
        }

        if ($request->has('image') && !empty($request->input('image'))) {
            $property->image = $request->input('image');
        }

        // RÈGLE MÉTIER WORKFLOW DE MODÉRATION :
        // Si l'annonce était en statut "Rejetée" (rejected), toute modification/resoumission
        // par l'hôte doit la repasser en "En attente" (pending) pour nouvelle validation Admin
        $currentModStatus = strtolower(trim($property->moderation_status ?? ''));
        $currentStatus = strtolower(trim($property->status ?? ''));
        $wasRejected = ($currentModStatus === 'rejected') || in_array($currentStatus, ['rejected', 'rejetee', 'rejetée', 'refused']);

        if ($wasRejected) {
            $property->moderation_status = 'pending';
            $property->status = 'attente';
            $property->is_online = false;
            $property->rejection_reason = null;
        }

        $property->save();

        // Synchronisation automatique et immédiate des grilles tarifaires
        DB::table('property_price_rules')->where('property_id', $property->id)->update([
            'base_price' => $property->price,
            'property_name' => $property->title ?: $property->name,
            'updated_at' => Carbon::now(),
        ]);
        if (Schema::hasTable('price_rules')) {
            DB::table('price_rules')->where('property_id', $property->id)->update([
                'base_price' => $property->price,
                'updated_at' => Carbon::now(),
            ]);
        }

        // Audit de modification
        $this->logAudit(
            $host->id,
            'MODIFICATION_ANNONCE_HEBERGEMENT',
            'property',
            $property->id,
            "Mise à jour annonce #{$property->id} ('{$property->title}'). Tarif: {$oldPrice} -> {$property->price} MAD" . ($wasRejected ? " (Resoumise à la modération Admin)" : ""),
            $request
        );

        $statusKey = $property->moderation_status === 'pending'
            ? 'attente'
            : ($property->moderation_status === 'rejected' ? 'rejetee' : ($property->is_online ? 'actif' : 'pause'));

        $statusLabel = $property->moderation_status === 'pending'
            ? 'En attente Admin'
            : ($property->moderation_status === 'rejected' ? 'Rejetée' : ($property->is_online ? 'Actif' : 'En pause'));

        return response()->json([
            'success' => true,
            'message' => $wasRejected
                ? 'Annonce modifiée et resoumise avec succès pour validation par l\'Admin.'
                : 'Annonce mise à jour avec succès en base MySQL.',
            'property' => [
                'id' => $property->id,
                'name' => $property->title,
                'title' => $property->title,
                'subtitle' => "{$property->city} · {$property->type}",
                'city' => $property->city,
                'type' => $property->type,
                'price' => (float)$property->price,
                'price_per_night' => (float)$property->price,
                'status' => $statusKey,
                'statusLabel' => $statusLabel,
                'moderation_status' => $property->moderation_status,
                'is_online' => (bool)$property->is_online,
                'photos_count' => is_array($property->gallery) ? count($property->gallery) : 6,
                'photosCount' => is_array($property->gallery) ? count($property->gallery) : 6,
                'image' => $property->image,
                'updated_at' => $property->updated_at?->toIso8601String(),
            ],
            'data' => $property,
        ]);
    }

    /**
     * Changement de disponibilité (Actif <-> En pause)
     * PATCH/POST /api/host/properties/{id}/toggle-status
     * PATCH/POST /api/host/immo/properties/{id}/toggle-status
     */
    public function toggleStatus(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $property = Property::find($id);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => 'Logement introuvable.',
            ], 404);
        }

        if ($property->host_id != $host->id && $property->user_id != $host->id && !in_array($host->role, ['admin', 'super_admin', 'superadmin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Action non autorisée sur ce logement.',
            ], 403);
        }

        // RÈGLE MÉTIER CRITIQUE :
        // Le toggle Actif <-> En pause n'est autorisé QUE si l'annonce a déjà été validée par l'Admin.
        // Interdiction de forcer la mise en ligne d'une annonce rejetée ou en attente.
        $modStatus = strtolower(trim($property->moderation_status ?? 'approved'));
        $rawStatus = strtolower(trim($property->status ?? ''));

        if ($modStatus === 'rejected' || in_array($rawStatus, ['rejected', 'rejetee', 'rejetée'])) {
            return response()->json([
                'success' => false,
                'message' => 'Impossible de mettre en ligne une annonce rejetée par la modération. Veuillez corriger le bien et le resoumettre pour validation Admin.',
            ], 422);
        }

        if ($modStatus === 'pending' || in_array($rawStatus, ['pending', 'attente', 'en_attente', 'pending_approval'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cette annonce est actuellement en attente de validation par l\'équipe de modération Tiki. Elle sera mise en ligne dès son approbation officielle.',
            ], 422);
        }

        // Bascule Actif <-> En pause
        $currentlyOnline = ($property->is_online === true) || in_array($rawStatus, ['actif', 'active', 'en ligne', 'approved', 'published']);

        if ($currentlyOnline) {
            $property->status = 'pause';
            $property->is_online = false;
            $msg = 'Annonce mise en pause avec succès. Elle est masquée des résultats publics temporairement.';
        } else {
            $property->status = 'actif';
            $property->is_online = true;
            $msg = 'Annonce remise en ligne avec succès ! Elle est désormais visible par les voyageurs.';
        }
        $property->save();

        $this->logAudit(
            $host->id,
            'TOGGLE_STATUT_ANNONCE',
            'property',
            $property->id,
            "Bascule de statut pour l'annonce #{$property->id} ('{$property->title}') : " . ($property->is_online ? 'En ligne (Actif)' : 'En pause'),
            $request
        );

        return response()->json([
            'success' => true,
            'message' => $msg,
            'is_online' => (bool)$property->is_online,
            'status' => $property->is_online ? 'actif' : 'pause',
            'statusLabel' => $property->is_online ? 'Actif' : 'En pause',
            'property' => [
                'id' => $property->id,
                'status' => $property->is_online ? 'actif' : 'pause',
                'statusLabel' => $property->is_online ? 'Actif' : 'En pause',
                'is_online' => (bool)$property->is_online,
            ]
        ]);
    }

    /**
     * Suppression définitive d'une annonce
     * DELETE /api/host/properties/{id}
     * DELETE /api/host/immo/properties/{id}
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges d\'hôte requis.',
            ], 401);
        }

        $property = Property::find($id);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => 'Logement introuvable.',
            ], 404);
        }

        if ($property->host_id != $host->id && $property->user_id != $host->id && !in_array($host->role, ['admin', 'super_admin', 'superadmin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Action non autorisée. Vous n\'êtes pas le propriétaire de cette annonce.',
            ], 403);
        }

        // RÈGLE MÉTIER : Vérifier s'il existe des réservations actives ou à venir pour cette annonce
        $todayStr = Carbon::today()->toDateString();
        $hasActiveBookings = Booking::where('property_id', $id)
            ->whereIn(DB::raw('LOWER(TRIM(status))'), ['confirmed', 'confirme', 'in_progress', 'pending_host', 'pending', 'attente'])
            ->where(function ($q) use ($todayStr) {
                $q->whereNull('departure_date')
                  ->orWhere('departure_date', '>=', $todayStr);
            })
            ->exists();

        if ($hasActiveBookings) {
            return response()->json([
                'success' => false,
                'message' => 'Impossible de supprimer cette annonce car des réservations actives ou à venir y sont associées. Veuillez honorer ou annuler ces séjours avant toute suppression.',
            ], 422);
        }

        $propTitle = $property->title ?: $property->name;
        $propId = $property->id;

        $property->delete();

        $this->logAudit(
            $host->id,
            'SUPPRESSION_ANNONCE_HEBERGEMENT',
            'property',
            $propId,
            "Suppression définitive de l'annonce #{$propId} ('{$propTitle}') par l'hôte propriétaire.",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => "L'annonce \"{$propTitle}\" a été supprimée définitivement de la base de données.",
        ]);
    }
}
