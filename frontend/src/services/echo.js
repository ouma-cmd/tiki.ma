/**
 * Laravel Echo & Pusher-js Client for Laravel Reverb WebSockets
 * Tiki.ma Real-Time Instant Messaging Architecture
 */

import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { apiClient } from './api';

// Enregistrement global de Pusher requis par Laravel Echo
if (typeof window !== 'undefined') {
  window.Pusher = Pusher;
}

let echoInstance = null;

/**
 * Récupère ou initialise l'instance singleton Laravel Echo
 */
export const getEcho = () => {
  if (typeof window === 'undefined') return null;

  if (echoInstance) {
    return echoInstance;
  }

  const hostname = window.location?.hostname || 'localhost';
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
  const reverbFlag = String(import.meta.env.VITE_REVERB_ENABLED ?? '').toLowerCase().trim();

  // Désactiver Reverb si explicitement désactivé, ou en production sans serveur WebSocket dédié activé
  if (reverbFlag === 'false' || (!isLocalHost && reverbFlag !== 'true')) {
    return null;
  }

  const appKey = import.meta.env.VITE_REVERB_APP_KEY || 'tiki_reverb_key';
  const wsHost = import.meta.env.VITE_REVERB_HOST || hostname || 'localhost';
  const wsPort = import.meta.env.VITE_REVERB_PORT ? Number(import.meta.env.VITE_REVERB_PORT) : 8080;
  const isTls = (import.meta.env.VITE_REVERB_SCHEME || 'http') === 'https';

  const rawApiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
  const apiBase = rawApiUrl.replace(/\/+$/, '');
  const authEndpoint = import.meta.env.VITE_BROADCAST_AUTH_URL || `${apiBase}/broadcasting/auth`;
  const token = typeof localStorage !== 'undefined' ? (localStorage.getItem('token') || localStorage.getItem('auth_token') || '') : '';
  const cleanToken = token.replace(/^Bearer\s+/i, '').trim();

  try {
    echoInstance = new Echo({
      broadcaster: 'reverb',
      key: appKey,
      wsHost: wsHost,
      wsPort: wsPort,
      wssPort: wsPort,
      forceTLS: isTls,
      enabledTransports: ['ws', 'wss'],
      authEndpoint: authEndpoint,
      auth: {
        headers: {
          Authorization: cleanToken ? `Bearer ${cleanToken}` : '',
          Accept: 'application/json',
        },
      },
      authorizer: (channel) => {
        return {
          authorize: (socketId, callback) => {
            // Utilise l'instance apiClient déjà configurée avec Sanctum et en-têtes d'identité
            let currentUserId = null;
            try {
              const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('tiki_auth_user') : null;
              if (raw) {
                const parsed = JSON.parse(raw);
                currentUserId = parsed?.id || parsed?.user?.id;
              }
            } catch {}

            apiClient
              .post('/broadcasting/auth', {
                socket_id: socketId,
                channel_name: channel.name,
                user_id: currentUserId,
              })
              .then((response) => {
                // apiClient intercepteur déballe déjà response.data, donc response est directement { auth: "..." }
                const authData = (response && response.auth) ? response : (response?.data || response);
                callback(null, authData);
              })
              .catch((error) => {
                // Dégradation gracieuse en cas de non-joignabilité temporaire
                console.warn('[Echo] Échec autorisation WebSocket canal privé:', channel.name, error?.message);
                callback(error, null);
              });
          },
        };
      },
    });

    // Écouteur silencieux sur les erreurs de connexion Reverb
    if (echoInstance?.connector?.pusher?.connection) {
      echoInstance.connector.pusher.connection.bind('error', (err) => {
        // Log d'information sans casser le fil d'exécution React
        if (err?.error?.data?.code !== 4004) {
          console.debug('[Echo Reverb] En attente du serveur WebSocket (8080)...', err?.error?.data?.message || err);
        }
      });
    }

    return echoInstance;
  } catch (err) {
    console.warn('[Echo] Impossible d\'initialiser le client WebSocket:', err);
    return null;
  }
};

/**
 * S'abonner aux messages d'une conversation en direct
 * @param {number|string} conversationId
 * @param {function} onMessageReceived Callback exécuté à chaque message reçu
 * @returns {object|null} Canal Echo pour désabonnement
 */
