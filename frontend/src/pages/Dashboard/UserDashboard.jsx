import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { DashboardLayout } from './DashboardLayout';
import { dashboardApi, messagesApi } from '../../services';

/**
 * Dashboard Voyageur / User (user@tiki.ma)
 */
export const UserDashboard = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Onglet actif : 'trips' (Mes Séjours) ou 'messages' (Messagerie Voyageur)
  const [activeTab, setActiveTab] = useState('trips');

  // Modales
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isConciergeModalOpen, setIsConciergeModalOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');

  // Formulaire Conciergerie
  const [conciergeService, setConciergeService] = useState('Transfert aéroport & Chauffeur');
  const [conciergeMsg, setConciergeMsg] = useState('');

  // Messagerie Voyageurs en direct (MySQL avec Cache Local anti-perte)
  const [conversations, setConversations] = useState(() => {
    try {
      const cached = localStorage.getItem('tiki_cached_user_conversations');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [activeChatId, setActiveChatId] = useState(() => {
    try {
      const cached = localStorage.getItem('tiki_cached_user_conversations');
      const list = cached ? JSON.parse(cached) : [];
      return list.length > 0 ? list[0].id : null;
    } catch {
      return null;
    }
  });
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [msgInput, setMsgInput] = useState('');
  const chatMessagesRef = useRef(null);

  // Charger les conversations du voyageur
  const fetchConversations = async (selectId = null) => {
    setIsChatLoading(true);
    try {
      const res = await messagesApi.getConversations();
      const list = res?.conversations || [];
      if (list.length > 0) {
        const idToSelect = selectId || (activeChatId && list.some((c) => c.id === activeChatId) ? activeChatId : list[0].id);
        setActiveChatId(idToSelect);

        // Charger l'historique complet des messages pour la discussion active
        try {
          const detailRes = await messagesApi.getConversation(idToSelect);
          const fullChat = detailRes?.messages || [];
          const updatedList = list.map((c) =>
            c.id === idToSelect
              ? { ...c, unread_count: 0, chat: fullChat.length > 0 ? fullChat : (c.chat || []) }
              : c
          );
          setConversations(updatedList);
          try {
            localStorage.setItem('tiki_cached_user_conversations', JSON.stringify(updatedList));
          } catch (e) {}
          return;
        } catch (detailErr) {
          console.warn('[UserDashboard] Detail messages fallback', detailErr);
        }

        setConversations(list);
        try {
          localStorage.setItem('tiki_cached_user_conversations', JSON.stringify(list));
        } catch (e) {}
      } else {
        // En cas d'absence temporaire, conserver le cache local
        setConversations((prev) => (prev.length > 0 ? prev : []));
      }
    } catch (err) {
      console.error('[UserDashboard] Error loading conversations', err);
    } finally {
      setIsChatLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (activeTab === 'messages') {
      fetchConversations();
    }
  }, [activeTab]);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [activeChatId, conversations]);

  const handleSelectConversation = async (convId) => {
    setActiveChatId(convId);
    try {
      const res = await messagesApi.getConversation(convId);
      if (res?.messages) {
        setConversations((prev) => {
          const updated = prev.map((c) =>
            c.id === convId ? { ...c, unread_count: 0, chat: res.messages } : c
          );
          try {
            localStorage.setItem('tiki_cached_user_conversations', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      }
    } catch (err) {
      console.error('[UserDashboard] Error loading conversation', err);
    }
  };

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    const text = msgInput.trim();
    if (!text || !currentChat) return;

    const targetUserId = currentChat.id || currentChat.userId;
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      sender_id: 'me',
      is_me: true,
      sender: 'host',
      text: text,
      time: 'À l’instant',
      created_at: new Date().toISOString(),
      is_read: false,
    };

    setConversations((prev) => {
      const updated = prev.map((c) =>
        c.id === currentChat.id
          ? {
              ...c,
              chat: [...(c.chat || []), optimisticMsg],
              last_message: { text, time: 'À l’instant' },
            }
          : c
      );
      try {
        localStorage.setItem('tiki_cached_user_conversations', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    setMsgInput('');
    setIsSendingMessage(true);

    try {
      const res = await messagesApi.sendMessage({
        receiver_id: targetUserId,
        content: text,
        booking_id: currentChat.booking_id,
        property_id: currentChat.property_id,
      });

      if (res?.message) {
        setConversations((prev) => {
          const updated = prev.map((c) =>
            c.id === currentChat.id
              ? {
                  ...c,
                  chat: (c.chat || []).map((m) =>
                    m.id === tempId ? { ...res.message, is_me: true, sender: 'host' } : m
                  ),
                }
              : c
          );
          try {
            localStorage.setItem('tiki_cached_user_conversations', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      }
      showToast('Message envoyé à votre hôte !');
    } catch (err) {
      console.error('[UserDashboard] Send message error', err);
      showToast(err.message || 'Erreur lors de l’envoi du message', 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Statistiques en direct
  const [stats, setStats] = useState({
    totalBookings: 2,
    activeBookings: 2,
  });

  // Historique des réservations du voyageur
  const [reservationsList, setReservationsList] = useState([
    {
      id: 'TK-8421',
      title: 'Riad Anour (Marrakech)',
      city: 'Marrakech',
      dates: '15 - 20 Nov. 2026',
      amount: '7 260 MAD',
      status: 'Confirmé',
      type: 'upcoming',
      tag: 'g',
    },
    {
      id: 'TK-8422',
      title: 'Mercedes Classe S (Aéroport RAK)',
      city: 'Aéroport Marrakech',
      dates: '15 - 20 Nov. 2026',
      amount: '9 600 MAD',
      status: 'Confirmé',
      type: 'upcoming',
      tag: 'g',
    },
    {
      id: 'TK-7190',
      title: 'Villa Palmeraie — Vue océan',
      city: 'Agadir',
      dates: '10 - 15 Août 2026',
      amount: '16 800 MAD',
      status: 'Terminé',
      type: 'past',
      tag: 'g',
    },
    {
      id: 'TK-6520',
      title: 'Dacia Duster 4x4',
      city: 'Casablanca',
      dates: '02 - 07 Juillet 2026',
      amount: '1 750 MAD',
      status: 'Terminé',
      type: 'past',
      tag: 'g',
    },
  ]);

  useEffect(() => {
    let isMounted = true;
    dashboardApi.getUserStats().then((data) => {
      if (isMounted && data) {
        if (data.totalBookings !== undefined) {
          setStats({
            totalBookings: data.totalBookings || 2,
            activeBookings: data.activeBookings || 2,
          });
        }
        if (Array.isArray(data.bookings) && data.bookings.length > 0) {
          const formatted = data.bookings.map((b) => ({
            id: b.booking_reference || `TK-${b.id}`,
            title: b.property_name || b.car_name || 'Séjour Tiki',
            city: b.city || 'Maroc',
            dates: b.arrival_date ? `${b.arrival_date} - ${b.departure_date}` : 'Novembre 2026',
            amount: `${b.total_price || 2500} MAD`,
            status: b.status === 'confirmed' ? 'Confirmé' : 'En attente',
            type: 'upcoming',
            tag: b.status === 'confirmed' ? 'g' : 'a',
          }));
          setReservationsList((prev) => [...formatted, ...prev.filter(p => !formatted.some(f => f.id === p.id))]);
        }
      }
    }).catch((err) => console.warn('[UserDashboard] getUserStats API fallback', err));

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredHistory = reservationsList.filter((r) => {
    if (historyFilter === 'all') return true;
    return r.type === historyFilter;
  });

  // Soumettre une demande de conciergerie
  const handleConciergeSubmit = (e) => {
    e.preventDefault();
    setIsConciergeModalOpen(false);
    setConciergeMsg('');
    showToast('Votre demande a été transmise à Mehdi. Vous serez recontacté par WhatsApp sous 5 minutes !');
  };

  // Télécharger le voucher de confirmation
  const handleDownloadVoucher = (ref, title) => {
    const voucherText = `RÉSERVATION TIKI.MA\nRéférence : ${ref}\nPrestation : ${title}\nStatut : Confirmé\nClient : Sara (user@tiki.ma)\nDate d'émission : ${new Date().toLocaleDateString('fr-FR')}\nService Conciergerie : +212 5 24 00 00 00\nMerci pour votre confiance sur Tiki.ma !`;
    const blob = new Blob([voucherText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voucher_${ref}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Voucher de confirmation téléchargé pour ${ref} !`);
  };

  const currentChat = conversations.find((c) => c.id === activeChatId) || (conversations.length > 0 ? conversations[0] : null);
  const unreadMessagesCount = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  return (
    <DashboardLayout title="Espace Voyageur" roleLabel="Voyageur" badgeColor="g">
      {/* Barre de navigation des onglets */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '22px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
        <button
          type="button"
          className={`pill ${activeTab === 'trips' ? 'on' : ''}`}
          onClick={() => setActiveTab('trips')}
          style={{ fontSize: '13.5px', padding: '8px 18px', cursor: 'pointer', fontWeight: 600 }}
        >
          🏠 Mes Réservations & Séjours
        </button>
        <button
          type="button"
          className={`pill ${activeTab === 'messages' ? 'on' : ''}`}
          onClick={() => setActiveTab('messages')}
          style={{
            fontSize: '13.5px',
            padding: '8px 18px',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          💬 Messagerie Hôtes & Conciergerie
          {unreadMessagesCount > 0 && (
            <span className="tag r" style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '10px' }}>
              {unreadMessagesCount}
            </span>
          )}
        </button>
      </div>

      {/* ==================================================== */}
      {/* 1. ONGLET: RÉSERVATIONS & SÉJOURS (trips)             */}
      {/* ==================================================== */}
      {activeTab === 'trips' && (
        <>
          {/* Statistiques rapides */}
          <div className="mt" style={{ marginBottom: '28px' }}>
            <div className="card">
              <Icon name="cal" />
              <b>{stats.activeBookings}</b>
              <span>Séjours à venir</span>
              <br />
              <i className="pos">Marrakech & Agadir</i>
            </div>
            <div className="card">
              <Icon name="car" />
              <b>1</b>
              <span>Location véhicule</span>
              <br />
              <i className="pos">Mercedes Classe S</i>
            </div>
            <div className="card">
              <Icon name="star" />
              <b>350</b>
              <span>Tiki Points Fidélité</span>
              <br />
              <i className="pos">Statut Gold</i>
            </div>
            <div
              className="card"
              onClick={() => setActiveTab('messages')}
              style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
              title="Ouvrir vos échanges avec vos hôtes"
            >
              <Icon name="chat" />
              <b>{unreadMessagesCount > 0 ? `${unreadMessagesCount} non lu(s)` : (conversations.length > 0 ? conversations.length : 1)}</b>
              <span>{unreadMessagesCount > 0 ? 'Message(s) non lu(s)' : 'Messagerie hôtes'}</span>
              <br />
              <i className="pos" style={{ textDecoration: 'underline' }}>Ouvrir la discussion →</i>
            </div>
          </div>

          <div className="dg">
            {/* Réservations récentes */}
            <div className="card">
              <div className="bar">
                <b>Mes Réservations Récentes</b>
                <button
                  type="button"
                  className="pill"
                  onClick={() => setIsHistoryModalOpen(true)}
                  style={{ cursor: 'pointer', fontWeight: 600 }}
                >
                  Historique
                </button>
              </div>
              <div className="dash-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Séjour / Véhicule</th>
                      <th>Dates</th>
                      <th>Montant</th>
                      <th>Statut</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservationsList.slice(0, 4).map((res) => (
                      <tr key={res.id}>
                        <td>{res.title}</td>
                        <td>{res.dates}</td>
                        <td>{res.amount}</td>
                        <td><span className={`tag ${res.tag || 'g'}`}>{res.status}</span></td>
                        <td>
                          <button
                            type="button"
                            className="pill"
                            onClick={() => setActiveTab('messages')}
                            style={{ background: '#1353ef', color: '#fff', fontSize: '11.5px', padding: '3px 10px', cursor: 'pointer' }}
                            title="Discuter avec l'hôte de ce logement"
                          >
                            💬 Message
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Actions rapides */}
            <div className="card">
              <b>Actions rapides</b>
              <div style={{ display: 'grid', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className="bt d w"
                  onClick={() => setActiveTab('messages')}
                  style={{ cursor: 'pointer', textAlign: 'center', background: '#1353ef' }}
                >
                  💬 Discuter avec mon hôte / Concierge
                </button>
                <button
                  type="button"
                  className="bt w"
                  onClick={() => {
                    window.scrollTo(0, 0);
                    navigate('/search');
                  }}
                  style={{ cursor: 'pointer', textAlign: 'center' }}
                >
                  Explorer d'autres logements
                </button>
                <button
                  type="button"
                  className="bt o w"
                  onClick={() => setIsConciergeModalOpen(true)}
                  style={{ cursor: 'pointer', textAlign: 'center' }}
                >
                  Contacter mon concierge dédié
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ==================================================== */}
      {/* 2. ONGLET: MESSAGERIE VOYAGEUR (messages)            */}
      {/* ==================================================== */}
      {activeTab === 'messages' && (
        <div style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bar" style={{ marginBottom: '18px' }}>
            <div>
              <h2 style={{ fontSize: '22px', margin: 0 }}>Messagerie Voyageur</h2>
              <span style={{ color: 'var(--m)' }}>
                Communiquez en direct avec l'hôte de votre hébergement et le service conciergerie Tiki
              </span>
            </div>
            <button
              type="button"
              className="bt o"
              onClick={() => setIsConciergeModalOpen(true)}
              style={{ fontSize: '13px' }}
            >
              🛎️ Concierge VIP
            </button>
          </div>

          <div className="dash-chat-container">
            {/* Liste des discussions */}
            <div className="dash-chat-sidebar">
              <div className="dash-chat-sidebar-header">
                <h3>Mes Discussions</h3>
                <span className="tag g" style={{ fontSize: '11px', fontWeight: 700 }}>
                  {conversations.length} active{conversations.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="dash-chat-list">
                {isChatLoading ? (
                  [1, 2].map((n) => (
                    <div key={`skel-u-chat-${n}`} className="dash-chat-item animate-pulse">
                      <div className="dash-chat-avatar bg-gray-200" style={{ opacity: 0.6 }} />
                      <div className="dash-chat-item-content" style={{ flex: 1 }}>
                        <div className="bg-gray-100 rounded" style={{ height: '14px', width: '60%', marginBottom: '8px' }} />
                        <div className="bg-gray-100 rounded" style={{ height: '12px', width: '80%', marginBottom: '6px' }} />
                        <div className="bg-gray-100 rounded" style={{ height: '11px', width: '50%' }} />
                      </div>
                    </div>
                  ))
                ) : conversations.length === 0 ? (
                  <div style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--m)' }}>
                    Aucune discussion en cours pour le moment.
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const lastMsg = (conv.chat && conv.chat.length > 0)
                      ? conv.chat[conv.chat.length - 1]
                      : conv.last_message;
                    const isActive = activeChatId === conv.id;
                    return (
                      <div
                        key={conv.id}
                        className={`dash-chat-item ${isActive ? 'active' : ''}`}
                        onClick={() => handleSelectConversation(conv.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="dash-chat-avatar online">
                          {conv.avatar || (conv.guest ? conv.guest.slice(0, 2).toUpperCase() : 'HT')}
                        </div>
                        <div className="dash-chat-item-content">
                          <div className="dash-chat-item-top">
                            <b>{conv.guest}</b>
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
                          <p className="dash-chat-item-last">{lastMsg?.text || ''}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Fil de discussion principal */}
            <div className="dash-chat-main">
              {isChatLoading ? (
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-pulse">
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px' }}>
                    <div className="dash-chat-avatar bg-gray-200" />
                    <div style={{ flex: 1 }}>
                      <div className="bg-gray-100 rounded" style={{ height: '16px', width: '150px', marginBottom: '6px' }} />
                      <div className="bg-gray-100 rounded" style={{ height: '12px', width: '220px' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
                    <div className="bg-gray-100 rounded" style={{ height: '42px', width: '55%', alignSelf: 'flex-start', borderRadius: '12px' }} />
                    <div className="bg-gray-100 rounded" style={{ height: '42px', width: '60%', alignSelf: 'flex-end', borderRadius: '12px' }} />
                    <div className="bg-gray-100 rounded" style={{ height: '42px', width: '50%', alignSelf: 'flex-start', borderRadius: '12px' }} />
                  </div>
                </div>
              ) : currentChat ? (
                <>
                  <div className="dash-chat-main-header">
                    <div className="dash-chat-guest-info">
                      <div className="dash-chat-avatar online">
                        {currentChat.avatar || (currentChat.guest ? currentChat.guest.slice(0, 2).toUpperCase() : 'HT')}
                      </div>
                      <div className="dash-chat-guest-details">
                        <h4>{currentChat.guest}</h4>
                        <span>{currentChat.property} · Logement Tiki vérifié</span>
                      </div>
                    </div>
                    <span className="tag g">● En ligne</span>
                  </div>

                  <div className="dash-chat-messages" ref={chatMessagesRef}>
                    {(currentChat.chat || []).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--m)' }}>
                        Démarrez votre échange avec votre hôte {currentChat.guest}.
                      </div>
                    ) : (
                      (currentChat.chat || []).map((m, i) => {
                        const bubbleClass = m.is_me || m.sender === 'host' ? 'host' : 'guest';
                        return (
                          <div key={m.id || i} className={`dash-chat-bubble-wrap ${bubbleClass}`}>
                            <div className="dash-chat-bubble">
                              {m.text}
                            </div>
                            <span className="dash-chat-time">{m.time}</span>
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
                        placeholder={`Écrire à ${currentChat.guest}...`}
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
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--m)', padding: '60px' }}>
                  Sélectionnez une discussion pour afficher vos messages.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale Historique */}
      {isHistoryModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsHistoryModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Historique de vos Réservations</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Accédez à l'ensemble de vos séjours, locations et vouchers officiels
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsHistoryModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button
                type="button"
                className={`pill ${historyFilter === 'all' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('all')}
              >
                Toutes ({allReservations.length})
              </button>
              <button
                type="button"
                className={`pill ${historyFilter === 'upcoming' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('upcoming')}
              >
                À venir (2)
              </button>
              <button
                type="button"
                className={`pill ${historyFilter === 'past' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('past')}
              >
                Passées (2)
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              {filteredHistory.map((res) => (
                <div
                  key={res.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '14px',
                    border: '1px solid #eef2f6',
                    background: '#f8fafc',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '11.5px', color: 'var(--m)', fontWeight: 600 }}>
                      #{res.id} · {res.city}
                    </span>
                    <b style={{ display: 'block', fontSize: '15px', color: 'var(--t)', margin: '2px 0' }}>
                      {res.title}
                    </b>
                    <small style={{ color: 'var(--m)' }}>Dates : {res.dates}</small>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <b style={{ fontSize: '14.5px', color: 'var(--t)' }}>{res.amount}</b>
                    <span className={`tag ${res.tag}`}>{res.status}</span>
                    <button
                      type="button"
                      className="pill"
                      onClick={() => handleDownloadVoucher(res.id, res.title)}
                      style={{ fontSize: '12px', background: '#ffffff', border: '1px solid #cbd5e1' }}
                    >
                      Voucher
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="bt d" onClick={() => setIsHistoryModalOpen(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Conciergerie */}
      {isConciergeModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsConciergeModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Service Conciergerie Dédié VIP</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Assistance sur-mesure 7j/7 pour votre séjour au Maroc
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsConciergeModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                padding: '14px 16px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #1353ef, #1e40af)',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '18px',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    background: '#ffffff',
                    color: 'var(--r)',
                    fontWeight: 700,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '18px',
                  }}
                >
                  MK
                </div>
                <div>
                  <b style={{ display: 'block', fontSize: '15px' }}>Mehdi K.</b>
                  <span style={{ fontSize: '12px', opacity: 0.9 }}>Votre concierge dédié Tiki</span>
                </div>
              </div>
              <span
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  padding: '5px 12px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                ● En ligne (&lt; 3 min)
              </span>
            </div>

            <form onSubmit={handleConciergeSubmit} style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Prestation souhaitée
                </label>
                <select
                  value={conciergeService}
                  onChange={(e) => setConciergeService(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                >
                  <option value="Transfert aéroport & Chauffeur">Transfert aéroport & Chauffeur VIP</option>
                  <option value="Réservation restaurant gastronomique">Réservation restaurant gastronomique</option>
                  <option value="Chef cuisinier privé au Riad">Chef cuisinier privé au Riad</option>
                  <option value="Excursion privée désert / Atlas">Excursion privée (Agafay, Ourika, Essaouira)</option>
                  <option value="Autre demande spéciale">Autre demande sur-mesure</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Précisions ou instructions particulières
                </label>
                <textarea
                  rows={3}
                  placeholder="Ex: Nous arrivons à 15h à la gare de Marrakech, nous souhaitons une navette avec 3 valises..."
                  value={conciergeMsg}
                  onChange={(e) => setConciergeMsg(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', resize: 'vertical' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <a
                  href="https://wa.me/212600000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bt o"
                  style={{ flex: 1, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  WhatsApp direct
                </a>
                <button type="submit" className="bt d" style={{ flex: 1.5 }}>
                  Transmettre au concierge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
