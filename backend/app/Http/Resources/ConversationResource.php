<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $conv = $this->resource;
        $authId = auth('sanctum')->id() ?: $request->header('X-User-Id');

        $isHost = ($authId && $conv->host_id == $authId);
        $otherUser = $isHost ? $conv->client : $conv->host;
        $otherName = $otherUser ? ($otherUser->name ?: ($otherUser->company_name ?: 'Contact')) : 'Correspondant Tiki';

        return [
            'id' => $conv->id,
            'client_id' => $conv->client_id,
            'host_id' => $conv->host_id,
            'booking_id' => $conv->booking_id,
            'subject' => $conv->subject ?: 'Conversation Tiki',
            'contact_name' => $otherName,
            'contact_role' => $isHost ? 'Voyageur' : 'Hôte / Loueur',
            'last_message' => $conv->last_message ?: 'Aucun message récent',
            'last_message_at' => $conv->last_message_at ? $conv->last_message_at->toIso8601String() : null,
            'unread_count' => (int)($conv->unread_count ?: 0),
            'messages' => $conv->relationLoaded('messages') ? $conv->messages : [],
        ];
    }
}
