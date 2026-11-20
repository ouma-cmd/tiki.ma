import React, { useState, useEffect, useRef } from 'react';
import { messagesApi } from '../../services/api';
import { useToast } from '../../store';

export const HostMessages = () => {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [msgInput, setMsgInput] = useState('');
  const chatMessagesRef = useRef(null);

  // Charger les conversations et messages de l'Hôte connecté (GET /api/host/messages)
  const fetchHostConversations = async (targetId = null, silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await messagesApi.getHostMessages();
      const list = res?.conversations || (Array.isArray(res) ? res : []);
      if (list.length > 0) {
        const idToSelect = targetId || (activeChatId && list.some((c) => c.id === activeChatId) ? activeChatId : list[0].id);
        setActiveChatId(idToSelect);

        try {
          const detailRes = await messagesApi.getConversation(idToSelect);
          const fullChat = detailRes?.messages || (Array.isArray(detailRes) ? detailRes : []);
          const updatedList = list.map((c) =>
            c.id === idToSelect
              ? { ...c, unread_count: 0, chat: fullChat.length > 0 ? fullChat : (c.chat || []) }
              : c
          );
          setConversations(updatedList);
          return;
        } catch (detailErr) {
          console.warn('[HostMessages] Detail messages error', detailErr);
        }

        setConversations(list);
      } else {
        setConversations([]);
        setActiveChatId(null);
      }
    } catch (err) {
      console.error('[HostMessages] Error loading conversations', err);
      if (!silent) {
        setConversations([]);
        setActiveChatId(null);
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  // Chargement initial + Polling automatique toutes les 3.5s + Focus window
  useEffect(() => {
    fetchHostConversations();

    const interval = setInterval(() => {
      fetchHostConversations(activeChatId, true);
    }, 3500);

    const onFocus = () => {
      fetchHostConversations(activeChatId, true);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [activeChatId]);

  // Sélectionner une discussion
  const handleSelectConversation = async (convId) => {
    setActiveChatId(convId);
    try {
      const res = await messagesApi.getConversation(convId);
      const msgs = res?.messages || (Array.isArray(res) ? res : []);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId ? { ...c, unread_count: 0, chat: msgs } : c
        )
      );
    } catch (err) {
      console.error('[HostMessages] Error selecting conversation', err);
    }
  };

  // Auto-scroll vers le bas
  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [activeChatId, conversations]);

  const currentChat = conversations.find((c) => c.id === activeChatId) || conversations[0] || null;

  // Envoi d'un message
  const handleSendChatMessage = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = msgInput.trim();
    if (!text || !currentChat) return;

    const targetUserId = currentChat.id || currentChat.userId || currentChat.user?.id;
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      sender_id: 'me',
      is_me: true,
      sender: 'host',
      text: text,
      content: text,
      message: text,
      time: 'À l’instant',
      created_at: new Date().toISOString(),
      is_read: false,
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? {
              ...c,
              chat: [...(c.chat || []), optimisticMsg],
              last_message: { id: tempId, text, content: text, message: text, time: 'À l’instant' },
            }
          : c
      )
    );
    setMsgInput('');
    setIsSendingMessage(true);

    try {
      const res = await messagesApi.sendMessage({
        receiver_id: targetUserId,
        message: text,
        content: text,
        booking_id: currentChat.booking_id,
        property_id: currentChat.property_id,
      });

      const savedMsg = res?.data || (typeof res?.message === 'object' ? res.message : null);
      const finalText = savedMsg?.text || savedMsg?.content || savedMsg?.message || text;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === currentChat.id
            ? {
                ...c,
                chat: (c.chat || []).map((m) =>
                  m.id === tempId
                    ? {
                        ...(savedMsg || {}),
                        id: savedMsg?.id || tempId,
                        text: finalText,
                        content: finalText,
                        message: finalText,
                        is_me: true,
                        sender: 'host',
                        time: savedMsg?.time || 'À l’instant',
                      }
                    : m
                ),
                last_message: {
                  ...(savedMsg || {}),
                  text: finalText,
                  content: finalText,
                  message: finalText,
                  time: savedMsg?.time || 'À l’instant',
                },
              }
            : c
        )
      );
      showToast('Message envoyé au voyageur !');
    } catch (err) {
      console.error('[HostMessages] Send message error', err);
      showToast(err.message || 'Erreur lors de l’envoi du message', 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  return (
    <div>
      <div className="bar">
        <div>
          <h2 style={{ fontSize: '24px', margin: 0 }}>Messagerie Voyageurs</h2>
          <span style={{ color: 'var(--m)' }}>
            Échangez avec vos clients avant et pendant leur séjour
          </span>
        </div>
      </div>

      <div className="dash-chat-container">
        {/* Liste des discussions de gauche */}
        <div className="dash-chat-sidebar">
          <div className="dash-chat-sidebar-header">
            <h3>Conversations</h3>
            <span className="tag g" style={{ fontSize: '11px', fontWeight: 700 }}>
              {conversations.length} actives
            </span>
          </div>

          <div className="dash-chat-list">
            {isLoading ? (
              [1, 2, 3].map((n) => (
                <div key={`skel-chat-${n}`} className="dash-chat-item animate-pulse">
                  <div className="dash-chat-avatar bg-gray-200" style={{ opacity: 0.6 }} />
                  <div className="dash-chat-item-content" style={{ flex: 1 }}>
                    <div className="bg-gray-100 rounded" style={{ height: '14px', width: '50%', marginBottom: '8px' }} />
                    <div className="bg-gray-100 rounded" style={{ height: '12px', width: '70%', marginBottom: '6px' }} />
                    <div className="bg-gray-100 rounded" style={{ height: '11px', width: '90%' }} />
                  </div>
                </div>
              ))
            ) : conversations.length === 0 ? (
              <div style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--m)' }}>
                Aucune conversation active pour le moment.
              </div>
            ) : (
              conversations.map((conv) => {
                const lastMsg = (conv.chat && conv.chat.length > 0)
                  ? conv.chat[conv.chat.length - 1]
                  : conv.last_message;
                const isActive = activeChatId === conv.id;
                const lastText = lastMsg?.message || lastMsg?.content || lastMsg?.text || '';

                return (
                  <div
                    key={conv.id}
                    className={`dash-chat-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectConversation(conv.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="dash-chat-avatar online">
                      {conv.avatar || (conv.guest ? conv.guest.slice(0, 2).toUpperCase() : 'VO')}
                    </div>
                    <div className="dash-chat-item-content">
                      <div className="dash-chat-item-top">
                        <b>{conv.guest || conv.name}</b>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {conv.unread_count > 0 && (
                            <span className="tag r" style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '8px' }}>
                              {conv.unread_count}
                            </span>
                          )}
                          <span className="dash-chat-item-time">{lastMsg?.time || ''}</span>
                        </div>
                      </div>
                      <div className="dash-chat-item-property">{conv.property}</div>
                      <p className="dash-chat-item-last">{lastText}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Fil de discussion principal */}
        <div className="dash-chat-main">
          {isLoading ? (
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-pulse">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px' }}>
                <div className="dash-chat-avatar bg-gray-200" />
                <div style={{ flex: 1 }}>
                  <div className="bg-gray-100 rounded" style={{ height: '16px', width: '140px', marginBottom: '6px' }} />
                  <div className="bg-gray-100 rounded" style={{ height: '12px', width: '200px' }} />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
                <div className="bg-gray-100 rounded" style={{ height: '42px', width: '60%', alignSelf: 'flex-start', borderRadius: '12px' }} />
                <div className="bg-gray-100 rounded" style={{ height: '42px', width: '65%', alignSelf: 'flex-end', borderRadius: '12px' }} />
                <div className="bg-gray-100 rounded" style={{ height: '42px', width: '50%', alignSelf: 'flex-start', borderRadius: '12px' }} />
              </div>
            </div>
          ) : currentChat ? (
            <>
              <div className="dash-chat-main-header">
                <div className="dash-chat-guest-info">
                  <div className="dash-chat-avatar online">
                    {currentChat.avatar || (currentChat.guest ? currentChat.guest.slice(0, 2).toUpperCase() : 'VO')}
                  </div>
                  <div className="dash-chat-guest-details">
                    <h4>{currentChat.guest || currentChat.name}</h4>
                    <span>{currentChat.property} · Voyageur vérifié Tiki</span>
                  </div>
                </div>
                <span className="tag g">● En ligne</span>
              </div>

              <div className="dash-chat-messages" ref={chatMessagesRef}>
                {(currentChat.chat || []).length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--m)' }}>
                    Démarrez votre conversation avec {currentChat.guest || currentChat.name}.
                  </div>
                ) : (
                  (currentChat.chat || []).map((m, i) => {
                    const isMe = m.is_me !== undefined ? m.is_me : (m.sender === 'host' || m.sender_id === 'me');
                    const bubbleClass = isMe ? 'host' : 'guest';
                    const textContent = m.message || m.content || m.text || (typeof m === 'string' ? m : '');
                    if (!textContent || !String(textContent).trim()) return null;

                    return (
                      <div key={m.id || i} className={`dash-chat-bubble-wrap ${bubbleClass}`}>
                        <div className="dash-chat-bubble">
                          {textContent}
                        </div>
                        <span className="dash-chat-time">{m.time || 'À l’instant'}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="dash-chat-input-bar">
                <form onSubmit={handleSendChatMessage} className="dash-chat-input-form">
                  <input
                    type="text"
                    className="dash-chat-input"
                    placeholder={`Répondre à ${currentChat.guest || currentChat.name}...`}
                    value={msgInput}
                    onChange={(e) => setMsgInput(e.target.value)}
                    disabled={isSendingMessage}
                  />
                  <button
                    type="submit"
                    className="dash-chat-send-btn"
                    disabled={isSendingMessage || !msgInput.trim()}
                    style={{ opacity: isSendingMessage || !msgInput.trim() ? 0.6 : 1 }}
                  >
                    <span>{isSendingMessage ? 'Envoi...' : 'Envoyer'}</span>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="22" y1="2" x2="11" y2="13"></line>
                      <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--m)' }}>
              Sélectionnez une discussion pour afficher les messages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HostMessages;
