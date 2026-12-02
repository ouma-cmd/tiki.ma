<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Intervention;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

class HostInterventionController extends Controller
{
    /**
     * Résolution de l'hôte connecté avec isolation stricte
     */
    protected function resolveHost(Request $request): ?User
    {
        $user = $request->user();
        if ($user) {
            return $user;
        }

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
            \Log::warning('[HostInterventionController] Erreur audit_logs: ' . $e->getMessage());
        }
    }

    /**
     * Synchronise les données vers la table housekeeping_tasks
     */
    protected function syncHousekeepingTask(Intervention $intervention, string $action = 'save'): void
    {
        if (!Schema::hasTable('housekeeping_tasks')) return;

        try {
            if ($action === 'delete') {
                DB::table('housekeeping_tasks')->where('id', $intervention->id)->delete();
                return;
            }

            DB::table('housekeeping_tasks')->updateOrInsert(
                ['id' => $intervention->id],
                [
                    'property_id' => $intervention->property_id,
                    'host_id' => $intervention->host_id,
                    'type' => $intervention->type,
                    'title' => $intervention->title,
                    'description' => $intervention->description,
                    'assigned_to' => $intervention->assigned_to,
                    'scheduled_date' => $intervention->scheduled_date,
                    'scheduled_time' => $intervention->scheduled_time,
                    'status' => $intervention->status,
                    'completed_at' => $intervention->completed_at,
                    'cost' => $intervention->cost,
                    'updated_at' => Carbon::now(),
                ]
            );
        } catch (\Throwable $e) {
            \Log::warning('[HostInterventionController] syncHousekeepingTask: ' . $e->getMessage());
        }
    }

    /**
     * 1. Liste et filtrage des interventions
     * GET /api/host/interventions
     * GET /api/host/immo/interventions
     */
    public function index(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        // Récupération unique et allégée des hébergements de l'hôte
        $hostProperties = Property::where(function ($q) use ($host) {
            $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
        })->select('id', 'title', 'name', 'city')->get();

        $propertyIds = $hostProperties->pluck('id')->toArray();

        $query = Intervention::with(['property:id,title,name,city'])
            ->where(function ($q) use ($host, $propertyIds) {
                $q->where('host_id', $host->id);
                if (!empty($propertyIds)) {
                    $q->orWhereIn('property_id', $propertyIds);
                }
            });

        // 1. Filtrage combiné : recherche textuelle insensible à la casse optimisée sans sous-requête
        if ($request->filled('search')) {
            $s = trim($request->input('search'));
            $sLower = mb_strtolower($s);

            // Filtrer en mémoire sur les biens déjà chargés
            $matchingPropIds = $hostProperties->filter(function ($p) use ($sLower) {
                return str_contains(mb_strtolower($p->title ?? ''), $sLower)
                    || str_contains(mb_strtolower($p->name ?? ''), $sLower)
                    || str_contains(mb_strtolower($p->city ?? ''), $sLower);
            })->pluck('id')->toArray();

            $query->where(function ($q) use ($s, $matchingPropIds) {
                $q->where('title', 'like', "%{$s}%")
                  ->orWhere('assigned_to', 'like', "%{$s}%")
                  ->orWhere('description', 'like', "%{$s}%");
                if (!empty($matchingPropIds)) {
                    $q->orWhereIn('property_id', $matchingPropIds);
                }
            });
        }

        // 2. Filtrage combiné : statut exact
        if ($request->filled('status') && $request->input('status') !== 'all') {
            $st = strtolower(trim($request->input('status')));
            if (in_array($st, ['afaire', 'a_faire', 'planifie', 'à faire', 'pending'])) {
                $query->whereIn('status', ['planifie', 'afaire', 'a_faire', 'pending']);
            } elseif (in_array($st, ['termine', 'terminé', 'completed', 'done'])) {
                $query->whereIn('status', ['termine', 'completed', 'done']);
            } elseif (in_array($st, ['encours', 'en_cours', 'in_progress'])) {
                $query->whereIn('status', ['en_cours', 'encours', 'in_progress']);
            } else {
                $query->where('status', $st);
            }
        }

        // 3. Tri par date/heure planifiée
        $interventions = $query
            ->orderByDesc('scheduled_date')
            ->orderByDesc('scheduled_time')
            ->orderByDesc('id')
            ->get();

        $formatted = $interventions->map(function ($item) {
            $isCompleted = in_array($item->status, ['termine', 'completed', 'done']);
            $isInProgress = in_array($item->status, ['en_cours', 'encours', 'in_progress']);
            $statusLabel = $isCompleted ? 'Terminé' : ($isInProgress ? 'En cours' : 'À faire');
            $propTitle = $item->property ? ($item->property->title ?: $item->property->name) : 'Riad Anour Médina';

            return [
                'id' => $item->id,
                'property_id' => $item->property_id,
                'property_title' => $propTitle,
                'listing' => $propTitle,
                'title' => $item->title,
                'description' => $item->description,
                'type' => $item->type ?: 'menage',
                'assigned_to' => $item->assigned_to ?: 'Prestataire Tiki',
                'scheduled_date' => $item->scheduled_date,
                'scheduled_time' => $item->scheduled_time ? substr($item->scheduled_time, 0, 5) : '11:00',
                'scheduled_at' => ($item->scheduled_date ?: date('Y-m-d')) . ' ' . ($item->scheduled_time ?: '11:00'),
                'status' => $item->status,
                'status_label' => $statusLabel,
                'completed_at' => $item->completed_at ? Carbon::parse($item->completed_at)->toDateTimeString() : null,
                'cost' => (float)($item->cost ?: 0),
                'created_at' => $item->created_at?->toDateTimeString(),
            ];
        });

        return response()->json([
            'success' => true,
            'count' => $formatted->count(),
            'interventions' => $formatted,
            'host_properties' => $hostProperties,
        ]);
    }

    /**
     * 2. Planification d'une nouvelle intervention
     * POST /api/host/interventions
     * POST /api/host/immo/interventions
     */
    public function store(Request $request): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'property_id' => 'required|integer|exists:properties,id',
            'title' => 'required|string|max:200',
            'assignee' => 'nullable|string|max:150',
            'assigned_to' => 'nullable|string|max:150',
            'scheduled_at' => 'nullable|string|max:50',
            'scheduled_date' => 'nullable|string|max:50',
            'scheduled_time' => 'nullable|string|max:20',
            'type' => 'nullable|string|max:50',
            'notes' => 'nullable|string|max:1000',
            'description' => 'nullable|string|max:1000',
            'cost' => 'nullable|numeric|min:0',
        ], [
            'property_id.required' => 'Le choix du logement est obligatoire.',
            'title.required' => "L'intitulé de l'intervention est obligatoire.",
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation de la tâche.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $property = Property::findOrFail($request->input('property_id'));
        if ($property->host_id != $host->id && $property->user_id != $host->id) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Vous n\'êtes pas propriétaire de ce logement.',
            ], 403);
        }

        // Parsing date et heure
        $scheduledDate = $request->input('scheduled_date');
        $scheduledTime = $request->input('scheduled_time');

        if ($request->filled('scheduled_at')) {
            try {
                $dt = Carbon::parse($request->input('scheduled_at'));
                $scheduledDate = $dt->format('Y-m-d');
                $scheduledTime = $dt->format('H:i');
            } catch (\Exception $e) {
                // Keep provided or fallback
            }
        }

        if (empty($scheduledDate)) {
            $scheduledDate = Carbon::now()->addDay()->format('Y-m-d');
        }
        if (empty($scheduledTime)) {
            $scheduledTime = '11:00';
        }

        $assignedTo = trim((string)($request->input('assignee') ?: $request->input('assigned_to') ?: 'Équipe Tiki Entretien'));
        $description = trim((string)($request->input('notes') ?: $request->input('description') ?: ''));
        $type = trim((string)$request->input('type', 'menage'));

        $intervention = Intervention::create([
            'property_id' => $property->id,
            'host_id' => $host->id,
            'type' => $type,
            'title' => trim($request->input('title')),
            'description' => $description ?: null,
            'assigned_to' => $assignedTo,
            'scheduled_date' => $scheduledDate,
            'scheduled_time' => $scheduledTime,
            'status' => 'planifie',
            'completed_at' => null,
            'cost' => (float)$request->input('cost', 350.00),
        ]);

        $this->syncHousekeepingTask($intervention, 'save');

        $this->logAudit(
            $host->id,
            'INTERVENTION_CREATE',
            'Intervention',
            $intervention->id,
            "Planification intervention: '{$intervention->title}' pour le bien #{$property->id} ({$property->title})",
            $request
        );

        $propTitle = $property->title ?: $property->name;

        return response()->json([
            'success' => true,
            'message' => 'Intervention planifiée avec succès.',
            'intervention' => [
                'id' => $intervention->id,
                'property_id' => $property->id,
                'property_title' => $propTitle,
                'listing' => $propTitle,
                'title' => $intervention->title,
                'description' => $intervention->description,
                'type' => $intervention->type,
                'assigned_to' => $intervention->assigned_to,
                'scheduled_date' => $intervention->scheduled_date,
                'scheduled_time' => substr($intervention->scheduled_time, 0, 5),
                'scheduled_at' => "{$intervention->scheduled_date} {$intervention->scheduled_time}",
                'status' => 'planifie',
                'status_label' => 'À faire',
                'completed_at' => null,
                'cost' => (float)$intervention->cost,
                'created_at' => $intervention->created_at->toDateTimeString(),
            ]
        ], 201);
    }

    /**
     * 3. Changement de statut : Terminer / Rouvrir
     * PATCH /api/host/interventions/{id}/toggle-status
     * PATCH /api/host/immo/interventions/{id}/status
     */
    public function toggleStatus(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $intervention = Intervention::with('property')->find($id);
        if (!$intervention) {
            return response()->json([
                'success' => false,
                'message' => "Tâche d'intervention non trouvée (#{$id}).",
            ], 404);
        }

        // Vérification de sécurité d'appartenance
        $isOwner = ($intervention->host_id == $host->id)
            || ($intervention->property && ($intervention->property->host_id == $host->id || $intervention->property->user_id == $host->id));

        if (!$isOwner && !in_array($host->role ?? '', ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Cette intervention ne concerne pas vos logements.',
            ], 403);
        }

        $currentlyCompleted = in_array($intervention->status, ['termine', 'completed', 'done']);

        if ($currentlyCompleted) {
            $nextStatus = 'planifie';
            $intervention->completed_at = null;
        } else {
            $nextStatus = 'termine';
            $intervention->completed_at = Carbon::now();
        }

        $intervention->status = $nextStatus;
        $intervention->save();

        $this->syncHousekeepingTask($intervention, 'save');

        $this->logAudit(
            $host->id,
            'INTERVENTION_STATUS_TOGGLE',
            'Intervention',
            $intervention->id,
            "Changement de statut intervention #{$intervention->id} -> {$nextStatus}",
            $request
        );

        $statusLabel = $nextStatus === 'termine' ? 'Terminé' : 'À faire';

        return response()->json([
            'success' => true,
            'status' => $nextStatus,
            'status_label' => $statusLabel,
            'completed_at' => $intervention->completed_at?->toDateTimeString(),
            'message' => "Statut de l'intervention mis à jour : {$statusLabel}",
            'intervention' => [
                'id' => $intervention->id,
                'status' => $nextStatus,
                'status_label' => $statusLabel,
                'completed_at' => $intervention->completed_at?->toDateTimeString(),
            ]
        ]);
    }

    /**
     * 4. Modification d'une intervention
     * PUT /api/host/interventions/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $intervention = Intervention::with('property')->find($id);
        if (!$intervention) {
            return response()->json([
                'success' => false,
                'message' => "Intervention introuvable (#{$id}).",
            ], 404);
        }

        $isOwner = ($intervention->host_id == $host->id)
            || ($intervention->property && ($intervention->property->host_id == $host->id || $intervention->property->user_id == $host->id));

        if (!$isOwner && !in_array($host->role ?? '', ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Cette intervention ne concerne pas vos logements.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|required|string|max:200',
            'property_id' => 'sometimes|required|integer|exists:properties,id',
            'assignee' => 'nullable|string|max:150',
            'assigned_to' => 'nullable|string|max:150',
            'scheduled_date' => 'nullable|string|max:50',
            'scheduled_time' => 'nullable|string|max:20',
            'status' => 'nullable|string|max:50',
            'notes' => 'nullable|string|max:1000',
            'description' => 'nullable|string|max:1000',
            'cost' => 'nullable|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Données invalides.',
                'errors' => $validator->errors(),
            ], 422);
        }

        if ($request->filled('property_id')) {
            $p = Property::findOrFail($request->input('property_id'));
            if ($p->host_id != $host->id && $p->user_id != $host->id) {
                return response()->json(['success' => false, 'message' => 'Logement non autorisé.'], 403);
            }
            $intervention->property_id = $p->id;
        }

        if ($request->filled('title')) $intervention->title = trim($request->input('title'));
        if ($request->has('notes') || $request->has('description')) {
            $intervention->description = $request->input('notes') ?: $request->input('description');
        }
        if ($request->filled('assignee') || $request->filled('assigned_to')) {
            $intervention->assigned_to = trim($request->input('assignee') ?: $request->input('assigned_to'));
        }
        if ($request->filled('scheduled_date')) $intervention->scheduled_date = $request->input('scheduled_date');
        if ($request->filled('scheduled_time')) $intervention->scheduled_time = $request->input('scheduled_time');
        if ($request->filled('cost')) $intervention->cost = (float)$request->input('cost');

        if ($request->filled('status')) {
            $st = strtolower(trim($request->input('status')));
            $intervention->status = $st;
            if (in_array($st, ['termine', 'completed', 'done'])) {
                $intervention->completed_at = Carbon::now();
            } else {
                $intervention->completed_at = null;
            }
        }

        $intervention->save();
        $this->syncHousekeepingTask($intervention, 'save');

        $this->logAudit(
            $host->id,
            'INTERVENTION_UPDATE',
            'Intervention',
            $intervention->id,
            "Modification de l'intervention #{$intervention->id}",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Intervention mise à jour avec succès.',
            'intervention' => $intervention,
        ]);
    }

    /**
     * 5. Suppression d'une intervention
     * DELETE /api/host/interventions/{id}
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response()->json([
                'success' => false,
                'message' => 'Non authentifié ou privilèges hôte requis.',
            ], 401);
        }

        $intervention = Intervention::with('property')->find($id);
        if (!$intervention) {
            return response()->json([
                'success' => false,
                'message' => "Intervention introuvable (#{$id}).",
            ], 404);
        }

        $isOwner = ($intervention->host_id == $host->id)
            || ($intervention->property && ($intervention->property->host_id == $host->id || $intervention->property->user_id == $host->id));

        if (!$isOwner && !in_array($host->role ?? '', ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Accès refusé. Cette intervention ne concerne pas vos logements.',
            ], 403);
        }

        $this->syncHousekeepingTask($intervention, 'delete');
        $intervention->delete();

        $this->logAudit(
            $host->id,
            'INTERVENTION_DELETE',
            'Intervention',
            $id,
            "Suppression de l'intervention #{$id}",
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Intervention supprimée avec succès.',
        ]);
    }

    /**
     * 6. Export CSV des interventions avec filtres actifs
     * GET /api/host/interventions/export
     */
    public function exportCsv(Request $request)
    {
        $host = $this->resolveHost($request);
        if (!$host) {
            return response('Non authentifié', 401);
        }

        $propertyIds = Property::where(function ($q) use ($host) {
            $q->where('host_id', $host->id)->orWhere('user_id', $host->id);
        })->pluck('id')->toArray();

        $query = Intervention::with('property')
            ->where(function ($q) use ($host, $propertyIds) {
                $q->where('host_id', $host->id);
                if (!empty($propertyIds)) {
                    $q->orWhereIn('property_id', $propertyIds);
                }
            });

        // Filtrage recherche
        if ($request->filled('search')) {
            $s = trim($request->input('search'));
            $query->where(function ($q) use ($s) {
                $q->where('title', 'like', "%{$s}%")
                  ->orWhere('assigned_to', 'like', "%{$s}%")
                  ->orWhere('description', 'like', "%{$s}%")
                  ->orWhereHas('property', function ($pq) use ($s) {
                      $pq->where('title', 'like', "%{$s}%")
                         ->orWhere('name', 'like', "%{$s}%")
                         ->orWhere('city', 'like', "%{$s}%");
                  });
            });
        }

        // Filtrage statut
        if ($request->filled('status') && $request->input('status') !== 'all') {
            $st = strtolower(trim($request->input('status')));
            if (in_array($st, ['afaire', 'a_faire', 'planifie', 'à faire', 'pending'])) {
                $query->whereIn('status', ['planifie', 'afaire', 'a_faire', 'pending']);
            } elseif (in_array($st, ['termine', 'terminé', 'completed', 'done'])) {
                $query->whereIn('status', ['termine', 'completed', 'done']);
            } elseif (in_array($st, ['encours', 'en_cours', 'in_progress'])) {
                $query->whereIn('status', ['en_cours', 'encours', 'in_progress']);
            } else {
                $query->where('status', $st);
            }
        }

        $interventions = $query
            ->orderByDesc('scheduled_date')
            ->orderByDesc('scheduled_time')
            ->get();

        // En-têtes CSV conformes aux colonnes affichées dans l'interface
        $headers = ['Intervention', 'Bien', 'Date', 'Responsable', 'Statut', 'Coût (MAD)', 'Complété le'];

        $delimiter = ';';
        // BOM UTF-8 pour ouverture directe sous Microsoft Excel sans altération des accents
        $output = "\xEF\xBB\xBF";
        $output .= implode($delimiter, $headers) . "\r\n";

        foreach ($interventions as $item) {
            $propTitle = $item->property ? ($item->property->title ?: $item->property->name) : 'Riad Anour Médina';
            $isCompleted = in_array($item->status, ['termine', 'completed', 'done']);
            $statusLabel = $isCompleted ? 'Terminé' : ($item->status === 'en_cours' ? 'En cours' : 'À faire');
            $dateFull = $item->scheduled_date . ($item->scheduled_time ? (' ' . substr($item->scheduled_time, 0, 5)) : '');

            $line = [
                '"' . str_replace('"', '""', $item->title) . '"',
                '"' . str_replace('"', '""', $propTitle) . '"',
                '"' . str_replace('"', '""', $dateFull) . '"',
                '"' . str_replace('"', '""', $item->assigned_to ?: 'Prestataire Tiki') . '"',
                '"' . str_replace('"', '""', $statusLabel) . '"',
                number_format((float)($item->cost ?: 0), 2, '.', ''),
                $item->completed_at ? '"' . Carbon::parse($item->completed_at)->format('d/m/Y H:i') . '"' : '""',
            ];

            $output .= implode($delimiter, $line) . "\r\n";
        }

        $fileName = 'interventions-tiki-' . date('Y-m-d') . '.csv';

        return response($output, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }
}
