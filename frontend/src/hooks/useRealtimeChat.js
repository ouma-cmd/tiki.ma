/**
 * useRealtimeChat Hook — Tiki.ma
 * Encapsulates real-time WebSocket listening via Laravel Echo & Reverb
 */

import { useEffect, useRef } from 'react';
import {
  subscribeToConversation,
  leaveConversation,
  subscribeToThread,
  leaveThread,
  subscribeToUserNotifications,
} from '../services/echo';

export const useRealtimeChat = ({
  activeConversationId = null,
  onMessageReceived = null,
  userId = null,
  onNotification = null,
}) => {
  const onMessageRef = useRef(onMessageReceived);
  const onNotificationRef = useRef(onNotification);

  useEffect(() => {
    onMessageRef.current = onMessageReceived;
  }, [onMessageReceived]);

  useEffect(() => {
    onNotificationRef.current = onNotification;
  }, [onNotification]);

  // Abonnement aux messages de la conversation / thread actif
  useEffect(() => {
    if (!activeConversationId) return;

    const handler = (payload) => {
      if (onMessageRef.current && typeof onMessageRef.current === 'function') {
        onMessageRef.current(payload);
      }
    };

    const convChannel = subscribeToConversation(activeConversationId, handler);
    const threadChannel = subscribeToThread(activeConversationId, handler);

    return () => {
      leaveConversation(activeConversationId);
      leaveThread(activeConversationId);
    };
  }, [activeConversationId]);

  // Abonnement au canal privé de l'utilisateur pour les alertes globales
  useEffect(() => {
    if (!userId) return;

    const channel = subscribeToUserNotifications(userId, (payload) => {
      if (onNotificationRef.current && typeof onNotificationRef.current === 'function') {
        onNotificationRef.current(payload);
      }
    });

    return () => {
      // Nettoyage au démontage
    };
  }, [userId]);
};

export default useRealtimeChat;