export const subscribeToConversation = (conversationId, onMessageReceived) => {
  if (!conversationId) return null;
  const echo = getEcho();
  if (!echo) return null;

  try {
    const channelName = `conversation.${conversationId}`;
    const channel = echo.private(channelName);

    // Écoute sur les deux notations (avec ou sans point initial)
    channel.listen('MessageSent', (payload) => {
      if (onMessageReceived && typeof onMessageReceived === 'function') {
        onMessageReceived(payload);
      }
    });

    channel.listen('.MessageSent', (payload) => {
      if (onMessageReceived && typeof onMessageReceived === 'function') {
        onMessageReceived(payload);
      }
    });

    return channel;
  } catch (err) {
    console.warn(`[Echo] Erreur abonnement canal conversation.${conversationId}:`, err);
    return null;
  }
};

/**
 * Se désabonner d'une conversation
 * @param {number|string} conversationId
 */
export const leaveConversation = (conversationId) => {
  if (!conversationId) return;
  const echo = getEcho();
  if (!echo) return;

  try {
    echo.leave(`conversation.${conversationId}`);
    echo.leave(`private-conversation.${conversationId}`);
  } catch (err) {
    // Silencieux
  }
};

/**
 * S'abonner aux notifications globales utilisateur en temps réel
 * @param {number|string} userId
 * @param {function} onNotification Callback exécuté à chaque alerte
 */
export const subscribeToUserNotifications = (userId, onNotification) => {
  if (!userId) return null;
  const echo = getEcho();
  if (!echo) return null;

  try {
    const channelName = `user.${userId}`;
    const channel = echo.private(channelName);

    channel.listen('MessageSent', (payload) => {
      if (onNotification && typeof onNotification === 'function') {
        onNotification(payload);
      }
    });

    channel.listen('.MessageSent', (payload) => {
      if (onNotification && typeof onNotification === 'function') {
        onNotification(payload);
      }
    });

    return channel;
  } catch (err) {
    console.warn(`[Echo] Erreur abonnement canal user.${userId}:`, err);
    return null;
  }
};

/**
 * S'abonner aux messages d'un thread multi-flux en temps réel
 * @param {number|string} threadId
 * @param {function} onMessageReceived Callback exécuté à chaque message reçu
 */
export const subscribeToThread = (threadId, onMessageReceived) => {
  if (!threadId) return null;
  const echo = getEcho();
  if (!echo) return null;

  try {
    const channel = echo.private(`chat.thread.${threadId}`);

    channel.listen('MessageSent', (payload) => {
      if (onMessageReceived && typeof onMessageReceived === 'function') {
        onMessageReceived(payload);
      }
    });

    channel.listen('.MessageSent', (payload) => {
      if (onMessageReceived && typeof onMessageReceived === 'function') {
        onMessageReceived(payload);
      }
    });

    return channel;
  } catch (err) {
    console.warn(`[Echo] Erreur abonnement canal chat.thread.${threadId}:`, err);
    return null;
  }
};

/**
 * Se désabonner d'un thread multi-flux
 * @param {number|string} threadId
 */
export const leaveThread = (threadId) => {
  if (!threadId) return;
  const echo = getEcho();
  if (!echo) return;

  try {
    echo.leave(`chat.thread.${threadId}`);
    echo.leave(`private-chat.thread.${threadId}`);
  } catch (err) {
    // Silencieux
  }
};

/**
 * S'abonner au canal de présence en ligne
 * @param {object} callbacks { onHere, onJoining, onLeaving }
 */
export const subscribeToPresenceOnline = ({ onHere, onJoining, onLeaving } = {}) => {
  const echo = getEcho();
  if (!echo) return null;

  try {
    const channel = echo.join('presence-online');

    if (onHere && typeof onHere === 'function') channel.here(onHere);
    if (onJoining && typeof onJoining === 'function') channel.joining(onJoining);
    if (onLeaving && typeof onLeaving === 'function') channel.leaving(onLeaving);

    return channel;
  } catch (err) {
    console.warn('[Echo] Erreur abonnement presence-online:', err);
    return null;
  }
};

export default {
  getEcho,
  subscribeToConversation,
  leaveConversation,
  subscribeToThread,
  leaveThread,
  subscribeToPresenceOnline,
  subscribeToUserNotifications,
};
