<?php

namespace App\Events;

use App\Models\Message;
use App\Models\Conversation;
use App\Models\User;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $message;
    public ?int $recipientId;
    public ?string $senderName;
    public ?string $senderAvatar;
    public ?int $threadId;

    /**
     * Create a new event instance.
     */
    public function __construct($message, ?int $recipientId = null, ?int $threadId = null)
    {
        $this->message = $message;

        $convoId = $threadId 
            ?: ($message->thread_id ?? ($message->conversation_id ?? null));
        $this->threadId = $convoId ? (int)$convoId : null;

        // Détermination du destinataire s'il n'est pas fourni explicitement
        if (!$recipientId) {
            if (!empty($message->receiver_id)) {
                $recipientId = (int) $message->receiver_id;
            } elseif ($this->threadId) {
                // Vérifier dans conversation_threads
                $thread = \Illuminate\Support\Facades\DB::table('conversation_threads')->where('id', $this->threadId)->first();
                if ($thread) {
                    $recipientId = ((int)$thread->user_id === (int)($message->sender_id ?? 0))
                        ? (int)$thread->participant_id
                        : (int)$thread->user_id;
                } else {
                    $conv = Conversation::find($this->threadId);
                    if ($conv) {
                        $recipientId = ((int) $conv->client_id === (int) ($message->sender_id ?? 0))
                            ? (int) $conv->host_id
                            : (int) $conv->client_id;
                    }
                }
            }
        }
        $this->recipientId = $recipientId ? (int) $recipientId : null;

        // Informations de l'expéditeur
        $senderId = $message->sender_id ?? null;
        $sender = $senderId ? User::find($senderId) : null;
        $this->senderName = $sender ? $sender->name : ($message->sender_name ?? 'Utilisateur Tiki');
        $this->senderAvatar = $sender ? ($sender->avatar ?: null) : null;
    }

    /**
     * Canaux privés de diffusion
     *
     * @return array<int, \Illuminate\Broadcasting\Channel>
     */
    public function broadcastOn(): array
    {
        $channels = [];
        $convoId = $this->threadId ?: ($this->message->thread_id ?? ($this->message->conversation_id ?? null));

        if ($convoId) {
            $channels[] = new PrivateChannel('conversation.' . $convoId);
            $channels[] = new PrivateChannel('chat.thread.' . $convoId);
        }

        if ($this->recipientId) {
            $channels[] = new PrivateChannel('user.' . $this->recipientId);
        }

        return $channels;
    }

    /**
     * Nom de l'événement côté client (écoute via .listen('MessageSent', ...))
     */
    public function broadcastAs(): string
    {
        return 'MessageSent';
    }

    /**
     * Charge utile (payload) diffusée aux abonnés WebSocket
     */
    public function broadcastWith(): array
    {
        $body = $this->message->content ?? ($this->message->body ?? ($this->message->message ?? ''));
        $createdAt = !empty($this->message->created_at)
            ? (is_string($this->message->created_at) ? $this->message->created_at : $this->message->created_at->toIso8601String())
            : now()->toIso8601String();

        $timeStr = !empty($this->message->created_at)
            ? (is_string($this->message->created_at) ? substr($this->message->created_at, 11, 5) : $this->message->created_at->format('H:i'))
            : now()->format('H:i');

        $convoId = $this->threadId ?: ($this->message->thread_id ?? ($this->message->conversation_id ?? null));

        return [
            'id' => $this->message->id ?? (int)(microtime(true) * 1000),
            'conversation_id' => (int) $convoId,
            'thread_id' => (int) $convoId,
            'sender_id' => (int) ($this->message->sender_id ?? 0),
            'sender_name' => $this->senderName,
            'sender_avatar' => $this->senderAvatar,
            'receiver_id' => $this->recipientId,
            'body' => $body,
            'content' => $body,
            'message' => $body,
            'text' => $body,
            'is_read' => (bool) ($this->message->is_read ?? false),
            'time' => $timeStr,
            'created_at' => $createdAt,
            'booking_id' => $this->message->booking_id ?? null,
            'property_id' => $this->message->property_id ?? null,
        ];
    }
}
