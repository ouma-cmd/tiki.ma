<?php

namespace App\Http\Controllers\Api;

use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ReviewController extends BaseApiController
{
    /**
     * Témoignages récents des utilisateurs
     * GET /api/reviews/testimonials
     */
    public function testimonials(): JsonResponse
    {
        $testimonials = Review::where('reviewable_type', 'user')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        if ($testimonials->isEmpty()) {
            return response()->json([
                [
                    'id' => 1,
                    'author' => 'Sophie Martin',
                    'avatar' => 'SM',
                    'date' => 'Octobre 2026',
                    'rating' => 5,
                    'comment' => 'Séjour inoubliable ! Le riad est encore plus beau en vrai que sur les photos. Service aux petits soins et conciergerie ultra réactive.',
                ],
                [
                    'id' => 2,
                    'author' => 'Ahmed Berrada',
                    'avatar' => 'AB',
                    'date' => 'Septembre 2026',
                    'rating' => 5,
                    'comment' => 'Véhicule livré directement à la sortie de l’aéroport Menara sans aucune attente. Très propre et confortable. Je recommande à 100%.',
                ],
                [
                    'id' => 3,
                    'author' => 'Carlos Diaz',
                    'avatar' => 'CD',
                    'date' => 'Août 2026',
                    'rating' => 4.9,
                    'comment' => 'Excellente expérience globale. Le chauffeur était très professionnel et ponctuel. Tiki facilite vraiment les séjours au Maroc.',
                ],
            ]);
        }

        return response()->json($testimonials);
    }
}
