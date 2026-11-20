<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ContactController extends Controller
{
    /**
     * Traiter et enregistrer les demandes de contact
     * POST /api/contact
     */
    public function submit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:150',
            'subject' => 'nullable|string|max:200',
            'message' => 'required|string|max:5000',
        ]);

        $ip = $request->ip() ?: '196.200.180.12';
        $subject = $validated['subject'] ?? 'Demande d\'information générale';

        $id = DB::table('contact_messages')->insertGetId([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'subject' => $subject,
            'message' => $validated['message'],
            'status' => 'unread',
            'ip_address' => $ip,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Audit log
        if (Schema::hasTable('audit_logs')) {
            DB::table('audit_logs')->insert([
                'user_id' => auth('sanctum')->id() ?? null,
                'action' => 'NOUVEAU_MESSAGE_CONTACT',
                'entity_type' => 'ContactMessage',
                'entity_id' => (string)$id,
                'details' => "Demande de contact reçue de {$validated['name']} ({$validated['email']}). Sujet : {$subject}",
                'ip_address' => $ip,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return response()->json([
            'success' => true,
            'id' => $id,
            'message' => 'Votre message a bien été transmis à l\'équipe Tiki Maroc. Une réponse vous sera apportée sous 24h ouvrées.',
            'contact' => [
                'id' => $id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'subject' => $subject,
                'status' => 'unread',
                'created_at' => now()->toIso8601String(),
            ]
        ], 201);
    }
}
