import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../store';
import { apiClient } from '../services/api';
import { useRealtimeChat } from '../hooks/useRealtimeChat';

const DEFAULT_SUPPORT_THREAD = {
  support: {
    id: 'support',
    conversation_id: null,
    avatar: 'TK',
    color: 'linear-gradient(135deg, #059669, #10b981)',
    name: 'Support Tiki Maroc 24/7',
    role: 'Conciergerie & Assistance 24/7',
    time: 'Aujourd’hui',
    unread: 0,
    online: true,
    autoReply: "Votre conseiller Tiki Guard a bien pris en charge votre requête. Réponse en direct garantie.",
    messages: [
      { text: "Bienvenue sur la messagerie instantanée Tiki.ma. Notre équipe d'assistance et de conciergerie est joignable 24/7.", sent: false, is_me: false, time: '10:00' },
    ],
  },
};

export const FloatingChatWidget = () => {
  const { user, isAuthenticated } = useAuth();
  const storageKey = user?.id ? `tiki_chat_threads_${user.id}` : 'tiki_chat_threads_guest';

  const [threads, setThreads] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : DEFAULT_SUPPORT_THREAD;
    } catch {
      return DEFAULT_SUPPORT_THREAD;
    }
  });

  const [isDockExpanded, setIsDockExpanded] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unread'
  const [searchQuery, setSearchQuery] = useState('');
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [isPopupMinimized, setIsPopupMinimized] = useState(false);
  const [isNewRecipientBarOpen, setIsNewRecipientBarOpen] = useState(false);
  const [inputText, setInputText] = useState('');

  const messagesEndRef = useRef(null);
  const moreMenuRef = useRef(null);
  const isFetchingConvsRef = useRef(false);

  // Synchronisation avec les vraies conversations isolées Laravel 11 / MySQL (GET /api/messages/conversations)
  // Optimisé : déduplication des appels, dépendance sur user?.id (primitif) et polling ciblé
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    let isMounted = true;
    const syncConversations = async () => {
      if (isFetchingConvsRef.current) return;
      isFetchingConvsRef.current = true;

      try {
        const res = await apiClient.get('/messages/conversations');
        const list = Array.isArray(res) ? res : (res?.conversations || res?.data || []);
        if (isMounted) {
          setThreads((prev) => {
            if (!list || list.length === 0) {
              return DEFAULT_SUPPORT_THREAD;
            }
            const updated = {};
            list.forEach((c) => {
              const tid = String(c.id);
              const existing = prev[tid] || {};
              const lastMsgText = c.last_message?.body || c.last_message?.content || c.last_message?.text || '';
              updated[tid] = {
                ...existing,
                id: tid,
                conversation_id: c.id,
                userId: c.interlocutor?.id || c.userId || c.id,
                name: c.name || 'Contact Tiki',
                role: c.role || (c.is_support ? 'Support 24/7' : 'Hôte vérifié'),
                property: c.property || 'Séjour Tiki',
                property_id: c.property_id,
                car_id: c.car_id,
                booking_id: c.booking_id,
                avatar: (c.avatar && c.avatar.length <= 3) ? c.avatar : (c.name ? c.name.slice(0, 2).toUpperCase() : 'TK'),
                color: c.is_support ? 'linear-gradient(135deg, #059669, #10b981)' : 'linear-gradient(135deg, #1451f1, #0284c7)',
                time: c.last_message?.time || existing.time || 'Aujourd’hui',
                unread: typeof c.unread_count === 'number' ? c.unread_count : 0,
                online: true,
                is_support: Boolean(c.is_support),
                messages: existing.messages && existing.messages.length > 0
                  ? existing.messages
                  : (lastMsgText ? [{ text: lastMsgText, body: lastMsgText, content: lastMsgText, sent: false, time: c.last_message?.time || '' }] : []),
              };
            });
            return updated;
          });
        }
      } catch (err) {
        if (err?.status === 401 || err?.response?.status === 401) {
          isMounted = false;
          if (intervalRef) clearInterval(intervalRef);
        }
      } finally {
        isFetchingConvsRef.current = false;
      }
    };

    let intervalRef = null;
    syncConversations();

    // Polling actif uniquement lorsque le panneau est déplié ou à intervalle espacé (25s) pour préserver les requêtes
    const pollInterval = isDockExpanded ? 8000 : 25000;
    intervalRef = setInterval(syncConversations, pollInterval);

    return () => {
      isMounted = false;
      if (intervalRef) clearInterval(intervalRef);
    };
  }, [isAuthenticated, user?.id, isDockExpanded]);

  // Polling temps réel des messages du fil actif (GET /api/messages/conversations/:id)
  useEffect(() => {
    if (!activeThreadId || isPopupMinimized) return;

    let isMounted = true;
    const curThread = threads[activeThreadId];
    const convId = curThread?.conversation_id || (!isNaN(activeThreadId) ? activeThreadId : null);

    const syncActiveMessages = async () => {
      try {
        let msgs = [];
        if (convId) {
          const res = await apiClient.get(`/messages/conversations/${convId}`);
          msgs = res?.messages || (Array.isArray(res) ? res : []);
        } else {
          const res = await apiClient.get(`/messages/${activeThreadId}`);
          msgs = Array.isArray(res) ? res : (res?.messages || res?.data || []);
        }

        if (msgs && isMounted && msgs.length > 0) {
          setThreads((prev) => {
            const cur = prev[activeThreadId];
            if (!cur) return prev;
            return {
              ...prev,
              [activeThreadId]: {
                ...cur,
                messages: msgs.map((m) => ({
                  id: m.id,
                  text: m.body || m.content || m.message || m.text || '',
                  body: m.body || m.content || m.message || m.text || '',
                  content: m.body || m.content || m.message || m.text || '',
                  sent: Boolean(m.is_me || m.sender === 'host' || m.sent),
                  is_me: Boolean(m.is_me || m.sender === 'host' || m.sent),
                  time: m.time || '',
                })),
              },
            };
          });
        }
      } catch (err) {}
    };

    syncActiveMessages();
    const threadInterval = setInterval(syncActiveMessages, 5000);
    return () => {
      isMounted = false;
      clearInterval(threadInterval);
    };
  }, [activeThreadId, isPopupMinimized, threads[activeThreadId]?.conversation_id]);

  // Sauvegarde persistante des discussions isolée par utilisateur
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(threads));
    } catch (e) {
      console.warn('Erreur localStorage', e);
    }
  }, [threads, storageKey]);

  // Scroll automatique au bas des messages
  useEffect(() => {
    if (activeThreadId && !isPopupMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [threads, activeThreadId, isPopupMinimized]);

  // Fermer le menu d'options lors d'un clic extérieur
  useEffect(() => {
    const handleOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Écouteur d'événement global pour ouvrir le chat depuis un dashboard ou un bouton "Contacter"
  useEffect(() => {
    const handleOpenChatEvent = (e) => {
      const detail = e.detail || {};
      const guestName = detail.guestName || detail.name || 'Voyageur';
      const threadKey = detail.threadId || detail.guestId || guestName.toLowerCase().replace(/[^a-z0-9]/gi, '_');

      setThreads((prev) => {
        const existingKey = Object.keys(prev).find(
          (k) => k === threadKey || prev[k]?.name?.toLowerCase().includes(guestName.toLowerCase())
        );
        const targetKey = existingKey || threadKey;

        if (!prev[targetKey]) {
          return {
            ...prev,
            [targetKey]: {
              id: targetKey,
              avatar: guestName.slice(0, 2).toUpperCase(),
              color: 'linear-gradient(135deg, #1451f1, #0284c7)',
              name: guestName,
              role: `Voyageur · ${detail.propertyTitle || 'Réservation Tiki'}`,
              time: 'À l’instant',
              unread: 0,
              online: true,
              autoReply: "Bonjour ! J'ai bien reçu votre message concernant la réservation. Je vous réponds au plus vite.",
              messages: [
                {
                  id: Date.now(),
                  text: `Bonjour ${guestName} ! Bienvenue sur Tiki.ma. Comment puis-je vous aider pour votre séjour ?`,
                  message: `Bonjour ${guestName} ! Bienvenue sur Tiki.ma. Comment puis-je vous aider pour votre séjour ?`,
                  sent: true,
                  is_me: true,
                  time: 'À l’instant',
                },
              ],
            },
          };
        }
        return prev;
      });

      setActiveThreadId((prevId) => {
        const existingKey = Object.keys(threads).find(
          (k) => k === threadKey || threads[k]?.name?.toLowerCase().includes(guestName.toLowerCase())
        );
        return existingKey || threadKey;
      });
      setIsDockExpanded(true);
      setIsPopupMinimized(false);
      setIsNewRecipientBarOpen(false);
    };

    window.addEventListener('tiki:open-chat', handleOpenChatEvent);
    return () => window.removeEventListener('tiki:open-chat', handleOpenChatEvent);
  }, [threads]);

  const totalUnread = Object.values(threads).reduce((acc, t) => acc + (t.unread || 0), 0);

  const filteredThreads = Object.values(threads).filter((t) => {
    if (activeTab === 'unread' && !t.unread) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.role.toLowerCase().includes(q) ||
      (t.messages && t.messages.some((m) => (m.text || m.content || m.message || '').toLowerCase().includes(q)))
    );
  });

  const activeThread = activeThreadId ? threads[activeThreadId] : null;
  const currentConversationId = activeThread?.conversation_id || (!isNaN(activeThreadId) ? Number(activeThreadId) : null);

  // Synchronisation temps réel WebSockets via Laravel Reverb
  useRealtimeChat({
    activeConversationId: currentConversationId,
    userId: user?.id,
    onMessageReceived: (incoming) => {
      if (user?.id && Number(incoming.sender_id) === Number(user.id)) return;

      const bodyText = incoming.body || incoming.content || incoming.message || '';
      const timeStr = incoming.time || 'À l’instant';
      const msgId = incoming.id || Date.now();

      setThreads((prev) => {
        const targetKey =
          Object.keys(prev).find(
            (k) =>
              Number(prev[k]?.conversation_id) === Number(incoming.conversation_id) ||
              Number(k) === Number(incoming.conversation_id)
          ) || activeThreadId || 'support';

        const current = prev[targetKey];
        if (!current) return prev;

        const alreadyExists = (current.messages || []).some((m) => m.id === msgId);
        if (alreadyExists) return prev;

        const newIncoming = {
          id: msgId,
          text: bodyText,
          message: bodyText,
          content: bodyText,
          sent: false,
          is_me: false,
          time: timeStr,
        };

        const isCurrentOpen = activeThreadId === targetKey && !isPopupMinimized;

        return {
          ...prev,
          [targetKey]: {
            ...current,
            time: timeStr,
            unread: isCurrentOpen ? 0 : (current.unread || 0) + 1,
            messages: [...(current.messages || []), newIncoming],
          },
        };
      });
    },
  });

  const handleOpenThread = (id) => {
    setActiveThreadId(id);
    setIsPopupMinimized(false);
    setIsNewRecipientBarOpen(false);
    // Marquer comme lu
    setThreads((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        unread: 0,
      },
    }));
  };

  const handleClosePopup = () => {
    setActiveThreadId(null);
    setIsNewRecipientBarOpen(false);
  };

  const handleSendMessage = async (textToSend) => {
    const txt = (textToSend || inputText).trim();
    if (!txt || !activeThreadId) return;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newMsg = { text: txt, message: txt, content: txt, sent: true, is_me: true, time: timeStr };

    setThreads((prev) => {
      const current = prev[activeThreadId];
      if (!current) return prev;
      return {
        ...prev,
        [activeThreadId]: {
          ...current,
          time: timeStr,
          messages: [...(current.messages || []), newMsg],
        },
      };
    });

    setInputText('');

    // Résolution sécurisée du destinataire ou de la conversation réelle
    const currentThread = threads[activeThreadId];
    const convId = currentThread?.conversation_id || (!isNaN(activeThreadId) ? activeThreadId : null);

    try {
      if (convId) {
        await apiClient.post(`/messages/conversations/${convId}`, {
          body: txt,
          content: txt,
        });
      } else {
        await apiClient.post('/messages', {
          receiver_id: currentThread?.userId,
          content: txt,
          body: txt,
          property_id: currentThread?.property_id,
          car_id: currentThread?.car_id,
          booking_id: currentThread?.booking_id,
        });
      }
    } catch (e) {
      console.warn('Envoi direct API', e);
    }
  };

  const handleMarkAllRead = () => {
    setThreads((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        next[k] = { ...next[k], unread: 0 };
      });
      return next;
    });
    setIsMoreMenuOpen(false);
  };

  const userInitials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'TK';

  // Ne pas afficher la messagerie flottante si l'utilisateur est déconnecté
  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <>
      {/* =========================================================================
          1. DOCK FLOTTANT STYLE LINKEDIN (BAS DROITE)
          ========================================================================= */}
      <div className={`li-msg-dock ${isDockExpanded ? 'expanded' : ''}`} id="liMsgDock">
        {/* En-tête cliquable pour replier / déplier */}
        <div
          className="li-msg-header"
          onClick={() => setIsDockExpanded((prev) => !prev)}
          title="Messagerie instantanée Tiki.ma"
        >
          <div className="li-msg-header-left">
            <div className="li-msg-avatar-wrap">
              <div className="li-msg-avatar-circle" id="liMsgMyAvatar">
                {userInitials}
              </div>
              <span className="li-msg-online-dot" title="En ligne"></span>
            </div>
            <span className="li-msg-title">Messagerie</span>
            {totalUnread > 0 && (
              <span className="li-msg-unread-badge" id="liMsgTotalUnread">
                {totalUnread}
              </span>
            )}
          </div>

          <div className="li-msg-header-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="li-msg-icon-btn"
              onClick={() => setIsMoreMenuOpen((prev) => !prev)}
              title="Options de messagerie"
              aria-label="Options"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </button>

            <button
              type="button"
              className="li-msg-icon-btn"
              onClick={() => {
                setIsDockExpanded(true);
                setActiveThreadId('karim');
                setIsNewRecipientBarOpen(true);
                setIsPopupMinimized(false);
              }}
              title="Nouveau message"
              aria-label="Nouveau message"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>

            <button
              type="button"
              className="li-msg-icon-btn"
              onClick={() => setIsDockExpanded((prev) => !prev)}
              title="Ouvrir / Réduire la messagerie"
              aria-label="Basculer la messagerie"
            >
              <svg
                className="li-msg-chevron"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  transform: isDockExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              >
                <polyline points="18 15 12 9 6 15" />
              </svg>
            </button>
          </div>
        </div>

        {/* Menu d'options (...) */}
        {isMoreMenuOpen && (
          <div className="li-msg-more-menu open" ref={moreMenuRef}>
            <button type="button" className="li-msg-more-item" onClick={handleMarkAllRead}>
              Marquer tout comme lu
            </button>
            <button
              type="button"
              className="li-msg-more-item"
              onClick={() => {
                setActiveTab('unread');
                setIsMoreMenuOpen(false);
              }}
            >
              Afficher non lus uniquement
            </button>
            <button
              type="button"
              className="li-msg-more-item"
              onClick={() => {
                setActiveTab('all');
                setIsMoreMenuOpen(false);
              }}
            >
              Toutes les discussions
            </button>
          </div>
        )}

        {/* Corps extensible de la messagerie */}
        <div className="li-msg-body" id="liMsgBody">
          {/* Recherche */}
          <div className="li-msg-search-wrap">
            <div className="li-msg-search-box">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Rechercher des messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Onglets Prioritaires / Non lus */}
          <div className="li-msg-tabs">
            <button
              type="button"
              className={`li-msg-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              Prioritaires
            </button>
            <button
              type="button"
              className={`li-msg-tab-btn ${activeTab === 'unread' ? 'active' : ''}`}
              onClick={() => setActiveTab('unread')}
            >
              Non lus {totalUnread > 0 ? `(${totalUnread})` : ''}
            </button>
          </div>

          {/* Liste des discussions */}
          <div className="li-msg-thread-list">
            {filteredThreads.length === 0 ? (
              <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748b', fontSize: '0.82rem' }}>
                {activeTab === 'unread' ? 'Aucun message non lu.' : 'Aucune discussion trouvée.'}
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = activeThreadId === t.id;
                const lastMsg = t.messages[t.messages.length - 1];
                return (
                  <div
                    key={t.id}
                    className={`li-msg-thread-item ${t.unread ? 'unread' : ''} ${isSelected ? 'active' : ''}`}
                    onClick={() => handleOpenThread(t.id)}
                  >
                    <div className="li-msg-avatar-wrap">
                      <div className="li-msg-avatar-circle" style={{ background: t.color }}>
                        {t.avatar}
                      </div>
                      {t.online && <span className="li-msg-online-dot"></span>}
                    </div>

                    <div className="li-msg-thread-meta">
                      <div className="li-msg-thread-top">
                        <span className="li-msg-thread-name">{t.name}</span>
                        <span className="li-msg-thread-time">{t.time}</span>
                      </div>
                      <div className="li-msg-thread-role">{t.role}</div>
                      <div className="li-msg-thread-preview">
                        {lastMsg ? lastMsg.text : 'Démarrer la discussion...'}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. FENÊTRE DE CHAT POPUP ACTIVE (STYLE LINKEDIN À GAUCHE DU DOCK)
          ========================================================================= */}
      {activeThread && (
        <div
          className={`li-msg-popup open ${isPopupMinimized ? 'minimized' : ''}`}
          id="liMsgChatPopup"
        >
          {/* Header de la discussion */}
          <div className="li-msg-header" onClick={() => setIsPopupMinimized((prev) => !prev)}>
            <div className="li-msg-header-left">
              <div className="li-msg-avatar-wrap">
                <div className="li-msg-avatar-circle" style={{ background: activeThread.color }}>
                  {activeThread.avatar}
                </div>
                {activeThread.online && <span className="li-msg-online-dot"></span>}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="li-msg-thread-name">{activeThread.name}</div>
                <div className="li-msg-thread-role">{activeThread.role}</div>
              </div>
            </div>

            <div className="li-msg-header-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="li-msg-icon-btn"
                onClick={() => setIsPopupMinimized((prev) => !prev)}
                title={isPopupMinimized ? 'Agrandir' : 'Réduire'}
                aria-label="Réduire"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>

              <button
                type="button"
                className="li-msg-icon-btn"
                onClick={handleClosePopup}
                title="Fermer"
                aria-label="Fermer"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Corps de la conversation */}
          {!isPopupMinimized && (
            <div className="li-msg-popup-body">
              {/* Sélecteur de destinataire si nouveau message */}
              {isNewRecipientBarOpen && (
                <div className="li-msg-new-recipient-bar open">
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>
                    Destinataire :
                  </label>
                  <select
                    className="dash-form-select native-select"
                    value={activeThreadId}
                    onChange={(e) => {
                      if (e.target.value) handleOpenThread(e.target.value);
                    }}
                    style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  >
                    {Object.values(threads).map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} — {item.role}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Zone des bulles de messages sans bulles vides */}
              <div className="li-msg-popup-messages">
                {activeThread.messages && activeThread.messages.map((m, idx) => {
                  const isSent = Boolean(m.sent || m.is_me);
                  const msgContent = m.message || m.content || m.text || '';
                  if (!msgContent || !msgContent.trim()) return null;

                  return (
                    <div key={idx} className={`li-msg-bubble ${isSent ? 'sent' : 'received'}`}>
                      <div>{msgContent}</div>
                      {m.time && (
                        <div
                          style={{
                            fontSize: '0.66rem',
                            textAlign: isSent ? 'right' : 'left',
                            opacity: 0.75,
                            marginTop: '3px',
                          }}
                        >
                          {m.time}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Chips de réponses rapides */}
              <div className="li-msg-quick-chips">
                <button
                  type="button"
                  className="li-msg-chip"
                  onClick={() => handleSendMessage('Bonjour, votre réservation est bien confirmée.')}
                >
                  Confirmer
                </button>
                <button
                  type="button"
                  className="li-msg-chip"
                  onClick={() => handleSendMessage('Voici la position GPS exacte pour votre arrivée au Maroc.')}
                >
                  Position GPS
                </button>
                <button
                  type="button"
                  className="li-msg-chip"
                  onClick={() => handleSendMessage('Notre agent vous attendra au Terminal Arrivées avec le contrat.')}
                >
                  Accueil Aéroport
                </button>
              </div>

              {/* Formulaire d'envoi */}
              <form
                className="li-msg-compose-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
              >
                <input
                  type="text"
                  placeholder="Écrire un message..."
                  autoComplete="off"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
                <button type="submit" className="li-msg-send-btn">
                  Envoyer
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </>
  );
};
