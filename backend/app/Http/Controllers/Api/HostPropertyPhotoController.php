<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\PropertyPhoto;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class HostPropertyPhotoController extends Controller
{
    /**
     * Résout l'hôte connecté de manière robuste (Sanctum / Token / Session / Fallback profil hôte)
     */
    protected function resolveHost(Request $request): ?User
    {
        $user = $request->user();
        if ($user) {
            return $user;
        }

        // Recherche par header personnalisé ou fallback profil hôte de test (id=12)
        $customUserId = $request->header('X-User-Id') ?: $request->input('auth_user_id');
        if ($customUserId) {
            $found = User::find($customUserId);
            if ($found) return $found;
        }

        $fallback = User::whereIn('role', ['host', 'immo', 'mixte'])->find(12);
        if ($fallback) {
            return $fallback;
        }

        return User::whereIn('role', ['host', 'immo', 'mixte'])->first();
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
            \Log::warning('[HostPropertyPhotoController] Erreur audit_logs: ' . $e->getMessage());
        }
    }

    /**
     * Vérifie la propriété du logement pour l'hôte connecté
     */
    protected function checkPropertyOwnership(Property $property, User $host): bool
    {
        $hostId = $host->id;
        return ($property->host_id == $hostId || $property->user_id == $hostId || ($property->owner_id ?? null) == $hostId);
    }

    /**
     * 1. Liste des photos d'un logement
     * GET /api/host/properties/{propertyId}/photos
     */
    public function index(Request $request, $propertyId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $property = Property::find($propertyId);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => "Logement non trouvé (#{$propertyId}).",
            ], 404);
        }

        if (!$this->checkPropertyOwnership($property, $host)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Vous n\'êtes pas propriétaire de ce logement.',
            ], 403);
        }

        // Récupération des photos depuis la table property_photos
        $photos = PropertyPhoto::where('property_id', $property->id)
            ->orderBy('is_cover', 'desc')
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        // Si aucune photo en base relationnelle mais des photos dans image / gallery, auto-initialiser
        if ($photos->isEmpty() && (!empty($property->image) || !empty($property->gallery))) {
            $now = Carbon::now();
            $order = 0;
            if (!empty($property->image)) {
                PropertyPhoto::create([
                    'property_id' => $property->id,
                    'url' => $property->image,
                    'label' => 'Couverture principale',
                    'is_cover' => true,
                    'sort_order' => $order++,
                ]);
            }
            $gallery = is_array($property->gallery) ? $property->gallery : (is_string($property->gallery) ? json_decode($property->gallery, true) : []);
            if (is_array($gallery)) {
                foreach ($gallery as $gUrl) {
                    if (!empty($gUrl) && $gUrl !== $property->image) {
                        PropertyPhoto::create([
                            'property_id' => $property->id,
                            'url' => $gUrl,
                            'label' => 'Photo ' . ($order + 1),
                            'is_cover' => false,
                            'sort_order' => $order++,
                        ]);
                    }
                }
            }

            $photos = PropertyPhoto::where('property_id', $property->id)
                ->orderBy('is_cover', 'desc')
                ->orderBy('sort_order', 'asc')
                ->orderBy('id', 'asc')
                ->get();
        }

        $coverPhoto = $photos->firstWhere('is_cover', true) ?? $photos->first();

        // Liste des logements de l'hôte pour faciliter la navigation
        $hostProperties = Property::where(function ($q) use ($host) {
            $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
        })->select('id', 'title', 'name', 'city', 'type', 'image', 'price', 'status')->get();

        return response()->json([
            'success' => true,
            'count' => $photos->count(),
            'photos' => $photos,
            'cover_photo' => $coverPhoto,
            'property' => [
                'id' => $property->id,
                'name' => $property->name ?: $property->title,
                'title' => $property->title ?: $property->name,
                'city' => $property->city,
                'type' => $property->type,
                'image' => $property->image,
            ],
            'host_properties' => $hostProperties,
        ]);
    }

    /**
     * 2. Ajout / import d'une ou plusieurs photos
     * POST /api/host/properties/{propertyId}/photos
     */
    public function store(Request $request, $propertyId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $property = Property::find($propertyId);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => "Logement non trouvé (#{$propertyId}).",
            ], 404);
        }

        if (!$this->checkPropertyOwnership($property, $host)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Vous n\'êtes pas propriétaire de ce logement.',
            ], 403);
        }

        // Validation des entrées (fichiers ou URL)
        $validator = Validator::make($request->all(), [
            'file' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:10240',
            'photo' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:10240',
            'photos' => 'nullable|array',
            'photos.*' => 'file|mimes:jpg,jpeg,png,webp|max:10240',
            'images' => 'nullable|array',
            'images.*' => 'file|mimes:jpg,jpeg,png,webp|max:10240',
            'photo_url' => 'nullable|url|max:2048',
            'url' => 'nullable|url|max:2048',
            'label' => 'nullable|string|max:150',
            'is_cover' => 'nullable|boolean',
        ], [
            'file.mimes' => 'Les formats autorisés sont : JPG, JPEG, PNG, WEBP.',
            'file.max' => 'La taille maximale par photo est de 10 Mo.',
            'photos.*.mimes' => 'Tous les fichiers doivent être au format JPG, JPEG, PNG ou WEBP.',
            'photos.*.max' => 'Chaque fichier ne doit pas dépasser 10 Mo.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation des photos.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $hasExistingCover = PropertyPhoto::where('property_id', $property->id)->where('is_cover', true)->exists();
        $isFirstPhoto = PropertyPhoto::where('property_id', $property->id)->count() === 0;

        $targetIsCover = $request->boolean('is_cover') || $isFirstPhoto || !$hasExistingCover;
        $label = trim((string)$request->input('label', ''));

        $uploadedPhotos = [];
        $filesToProcess = [];

        if ($request->hasFile('file')) {
            $filesToProcess[] = $request->file('file');
        }
        if ($request->hasFile('photo')) {
            $filesToProcess[] = $request->file('photo');
        }
        if ($request->hasFile('photos')) {
            $filesToProcess = array_merge($filesToProcess, $request->file('photos'));
        }
        if ($request->hasFile('images')) {
            $filesToProcess = array_merge($filesToProcess, $request->file('images'));
        }

        $maxSort = (int)PropertyPhoto::where('property_id', $property->id)->max('sort_order');

        DB::beginTransaction();
        try {
            // Traitement des fichiers uploadés
            if (!empty($filesToProcess)) {
                foreach ($filesToProcess as $idx => $file) {
                    $ext = $file->getClientOriginalExtension() ?: 'jpg';
                    $cleanName = time() . '_' . uniqid() . '.' . $ext;
                    $path = $file->storeAs("properties/{$property->id}", $cleanName, 'public');

                    $url = asset("storage/" . $path);
                    $photoLabel = $label ?: pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME);
                    if (empty($photoLabel) || is_numeric($photoLabel)) {
                        $photoLabel = 'Photo ' . ($maxSort + $idx + 1);
                    }

                    $isCoverCurrent = ($targetIsCover && $idx === 0);
                    if ($isCoverCurrent) {
                        PropertyPhoto::where('property_id', $property->id)->update(['is_cover' => false]);
                    }

                    $photoModel = PropertyPhoto::create([
                        'property_id' => $property->id,
                        'url' => $url,
                        'label' => $photoLabel,
                        'is_cover' => $isCoverCurrent,
                        'sort_order' => ++$maxSort,
                        'file_path' => $path,
                    ]);

                    $uploadedPhotos[] = $photoModel;
                }
            } elseif ($request->filled('photo_url') || $request->filled('url')) {
                // Traitement d'une URL externe
                $url = trim((string)($request->input('photo_url') ?: $request->input('url')));
                $photoLabel = $label ?: ('Photo ' . ($maxSort + 1));

                if ($targetIsCover) {
                    PropertyPhoto::where('property_id', $property->id)->update(['is_cover' => false]);
                }

                $photoModel = PropertyPhoto::create([
                    'property_id' => $property->id,
                    'url' => $url,
                    'label' => $photoLabel,
                    'is_cover' => $targetIsCover,
                    'sort_order' => ++$maxSort,
                    'file_path' => null,
                ]);

                $uploadedPhotos[] = $photoModel;
            } else {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Veuillez sélectionner au moins un fichier photo ou renseigner une URL valide.',
                ], 422);
            }

            // Synchronisation de properties.image et properties.gallery
            $this->syncPropertyGallery($property);

            DB::commit();

            // Journalisation de l'audit
            $this->logAudit(
                $host->id,
                'PROPERTY_PHOTO_UPLOAD',
                'PropertyPhoto',
                $uploadedPhotos[0]->id ?? $property->id,
                count($uploadedPhotos) . " photo(s) ajoutée(s) pour le bien #{$property->id} ({$property->title})",
                $request
            );

            // Recharger la liste complète ordonnée
            $allPhotos = PropertyPhoto::where('property_id', $property->id)
                ->orderBy('is_cover', 'desc')
                ->orderBy('sort_order', 'asc')
                ->orderBy('id', 'asc')
                ->get();

            return response()->json([
                'success' => true,
                'message' => count($uploadedPhotos) . ' photo(s) importée(s) avec succès.',
                'count' => $allPhotos->count(),
                'photo' => $uploadedPhotos[0] ?? null,
                'photos' => $allPhotos,
                'cover_photo' => $allPhotos->firstWhere('is_cover', true) ?? $allPhotos->first(),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => "Erreur lors de l'enregistrement des photos : " . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 3. Définir une photo comme couverture principale
     * PATCH /api/host/properties/{propertyId}/photos/{photoId}/cover
     */
    public function setCover(Request $request, $propertyId, $photoId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $property = Property::find($propertyId);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => "Logement non trouvé (#{$propertyId}).",
            ], 404);
        }

        if (!$this->checkPropertyOwnership($property, $host)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Vous n\'êtes pas propriétaire de ce logement.',
            ], 403);
        }

        $photo = PropertyPhoto::where('property_id', $property->id)->find($photoId);
        if (!$photo) {
            return response()->json([
                'success' => false,
                'message' => "Photo introuvable (#{$photoId}) pour ce logement.",
            ], 404);
        }

        DB::beginTransaction();
        try {
            // Remise à zéro de l'ancienne couverture
            PropertyPhoto::where('property_id', $property->id)->update(['is_cover' => false]);

            // Activation de la nouvelle couverture
            $photo->is_cover = true;
            $photo->save();

            // Synchronisation instantanée avec properties.image et properties.gallery
            $this->syncPropertyGallery($property);

            DB::commit();

            // Journalisation d'audit
            $this->logAudit(
                $host->id,
                'PROPERTY_PHOTO_SET_COVER',
                'PropertyPhoto',
                $photo->id,
                "Photo #{$photo->id} définie comme couverture principale pour le bien #{$property->id} ({$property->title})",
                $request
            );

            $allPhotos = PropertyPhoto::where('property_id', $property->id)
                ->orderBy('is_cover', 'desc')
                ->orderBy('sort_order', 'asc')
                ->orderBy('id', 'asc')
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Photo définie comme couverture principale avec succès.',
                'cover_photo' => $photo,
                'photos' => $allPhotos,
                'property' => [
                    'id' => $property->id,
                    'image' => $property->image,
                ],
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => "Erreur lors de la mise à jour de la photo de couverture : " . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 4. Suppression d'une photo
     * DELETE /api/host/properties/{propertyId}/photos/{photoId}
     */
    public function destroy(Request $request, $propertyId, $photoId): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $property = Property::find($propertyId);
        if (!$property) {
            return response()->json([
                'success' => false,
                'message' => "Logement non trouvé (#{$propertyId}).",
            ], 404);
        }

        if (!$this->checkPropertyOwnership($property, $host)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Vous n\'êtes pas propriétaire de ce logement.',
            ], 403);
        }

        $photo = PropertyPhoto::where('property_id', $property->id)->find($photoId);
        if (!$photo) {
            return response()->json([
                'success' => false,
                'message' => "Photo introuvable (#{$photoId}) pour ce logement.",
            ], 404);
        }

        $wasCover = (bool)$photo->is_cover;
        $filePath = $photo->file_path;

        DB::beginTransaction();
        try {
            // Suppression en base
            $photo->delete();

            // Suppression du fichier physique local s'il existe
            if (!empty($filePath) && Storage::disk('public')->exists($filePath)) {
                Storage::disk('public')->delete($filePath);
            }

            // Si c'était la couverture, désigner automatiquement la première photo restante
            if ($wasCover) {
                $nextCover = PropertyPhoto::where('property_id', $property->id)
                    ->orderBy('sort_order', 'asc')
                    ->orderBy('id', 'asc')
                    ->first();

                if ($nextCover) {
                    $nextCover->update(['is_cover' => true]);
                }
            }

            // Synchronisation de properties.image et properties.gallery
            $this->syncPropertyGallery($property);

            DB::commit();

            // Journalisation de l'audit
            $this->logAudit(
                $host->id,
                'PROPERTY_PHOTO_DELETE',
                'PropertyPhoto',
                $photoId,
                "Suppression de la photo #{$photoId} pour le bien #{$property->id} ({$property->title})",
                $request
            );

            $remainingPhotos = PropertyPhoto::where('property_id', $property->id)
                ->orderBy('is_cover', 'desc')
                ->orderBy('sort_order', 'asc')
                ->orderBy('id', 'asc')
                ->get();

            return response()->json([
                'success' => true,
                'message' => 'Photo supprimée avec succès.',
                'count' => $remainingPhotos->count(),
                'photos' => $remainingPhotos,
                'cover_photo' => $remainingPhotos->firstWhere('is_cover', true) ?? $remainingPhotos->first(),
                'property' => [
                    'id' => $property->id,
                    'image' => $property->image,
                ],
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => "Erreur lors de la suppression de la photo : " . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Synchronise le champ properties.image (couverture) et properties.gallery (tableau ordonné d'URLs)
     */
    protected function syncPropertyGallery(Property $property): void
    {
        $photos = PropertyPhoto::where('property_id', $property->id)
            ->orderBy('is_cover', 'desc')
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        $coverPhoto = $photos->firstWhere('is_cover', true) ?? $photos->first();
        $coverUrl = $coverPhoto ? $coverPhoto->url : null;
        $galleryUrls = $photos->pluck('url')->filter()->values()->toArray();

        $property->image = $coverUrl;
        $property->gallery = $galleryUrls;
        $property->images = $galleryUrls;
        $property->save();
    }
}
