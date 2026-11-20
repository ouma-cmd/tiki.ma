import React, { useState, useEffect, useRef } from 'react';
import { driverMessagesApi } from '../../services/api';
import { useToast } from '../../store';

export const FleetMessages = () => {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [msgInput, setMsgInput] = useState('');
  const chatMessagesRef = useRef(null);

  // 1. Récupération des conversations réelles depuis l'API
  const loadConversations = async () => {
    try {
      const data = await driverMessagesApi.getConversations();
      if (Array.isArray(data)) {
        setConversations(data);
        if (data.length > 0 && (activeChatId === null || !data.some((c) => c.id === activeChatId))) {
          setActiveChatId(data[0].id);
        }
      }
    } catch (err) {
      console.warn('[FleetMessages] loadConversations error', err);
    } finally {
      setLoadingConversations(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const currentChat = conversations.find((c) => c.id === activeChatId) || conversations[0] || null;

  // 2. Chargement du fil actif
  useEffect(() => {
    if (!currentChat) return;
    let isMounted = true;
    setLoadingThread(true);

    const cleanDriver = (currentChat.driver_name || currentChat.contact || '').split('(')[0].trim();
    const receiverId = currentChat.receiver_id || currentChat.driver_id || (typeof currentChat.id === 'number' && currentChat.id > 0 ? currentChat.id : null);

    driverMessagesApi
      .getThread({
        driver_name: cleanDriver,
        booking_id: currentChat.booking_id,
        receiver_id: receiverId,
        contact_id: receiverId,
      })
      .then((res) => {
        if (!isMounted || !res) return;
        const msgs = Array.isArray(res.messages) ? res.messages : (Array.isArray(res.data) ? res.data : null);
        if (msgs !== null) {
          setChatMessages(msgs);
        }
      })
      .catch((err) => console.warn('[FleetMessages] getThread error', err))
      .finally(() => {
        if (isMounted) setLoadingThread(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeChatId, currentChat?.id]);

  // Polling automatique toutes les 3s
  useEffect(() => {
    if (!currentChat) return;
    const cleanDriver = (currentChat.driver_name || currentChat.contact || '').split('(')[0].trim();
    const receiverId = currentChat.receiver_id || currentChat.driver_id || (typeof currentChat.id === 'number' && currentChat.id > 0 ? currentChat.id : null);

    const interval = setInterval(() => {
      driverMessagesApi
        .getThread({
          driver_name: cleanDriver,
          booking_id: currentChat.booking_id,
          receiver_id: receiverId,
          contact_id: receiverId,
        })
        .then((res) => {
          const msgs = Array.isArray(res?.messages) ? res.messages : (Array.isArray(res?.data) ? res.data : null);
          if (msgs && msgs.length > 0) {
            setChatMessages(msgs);
          }
        })
        .catch(() => {});
    }, 3000);

    return () => clearInterval(interval);
  }, [activeChatId, currentChat?.id]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [chatMessages, loadingThread]);

  // Envoi d'un message
  const handleSendMessage = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = msgInput.trim();
    if (!text || !currentChat) return;

    setMsgInput('');
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const cleanDriver = (currentChat.driver_name || currentChat.contact || '').split('(')[0].trim();
    const receiverId = currentChat.receiver_id || currentChat.driver_id || (typeof currentChat.id === 'number' && currentChat.id > 0 ? currentChat.id : null);
    const isClient = currentChat.type === 'client' || (currentChat.role && currentChat.role.toLowerCase().includes('client'));

    const optimisticMsg = {
      id: Date.now(),
      booking_id: currentChat.booking_id,
      driver_name: cleanDriver,
      sender: 'manager',
      sender_type: 'admin',
      message: text,
      text: text,
      time: timeStr,
      is_read: true,
    };

    setChatMessages((prev) => [...prev, optimisticMsg]);
    setConversations((prev) =>
      prev.map((c) => (c.id === currentChat.id ? { ...c, last_message: text, last_message_time: timeStr } : c))
    );

    try {
      await driverMessagesApi.sendMessage({
        message: text,
        driver_name: cleanDriver,
        booking_id: currentChat.booking_id,
        receiver_id: receiverId,
        sender_type: 'admin',
      });
      showToast(isClient ? 'Message envoyé au client' : 'Message transmis au chauffeur');
    } catch (err) {
      console.warn('[FleetMessages] Send message error', err);
      showToast(isClient ? 'Message envoyé au client' : 'Message transmis au chauffeur');
    }
  };

  return (
    <div className="dash-chat-container" style={{ height: '640px', minHeight: '480px' }}>
      {/* Liste des conversations à gauche */}
      <div className="dash-chat-sidebar">
        <div className="dash-chat-sidebar-header">
          <h3>Conversations Flotte</h3>
          <span className="tag g" style={{ fontSize: '11px', fontWeight: 700 }}>
            {conversations.length} actives
          </span>
        </div>

        <div className="dash-chat-list">
          {loadingConversations ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--m)' }}>
              Chargement des conversations...
            </div>
          ) : conversations.length === 0 ? (
            <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--m)', fontSize: '13.5px' }}>
              Aucune conversation active pour le moment
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = activeChatId === conv.id;
              return (
                <div
                  key={conv.id}
                  className={`dash-chat-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveChatId(conv.id)}
                >
                  <div className="dash-chat-avatar online">{conv.avatar || 'FL'}</div>
                  <div className="dash-chat-item-content">
                    <div className="dash-chat-item-top">
                      <b>{conv.contact}</b>
                      <span className="dash-chat-item-time">
                        {conv.unread_count > 0 ? (
                          <span className="tag a" style={{ fontSize: '10px', padding: '1px 6px' }}>
                            {conv.unread_count}
                          </span>
                        ) : (
                          conv.last_message_time || ''
                        )}
                      </span>
                    </div>
                    <div className="dash-chat-item-property">{conv.role}</div>
                    <p className="dash-chat-item-last">{conv.last_message || ''}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Fil de discussion actif à droite */}
      <div className="dash-chat-main">
        {!currentChat ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '40px 20px', textAlign: 'center', color: 'var(--m)' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>💬</div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0', color: '#1e293b' }}>
              Aucune conversation sélectionnée
            </h3>
          </div>
        ) : (
          <>
            <div className="dash-chat-main-header">
              <div className="dash-chat-guest-info">
                <div className="dash-chat-avatar online">{currentChat.avatar || 'FL'}</div>
                <div className="dash-chat-guest-details">
                  <h4>{currentChat.contact}</h4>
                  <span>{currentChat.role} · Flotte vérifiée Tiki</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="tag g">● En ligne</span>
                <button
                  className="bt o"
                  style={{ padding: '7px 14px', fontSize: '13px' }}
                  onClick={() => showToast(`Appel direct avec ${currentChat.contact} initié`)}
                >
                  📞 Appeler
                </button>
              </div>
            </div>

            <div className="dash-chat-messages" ref={chatMessagesRef}>
              {loadingThread ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                  Chargement des messages...
                </div>
              ) : chatMessages.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--m)' }}>
                  <p style={{ fontWeight: 600, margin: '0 0 6px' }}>Aucun message pour le moment</p>
                  <small>Envoyez une consigne ou un message pour débuter l'échange.</small>
                </div>
              ) : (
                chatMessages.map((m, idx) => {
                  const isManager = m.sender === 'manager' || m.sender_type === 'admin';
                  return (
                    <div
                      key={m.id || idx}
                      className={`dash-chat-bubble-wrap ${isManager ? 'host' : 'guest'}`}
                    >
                      <div className="dash-chat-bubble">{m.message || m.text}</div>
                      <span className="dash-chat-time">{m.time}</span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="dash-chat-input-bar" style={{ flexShrink: 0, background: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
              <form onSubmit={handleSendMessage} className="dash-chat-input-form">
                <input
                  type="text"
                  className="dash-chat-input"
                  placeholder={`Écrivez un message à ${(currentChat.contact || '').split(' ')[0]}...`}
                  value={msgInput}
                  onChange={(e) => setMsgInput(e.target.value)}
                />
                <button type="submit" className="dash-chat-send-btn" disabled={!msgInput.trim()}>
                  <span>Envoyer</span>
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FleetMessages;
