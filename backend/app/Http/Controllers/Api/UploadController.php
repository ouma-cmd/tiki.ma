<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UploadController extends BaseApiController
{
    /**
     * Upload d'une image réelle (Logement, Véhicule, Avatar)
     * POST /api/upload
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,webp,svg,gif|max:8192',
            'folder' => 'nullable|string|in:properties,cars,avatars,uploads',
        ]);

        if (!$request->hasFile('image') || !$request->file('image')->isValid()) {
            return response()->json([
                'success' => false,
                'message' => 'Aucun fichier valide reçu.',
            ], 422);
        }

        $file = $request->file('image');
        $folder = $request->input('folder', 'uploads');
        $filename = Str::random(20) . '.' . $file->getClientOriginalExtension();

        $path = $file->storeAs($folder, $filename, 'public');

        $url = asset('storage/' . $path);

        return response()->json([
            'success' => true,
            'message' => 'Image téléchargée avec succès.',
            'url' => $url,
            'path' => $path,
            'filename' => $filename,
        ], 201);
    }
}
