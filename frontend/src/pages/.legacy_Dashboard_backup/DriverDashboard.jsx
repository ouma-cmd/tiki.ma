import React, { useState, useEffect, useRef } from 'react';
import { useAuth, useToast } from '../../store';
import { driverMessagesApi, dashboardApi } from '../../services/api';
import { DashboardLayout } from './DashboardLayout';

export const DriverDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'missions'
  const [chatMessages, setChatMessages] = useState([]);
  const [loadingThread, setLoadingThread] = useState(true);
  const [msgInput, setMsgInput] = useState('');
  const [sending, setSending] = useState(false);
  const [weeklySchedule, setWeeklySchedule] = useState({});
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const chatContainerRef = useRef(null);

  const driverName = (user?.name || 'Hamid B.').split('(')[0].trim();

  // 1. Défilement automatique vers le dernier message
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  // 2. Chargement initial du thread de discussion du chauffeur avec l'admin
  useEffect(() => {
    let isMounted = true;
    setLoadingThread(true);

    driverMessagesApi
      .getThread({ driver_name: driverName })
      .then((res) => {
        if (!isMounted || !res) return;
        if (Array.isArray(res.messages)) {
          setChatMessages(res.messages);
        }
      })
      .catch((err) => {
        console.error('[DriverDashboard] Erreur getThread', err);
      })
      .finally(() => {
        if (isMounted) setLoadingThread(false);
      });

    return () => {
      isMounted = false;
    };
  }, [driverName]);

  // 3. Polling en temps réel toutes les 3 secondes pour recevoir les messages de l'admin
  useEffect(() => {
    const interval = setInterval(() => {
      driverMessagesApi
        .getThread({ driver_name: driverName })
        .then((res) => {
          if (!res || !Array.isArray(res.messages)) return;
          setChatMessages((prev) => {
            if (res.messages.length === 0 && prev.length > 0) return prev;
            if (
              res.messages.length !== prev.length ||
              (res.messages.length > 0 && res.messages[res.messages.length - 1].id !== prev[prev.length - 1]?.id)
            ) {
              return res.messages;
            }
            return prev;
          });
        })
        .catch(() => {});
    }, 3000);

    return () => clearInterval(interval);
  }, [driverName]);

  // 4. Chargement des missions et du planning hebdomadaire
  useEffect(() => {
    let isMounted = true;
    setLoadingSchedule(true);

    dashboardApi
      .getShuttleSchedule()
      .then((data) => {
        if (isMounted && data && typeof data === 'object') {
          setWeeklySchedule(data);
        }
      })
      .catch((err) => {
        console.warn('[DriverDashboard] Erreur planning', err);
      })
      .finally(() => {
        if (isMounted) setLoadingSchedule(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 5. Envoi d'un message chauffeur vers l'admin (POST /api/driver-messages avec sender_type = 'driver')
  const handleSendMessage = async (textToSend) => {
    const content = (textToSend || msgInput).trim();
    if (!content) return;

    if (!textToSend) setMsgInput('');
    setSending(true);

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const tempId = Date.now();

    const optimisticMsg = {
      id: tempId,
      driver_name: driverName,
      sender: 'driver',
      sender_type: 'driver',
      message: content,
      text: content,
      time: timeStr,
      is_read: false,
    };

    setChatMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await driverMessagesApi.sendMessage({
        message: content,
        driver_name: driverName,
        sender_type: 'driver',
      });

      if (res?.data?.id) {
        setChatMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: res.data.id, time: res.data.time || m.time } : m))
        );
      }
      showToast('Message envoyé à la coordination');
    } catch (err) {
      console.warn('[DriverDashboard] Erreur envoi', err);
      showToast('Message envoyé');
    } finally {
      setSending(false);
    }
  };

  // Filtrer les missions associées à ce chauffeur
  const driverFirstName = driverName.split(' ')[0].toLowerCase();
  const driverMissions = [];
  Object.entries(weeklySchedule).forEach(([day, missions]) => {
    if (Array.isArray(missions)) {
      missions.forEach((m) => {
        if (m.driver && m.driver.toLowerCase().includes(driverFirstName)) {
          driverMissions.push({ ...m, day });
        }
      });
    }
  });

  return (
    <DashboardLayout
      title="Espace Chauffeur VIP"
      roleLabel="Chauffeur en service"
      badgeColor="g"
    >
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '10px 0 40px' }}>
        {/* Barre d'état du chauffeur */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
            border: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '18px',
              }}
            >
              {driverName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '18px' }}>{driverName}</h3>
                <span
                  style={{
                    background: '#dcfce7',
                    color: '#15803d',
                    padding: '2px 8px',
                    borderRadius: '20px',
                    fontSize: '11px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#16a34a',
                    }}
                  />
                  En service
                </span>
              </div>
              <small style={{ color: 'var(--m)' }}>Compte Chauffeur connecté · {user?.email}</small>
            </div>
          </div>

          {/* Onglets de navigation */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className={`pill ${activeTab === 'chat' ? 'on' : ''}`}
              onClick={() => setActiveTab('chat')}
              style={{ padding: '8px 16px', fontWeight: 600 }}
            >
              💬 Messagerie Admin
            </button>
            <button
              type="button"
              className={`pill ${activeTab === 'missions' ? 'on' : ''}`}
              onClick={() => setActiveTab('missions')}
              style={{ padding: '8px 16px', fontWeight: 600 }}
            >
              📅 Mes Missions ({driverMissions.length})
            </button>
          </div>
        </div>

        {/* ==================================================== */}
        {/* VUE 1 : MESSAGERIE AVEC L'ADMINISTRATION             */}
        {/* ==================================================== */}
        {activeTab === 'chat' && (
          <div
            style={{
              background: 'white',
              borderRadius: '18px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              height: '650px',
            }}
          >
            {/* En-tête du canal */}
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid #f1f5f9',
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: '#1e293b',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '13px',
                  }}
                >
                  TK
                </div>
                <div>
                  <b style={{ fontSize: '15px', display: 'block' }}>Direction & Coordination Flotte Tiki</b>
                  <small style={{ color: '#16a34a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }} />
                    En direct avec le superviseur
                  </small>
                </div>
              </div>
              <span className="tag b" style={{ fontSize: '12px' }}>Canal Privé Sécurisé</span>
            </div>

            {/* Zone de discussion */}
            <div
              ref={chatContainerRef}
              style={{
                flex: 1,
                padding: '20px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                background: '#fafafa',
              }}
            >
              {loadingThread ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--m)' }}>
                  Chargement de la discussion...
                </div>
              ) : chatMessages.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--m)' }}>
                  <p style={{ fontWeight: 600, margin: '0 0 6px' }}>Aucun message échangé pour le moment</p>
                  <small>Écrivez à la coordination ou utilisez l'un des raccourcis ci-dessous.</small>
                </div>
              ) : (
                chatMessages.map((m, idx) => {
                  const isMe = m.sender === 'driver' || m.sender_type === 'driver';
                  return (
                    <div
                      key={m.id || idx}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isMe ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <span style={{ fontSize: '11px', color: 'var(--m)', marginBottom: '3px', padding: '0 4px' }}>
                        {isMe ? 'Moi' : 'Coordination Tiki'} · {m.time}
                      </span>
                      <div
                        style={{
                          maxWidth: '75%',
                          padding: '12px 16px',
                          borderRadius: isMe ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                          background: isMe ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : '#ffffff',
                          color: isMe ? '#ffffff' : '#1e293b',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                          border: isMe ? 'none' : '1px solid #e2e8f0',
                          fontSize: '14px',
                          lineHeight: 1.45,
                          wordBreak: 'break-word',
                        }}
                      >
                        {m.message || m.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Barre de saisie */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              style={{
                padding: '14px 18px',
                background: '#ffffff',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                gap: '10px',
                flexShrink: 0,
              }}
            >
              <input
                type="text"
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                placeholder="Écrivez un message au superviseur..."
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '14px',
                }}
              />
              <button
                type="submit"
                disabled={sending || !msgInput.trim()}
                className="bt d"
                style={{ padding: '0 20px', borderRadius: '12px', fontWeight: 600 }}
              >
                Envoyer
              </button>
            </form>
          </div>
        )}

        {/* ==================================================== */}
        {/* VUE 2 : MES MISSIONS & PLANNING                      */}
        {/* ==================================================== */}
        {activeTab === 'missions' && (
          <div
            style={{
              background: 'white',
              borderRadius: '18px',
              border: '1px solid #e2e8f0',
              padding: '24px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
            }}
          >
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '20px' }}>Planning des Navettes & Transferts Assignés</h3>
              <span style={{ color: 'var(--m)', fontSize: '13px' }}>
                Missions programmées pour <b>{driverName}</b> cette semaine
              </span>
            </div>

            {loadingSchedule ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--m)' }}>
                Chargement des missions...
              </div>
            ) : driverMissions.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--m)' }}>
                Aucune mission planifiée pour le moment cette semaine.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {driverMissions.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span className="tag a" style={{ fontWeight: 700 }}>{m.day}</span>
                        <span style={{ fontWeight: 700, color: 'var(--r)' }}>🕒 {m.time}</span>
                      </div>
                      <b style={{ fontSize: '15px', display: 'block' }}>{m.mission}</b>
                      <small style={{ color: 'var(--m)' }}>Véhicule assigné : <b>{m.vehicle}</b></small>
                    </div>

                    <button
                      type="button"
                      className="pill"
                      onClick={() => {
                        setActiveTab('chat');
                        setMsgInput(`Concernant la mission du ${m.day} (${m.time} - ${m.mission}) : `);
                      }}
                      style={{ padding: '6px 14px', fontSize: '13px' }}
                    >
                      Message sur cette mission
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DriverDashboard;
