import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { DashboardLayout } from './DashboardLayout';
import { dashboardApi, messagesApi, reviewsApi, favoritesApi, bookingsApi } from '../../services';

/**
 * Formate proprement les dates d'arrivée et de départ (ex: "05 nov. 2026 - 10 nov. 2026")
 */
const formatBookingDates = (arrival, departure) => {
  if (!arrival && !departure) return '-';
  const options = { day: '2-digit', month: 'short', year: 'numeric' };
  if (arrival && !departure) {
    const start = new Date(arrival);
    return isNaN(start.getTime()) ? '-' : start.toLocaleDateString('fr-FR', options);
  }
  if (!arrival && departure) {
    const end = new Date(departure);
    return isNaN(end.getTime()) ? '-' : end.toLocaleDateString('fr-FR', options);
  }
  const start = new Date(arrival);
  const end = new Date(departure);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    if (!isNaN(start.getTime())) return start.toLocaleDateString('fr-FR', options);
    if (!isNaN(end.getTime())) return end.toLocaleDateString('fr-FR', options);
    return '-';
  }
  return `${start.toLocaleDateString('fr-FR', options)} - ${end.toLocaleDateString('fr-FR', options)}`;
};

/**
 * Dashboard Voyageur / User (user@tiki.ma)
 */
export const UserDashboard = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // État de chargement initial des données API
  const [isLoading, setIsLoading] = useState(true);

  // Onglet actif : 'trips' (Mes Séjours), 'favorites' (Mes Favoris), ou 'messages' (Messagerie Voyageur)
  const [activeTab, setActiveTab] = useState(() => {
    if (location.state?.tab === 'messages') return 'messages';
    if (location.state?.tab === 'favorites') return 'favorites';
    return 'trips';
  });

  // Favoris réels de la Wishlist connectés à MySQL
  const [favoritesList, setFavoritesList] = useState([]);
  const [favoriteProperties, setFavoriteProperties] = useState([]);
  const [favoriteCars, setFavoriteCars] = useState([]);
  const [isLoadingFavorites, setIsLoadingFavorites] = useState(false);
  const [favoritesFilter, setFavoritesFilter] = useState('all');

  const fetchFavorites = async () => {
    setIsLoadingFavorites(true);
    try {
      const data = await favoritesApi.getFavorites();
      if (data?.success) {
        setFavoritesList(data.favorites || []);
        setFavoriteProperties(data.properties || []);
        setFavoriteCars(data.cars || []);
      }
    } catch (err) {
      console.warn('[UserDashboard] Erreur chargement favoris:', err);
    } finally {
      setIsLoadingFavorites(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const handleRemoveFavorite = async (favItem, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      const payload = {};
      if (favItem.property_id) payload.property_id = favItem.property_id;
      if (favItem.car_id) payload.car_id = favItem.car_id;
      const res = await favoritesApi.toggleFavorite(payload);
      showToast(res?.message || 'Retiré de vos favoris');
      fetchFavorites();
    } catch (err) {
      console.error('[UserDashboard] Erreur suppression favori:', err);
    }
  };

  // Modales
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isConciergeModalOpen, setIsConciergeModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedBookingForReview, setSelectedBookingForReview] = useState(null);
  const [modalReviewRating, setModalReviewRating] = useState(5);
  const [modalReviewComment, setModalReviewComment] = useState('');
  const [isSubmittingModalReview, setIsSubmittingModalReview] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');

  // Formulaire Conciergerie
  const [conciergeService, setConciergeService] = useState('Transfert aéroport & Chauffeur');
  const [conciergeMsg, setConciergeMsg] = useState('');

  // Messagerie Voyageurs en direct (MySQL avec Cache Local anti-perte)
  // Messagerie Voyageurs en direct (100% MySQL tiki_ma)
  const [conversations, setConversations] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [msgInput, setMsgInput] = useState('');
  const chatMessagesRef = useRef(null);

  // Charger les conversations réelles du voyageur connecté
  const fetchConversations = async (selectId = null) => {
    setIsChatLoading(true);
    try {
      const res = await messagesApi.getConversations();
      let list = res?.conversations || (Array.isArray(res) ? res : []);

      if (selectId && !list.some((c) => c.id === selectId)) {
        const isCarPartner = Boolean(
          location.state?.carName ||
          location.state?.carId ||
          selectId === 13 ||
          (location.state?.recipientName && location.state.recipientName.includes('Auto'))
        );
        const newConv = {
          id: selectId,
          userId: selectId,
          host_id: selectId,
          name: location.state?.recipientName || (isCarPartner ? 'Prestige Auto Maroc' : 'Hôte Partenaire'),
          guest: location.state?.recipientName || (isCarPartner ? 'Prestige Auto Maroc' : 'Hôte Partenaire'),
          email: isCarPartner ? 'auto@tiki.ma' : 'hote@tiki.ma',
          role: isCarPartner ? 'auto' : 'host',
          avatar: isCarPartner ? 'PA' : 'HT',
          property: location.state?.carName || 'Location Auto',
          booking_id: location.state?.bookingId || null,
          car_id: location.state?.carId || null,
          chat: [],
          unread_count: 0,
        };
        list = [newConv, ...list];
      }

      if (list.length > 0) {
        const idToSelect = selectId || (activeChatId && list.some((c) => c.id === activeChatId) ? activeChatId : list[0].id);
        setActiveChatId(idToSelect);

        // Charger l'historique complet des messages pour la discussion active
        try {
          const detailRes = await messagesApi.getConversation(idToSelect);
          const fullChat = detailRes?.messages || (Array.isArray(detailRes) ? detailRes : []);
          const updatedList = list.map((c) =>
            c.id === idToSelect
              ? { ...c, unread_count: 0, chat: fullChat }
              : c
          );
          setConversations(updatedList);
          return;
        } catch (detailErr) {
          console.warn('[UserDashboard] Detail messages error', detailErr);
        }

        setConversations(list);
      } else {
        // Si aucune conversation historique, proposer un fil direct avec l'Hôte Tiki ou Conciergerie
        const defaultConv = {
          id: 3,
          userId: 3,
          host_id: 3,
          name: 'Conciergerie & Hôtes Tiki',
          guest: 'Conciergerie & Hôtes Tiki',
          email: 'support@tiki.ma',
          role: 'host',
          avatar: 'TK',
          property: 'Support & Réservations',
          booking_id: null,
          chat: [],
        };
        setConversations([defaultConv]);
        setActiveChatId(defaultConv.id);
      }
    } catch (err) {
      console.error('[UserDashboard] Error loading conversations', err);
      const defaultConv = {
        id: 3,
        userId: 3,
        host_id: 3,
        name: 'Conciergerie & Hôtes Tiki',
        guest: 'Conciergerie & Hôtes Tiki',
        email: 'support@tiki.ma',
        role: 'host',
        avatar: 'TK',
        property: 'Support & Réservations',
        booking_id: null,
        chat: [],
      };
      setConversations([defaultConv]);
      setActiveChatId(defaultConv.id);
    } finally {
      setIsChatLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (location.state?.tab === 'messages') {
      setActiveTab('messages');
      if (location.state?.recipientId) {
        fetchConversations(location.state.recipientId);
      }
    }
  }, [location.state]);

  // Polling automatique pour les messages voyageurs (toutes les 4s ou lors du focus)
  useEffect(() => {
    if (activeTab !== 'messages') return;

    fetchConversations();

    const interval = setInterval(() => {
      if (activeChatId) {
        messagesApi.getConversation(activeChatId).then((res) => {
          const msgs = res?.messages || (Array.isArray(res) ? res : []);
          if (msgs.length > 0) {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === activeChatId
                  ? { ...c, chat: msgs }
                  : c
              )
            );
          }
        }).catch(() => {});
      }
    }, 4000);

    const onFocus = () => {
      if (activeChatId) {
        messagesApi.getConversation(activeChatId).then((res) => {
          const msgs = res?.messages || (Array.isArray(res) ? res : []);
          if (msgs.length > 0) {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === activeChatId
                  ? { ...c, chat: msgs }
                  : c
              )
            );
          }
        }).catch(() => {});
      }
    };
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [activeTab, activeChatId]);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [activeChatId, conversations]);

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
      console.error('[UserDashboard] Error loading conversation', err);
    }
  };

  const handleSendMessage = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = msgInput.trim();
    const activeConversation = currentChat;
    if (!text || !activeConversation) return;

    // Résolution stricte et infaillible du destinataire
    let targetUserId = null;

    if (activeConversation.property_id || (!activeConversation.car_id && activeConversation.role === 'host') || (activeConversation.property && !activeConversation.is_car)) {
      targetUserId = activeConversation.host_id || activeConversation.user_id || activeConversation.id || 12;
      // Sécurité absolue : si le logement est Dar Moucha ou un bien immo, l'ID est 12 (Youssef Benkirane)
      if (Number(targetUserId) === 13 || !targetUserId) {
        targetUserId = 12;
      }
    } else if (activeConversation.role === 'auto' || activeConversation.email === 'auto@tiki.ma' || activeConversation.is_car || activeConversation.car_id) {
      targetUserId = 13;
    } else {
      targetUserId = activeConversation.id || activeConversation.userId || activeConversation.host_id || 12;
    }

    const targetBookingId =
      activeConversation.booking_id ||
      activeConversation.bookingId ||
      null;

    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      sender_id: 'me',
      receiver_id: targetUserId,
      is_me: true,
      sender: 'host',
      text: text,
      content: text,
      message: text,
      time: 'À l’instant',
      created_at: new Date().toISOString(),
      is_read: false,
    };

    // Ajoute immédiatement le nouveau message dans la vue active et vide le champ de saisie
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              chat: [...(c.chat || []), optimisticMsg],
              last_message: { id: tempId, text, content: text, time: 'À l’instant' },
            }
          : c
      )
    );
    setMsgInput('');
    setIsSendingMessage(true);

    try {
      const payload = {
        message: text,
        content: text,
        receiver_id: targetUserId,
        booking_id: targetBookingId,
        property_id: activeConversation.property_id || null,
      };

      const res = await messagesApi.sendMessage(payload);
      const savedMsg = res?.data || (typeof res?.message === 'object' ? res.message : null);
      const finalText = savedMsg?.text || savedMsg?.content || savedMsg?.message || text;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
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
                        sender: 'guest',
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
      showToast('Message envoyé avec succès !');

      // Scroll automatique vers le bas de la discussion
      setTimeout(() => {
        if (chatMessagesRef.current) {
          chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
        }
      }, 50);
    } catch (err) {
      console.error("Erreur lors de l'envoi du message :", err?.response?.data || err);
      showToast(err.message || "Impossible d'envoyer le message. Vérifiez les logs console.", 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleSendChatMessage = handleSendMessage;

  const handleOpenChatWithBooking = (bookingItem) => {
    setActiveTab('messages');
    const isCar = Boolean(bookingItem.car_id || bookingItem.is_car || bookingItem.car_name);
    const targetHostId = isCar ? 13 : (bookingItem.host_id || bookingItem.property?.user_id || 12);
    const hostName = isCar ? 'Prestige Auto Maroc' : (bookingItem.property?.host?.name || 'Youssef Benkirane (Hôte Tiki)');
    const hostRole = isCar ? 'auto' : 'host';
    const hostAvatar = isCar ? 'PA' : 'YB';

    const existing = conversations.find((c) => c.id === targetHostId || c.booking_id === (bookingItem.booking_id || bookingItem.id));
    if (existing) {
      handleSelectConversation(existing.id);
    } else {
      const newConv = {
        id: targetHostId,
        userId: targetHostId,
        host_id: targetHostId,
        name: hostName,
        guest: hostName,
        email: isCar ? 'auto@tiki.ma' : 'hote@tiki.ma',
        role: hostRole,
        avatar: hostAvatar,
        property: bookingItem.title,
        booking_id: bookingItem.booking_id || bookingItem.id,
        property_id: isCar ? null : bookingItem.property_id,
        car_id: isCar ? (bookingItem.car_id || 1) : null,
        chat: [],
      };
      setConversations((prev) => [newConv, ...prev.filter((c) => c.id !== targetHostId)]);
      setActiveChatId(targetHostId);
    }
  };

  // Statistiques en direct (strictement isolées pour l'utilisateur connecté via MySQL)
  const [stats, setStats] = useState({
    upcoming_stays: 0,
    car_rentals: 0,
    fidelity_points: 0,
    unread_messages: 0,
    active_location: '',
    car_model: '',
    statusLabel: '',
  });

  // Historique des réservations du voyageur (strictement personnel)
  const [reservationsList, setReservationsList] = useState([]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    dashboardApi
      .getTravelerDashboard()
      .then((data) => {
        if (!isMounted || !data) return;

        const s = data.stats || {};
        const upcomingStays = s.upcoming_stays ?? data.activeBookings ?? 0;
        const carRentals = s.car_rentals ?? data.carRentals ?? 0;
        const fidelityPoints = s.fidelity_points ?? data.tikiPoints ?? 0;
        const unreadMessages = s.unread_messages ?? 0;
        const activeLocation = s.active_location || data.activeLocations || '';
        const carModel = s.car_model || data.carModel || '';

        setStats({
          upcoming_stays: upcomingStays,
          car_rentals: carRentals,
          fidelity_points: fidelityPoints,
          unread_messages: unreadMessages,
          active_location: activeLocation,
          car_model: carModel,
          statusLabel: fidelityPoints >= 300 ? 'Statut Gold' : 'Statut Silver',
        });

        // Réservations strictement issues de MySQL pour CE voyageur
        const rawBookings = Array.isArray(data.recent_bookings)
          ? data.recent_bookings
          : (Array.isArray(data.bookings) ? data.bookings : []);

        const now = new Date();
        const formatted = rawBookings.map((b) => {
          const arrival = b.arrival_date || b.check_in || b.start_date || b.arrivalDate;
          const departure = b.departure_date || b.check_out || b.end_date || b.departureDate;
          const depDate = departure ? new Date(departure) : null;
          const isPast = depDate && !isNaN(depDate.getTime()) ? depDate < now : false;
          const details = typeof b.pricing_details === 'object' && b.pricing_details !== null ? b.pricing_details : {};

          const rawStatus = b.status || 'pending_host';
          let statusLabel = 'En attente hôte';
          let tagColor = 'a';
          if (rawStatus === 'confirmed') {
            statusLabel = 'Confirmé';
            tagColor = 'g';
          } else if (rawStatus === 'accepted_payment_pending') {
            statusLabel = 'Accepté — Payer acompte';
            tagColor = 'p';
          } else if (rawStatus === 'pending_host') {
            statusLabel = 'En attente hôte';
            tagColor = 'a';
          } else if (rawStatus === 'completed') {
            statusLabel = 'Terminé';
            tagColor = 'b';
          } else if (rawStatus === 'rejected') {
            statusLabel = 'Refusé';
            tagColor = 'r';
          } else if (rawStatus === 'expired') {
            statusLabel = 'Expiré';
            tagColor = 'r';
          } else if (rawStatus === 'cancelled') {
            statusLabel = 'Annulé';
            tagColor = 'r';
          } else if (rawStatus === 'disputed') {
            statusLabel = 'En litige';
            tagColor = 'r';
          }

          return {
            id: b.reference || b.booking_reference || `TK-${b.id}`,
            reference: b.reference || b.booking_reference || `TK-${b.id}`,
            title:
              (b.car_id ? (b.car_name || (b.car ? `${b.car.brand} ${b.car.model}` : null) || 'Véhicule de location') : null) ||
              b.property_name ||
              (b.property ? b.property.name || b.property.title : null) ||
              b.car_name ||
              (b.car ? `${b.car.brand} ${b.car.model}` : null) ||
              'Séjour Tiki',
            city: b.pickup_location || details.city || (b.property ? b.property.city : null) || b.city || 'Maroc',
            arrival_date: arrival,
            departure_date: departure,
            check_in: arrival,
            check_out: departure,
            start_date: arrival,
            end_date: departure,
            dates: formatBookingDates(arrival, departure),
            amount: `${Number(b.total_price || 0).toLocaleString('fr-FR')} MAD`,
            total_price: Number(b.total_price || 0),
            deposit_amount: Number(b.deposit_amount || Math.round((b.total_price || 0) * 0.3)),
            balance_amount: Number(b.balance_amount || Math.round((b.total_price || 0) * 0.7)),
            booking_id: b.id,
            property_id: b.property_id || (b.property ? b.property.id : null),
            car_id: b.car_id || (b.car ? b.car.id : null),
            is_car: Boolean(b.car_id || b.car),
            host_id: (b.car_id || b.car) ? 13 : (b.property?.user_id || 12),
            status: statusLabel,
            raw_status: rawStatus,
            type: isPast || rawStatus === 'completed' ? 'past' : 'upcoming',
            tag: tagColor,
          };
        });

        setReservationsList(formatted);
      })
      .catch((err) => {
        console.warn('[UserDashboard] getTravelerDashboard API fallback', err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [location.key]);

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

  // Validation du paiement de l'acompte (Workflow V1.1)
  const handlePayDeposit = async (res) => {
    try {
      showToast('Validation du paiement acompte via CMI...');
      const targetRef = res.reference || res.id || res.booking_id;
      await bookingsApi.pay(targetRef);
      showToast('Paiement CMI validé avec succès ! Statut : Confirmé (Calendrier verrouillé)');
      setReservationsList((prev) =>
        prev.map((r) =>
          r.id === res.id
            ? { ...r, raw_status: 'confirmed', status: 'Confirmé', tag: 'g' }
            : r
        )
      );
    } catch (err) {
      console.error('[UserDashboard] Erreur paiement:', err);
      showToast(err?.response?.data?.message || 'Erreur lors du paiement CMI');
    }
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

  // Ouvrir la modale de notation pour un séjour ou véhicule passé
  const handleOpenReviewModal = (res) => {
    setSelectedBookingForReview(res);
    setModalReviewRating(5);
    setModalReviewComment('');
    setIsReviewModalOpen(true);
  };

  // Soumettre l'avis vérifié depuis TravelerDashboard
  const handleModalSubmitReview = async (e) => {
    e.preventDefault();
    if (!modalReviewComment.trim()) {
      showToast('Veuillez saisir votre commentaire.');
      return;
    }
    setIsSubmittingModalReview(true);
    try {
      const payload = {
        rating: modalReviewRating,
        comment: modalReviewComment.trim(),
      };
      if (selectedBookingForReview?.property_id) {
        payload.property_id = selectedBookingForReview.property_id;
      }
      if (selectedBookingForReview?.car_id) {
        payload.car_id = selectedBookingForReview.car_id;
      }

      await reviewsApi.createReview(payload);
      showToast('Votre avis vérifié a été publié avec succès !');
      setIsReviewModalOpen(false);
      setSelectedBookingForReview(null);
      setModalReviewComment('');
      setModalReviewRating(5);
    } catch (err) {
      console.error('[UserDashboard] Erreur dépôt avis:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Erreur lors de la publication de votre avis.';
      showToast(errMsg);
    } finally {
      setIsSubmittingModalReview(false);
    }
  };

  const currentChat = conversations.find((c) => c.id === activeChatId) || (conversations.length > 0 ? conversations[0] : null);
  const unreadMessagesCount = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  return (
    <DashboardLayout title="Espace Voyageur" roleLabel="Voyageur" badgeColor="b">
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
          className={`pill ${activeTab === 'favorites' ? 'on' : ''}`}
          onClick={() => {
            setActiveTab('favorites');
            fetchFavorites();
          }}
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
          ❤️ Mes Favoris
          {favoritesList.length > 0 && (
            <span
              className="tag"
              style={{
                fontSize: '11px',
                padding: '1px 7px',
                borderRadius: '10px',
                background: '#fee2e2',
                color: '#e11d48',
                fontWeight: 700,
              }}
            >
              {favoritesList.length}
            </span>
          )}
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
          {/* Statistiques rapides avec Skeletons anti-flicker */}
          <div className="mt" style={{ marginBottom: '28px' }}>
            {/* Carte 1 : Séjours à venir */}
            <div className="card">
              <Icon name="cal" />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '60px', margin: '4px 0 8px', background: '#e2e8f0', borderRadius: '6px' }} />
              ) : (
                <b>{stats.upcoming_stays ?? 0}</b>
              )}
              <span>Séjours à venir</span>
              <br />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '110px', margin: '4px 0 0', background: '#e2e8f0', borderRadius: '4px' }} />
              ) : (
                <i className="pos">{stats.active_location || ((stats.upcoming_stays ?? 0) > 0 ? 'Séjours confirmés' : 'Aucun séjour en cours')}</i>
              )}
            </div>

            {/* Carte 2 : Location véhicule */}
            <div className="card">
              <Icon name="car" />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '60px', margin: '4px 0 8px', background: '#e2e8f0', borderRadius: '6px' }} />
              ) : (
                <b>{stats.car_rentals ?? 0}</b>
              )}
              <span>Location véhicule</span>
              <br />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '110px', margin: '4px 0 0', background: '#e2e8f0', borderRadius: '4px' }} />
              ) : (
                <i className="pos">{stats.car_model || ((stats.car_rentals ?? 0) > 0 ? 'Véhicule actif' : 'Aucune location')}</i>
              )}
            </div>

            {/* Carte 3 : Tiki Points Fidélité */}
            <div className="card">
              <Icon name="star" />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '60px', margin: '4px 0 8px', background: '#e2e8f0', borderRadius: '6px' }} />
              ) : (
                <b>{stats.fidelity_points ?? 0}</b>
              )}
              <span>Tiki Points Fidélité</span>
              <br />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '80px', margin: '4px 0 0', background: '#e2e8f0', borderRadius: '4px' }} />
              ) : (
                <i className="pos">{stats.statusLabel || ((stats.fidelity_points ?? 0) >= 300 ? 'Statut Gold' : 'Statut Silver')}</i>
              )}
            </div>

            {/* Carte 4 : Messagerie hôtes */}
            <div
              className="card"
              onClick={() => setActiveTab('messages')}
              style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
              title="Ouvrir vos échanges avec vos hôtes"
            >
              <Icon name="chat" />
              {isLoading ? (
                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '60px', margin: '4px 0 8px', background: '#e2e8f0', borderRadius: '6px' }} />
              ) : (
                <b>
                  {(stats.unread_messages > 0 || unreadMessagesCount > 0)
                    ? `${Math.max(stats.unread_messages, unreadMessagesCount)} non lu(s)`
                    : (conversations.length > 0 ? `${conversations.length} discussion(s)` : '0')}
                </b>
              )}
              <span>{(stats.unread_messages > 0 || unreadMessagesCount > 0) ? 'Message(s) non lu(s)' : 'Messagerie hôtes'}</span>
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
                  Historique ({reservationsList.length})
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
                    {isLoading ? (
                      [1, 2, 3, 4].map((idx) => (
                        <tr key={`skel-user-res-${idx}`}>
                          <td>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '16px', width: '130px', background: '#e2e8f0', borderRadius: '4px' }} />
                          </td>
                          <td>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '16px', width: '150px', background: '#e2e8f0', borderRadius: '4px' }} />
                          </td>
                          <td>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '16px', width: '75px', background: '#e2e8f0', borderRadius: '4px' }} />
                          </td>
                          <td>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '22px', width: '70px', background: '#e2e8f0', borderRadius: '12px' }} />
                          </td>
                          <td>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '26px', width: '80px', background: '#e2e8f0', borderRadius: '14px' }} />
                          </td>
                        </tr>
                      ))
                    ) : reservationsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--m)' }}>
                          Aucune réservation pour le moment.
                        </td>
                      </tr>
                    ) : (
                      reservationsList.slice(0, 5).map((res) => (
                        <tr key={res.id}>
                          <td>
                            <b style={{ color: 'var(--t)', display: 'block' }}>{res.title}</b>
                            <span style={{ fontSize: '11px', color: 'var(--m)' }}>#{res.id} {res.city ? `· ${res.city}` : ''}</span>
                          </td>
                          <td>
                            {formatBookingDates(
                              res.arrival_date || res.check_in || res.start_date,
                              res.departure_date || res.check_out || res.end_date
                            )}
                          </td>
                          <td style={{ fontWeight: 600 }}>{res.amount}</td>
                          <td><span className={`tag ${res.tag || 'g'}`}>{res.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {res.raw_status === 'accepted_payment_pending' && (
                                <button
                                  type="button"
                                  className="pill"
                                  onClick={() => handlePayDeposit(res)}
                                  style={{ background: '#10b981', color: '#fff', fontSize: '11px', padding: '3px 8px', cursor: 'pointer', border: 'none', fontWeight: 700 }}
                                  title="Payer l'acompte de 30% pour bloquer définitivement le calendrier"
                                >
                                  💳 Payer acompte ({res.deposit_amount} MAD)
                                </button>
                              )}
                              <button
                                type="button"
                                className="pill"
                                onClick={() => handleOpenReviewModal(res)}
                                style={{ background: '#f59e0b', color: '#fff', fontSize: '11px', padding: '3px 8px', cursor: 'pointer', border: 'none', fontWeight: 600 }}
                                title="Laisser un avis vérifié"
                              >
                                ★ Avis
                              </button>
                              <a
                                href={`http://127.0.0.1:8000/api/bookings/${res.reference || res.id}/contract`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="pill"
                                style={{ background: '#0f172a', color: '#fff', fontSize: '11px', padding: '3px 8px', cursor: 'pointer', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}
                                title="Télécharger le contrat et bon de réservation officiel (Format A4)"
                              >
                                📄 Contrat A4
                              </a>
                              <button
                                type="button"
                                className="pill"
                                onClick={() => handleOpenChatWithBooking(res)}
                                style={{ background: '#1353ef', color: '#fff', fontSize: '11px', padding: '3px 8px', cursor: 'pointer' }}
                                title="Discuter avec l'hôte"
                              >
                                💬 Message
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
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
                  onClick={() => {
                    setActiveTab('favorites');
                    fetchFavorites();
                  }}
                  style={{ cursor: 'pointer', textAlign: 'center' }}
                >
                  ❤️ Consulter ma Wishlist ({favoritesList.length})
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
      {/* 2. ONGLET: MES FAVORIS & WISHLIST (favorites)        */}
      {/* ==================================================== */}
      {activeTab === 'favorites' && (
        <div style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bar" style={{ marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '22px', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#e11d48' }}>❤️</span> Mes Favoris & Wishlist
              </h2>
              <span style={{ color: 'var(--m)' }}>
                Retrouvez vos hébergements d'exception et véhicules coups de cœur enregistrés
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`pill ${favoritesFilter === 'all' ? 'on' : ''}`}
                onClick={() => setFavoritesFilter('all')}
                style={{ cursor: 'pointer', fontSize: '12.5px' }}
              >
                Tous ({favoritesList.length})
              </button>
              <button
                type="button"
                className={`pill ${favoritesFilter === 'properties' ? 'on' : ''}`}
                onClick={() => setFavoritesFilter('properties')}
                style={{ cursor: 'pointer', fontSize: '12.5px' }}
              >
                🏠 Logements ({favoriteProperties.length})
              </button>
              <button
                type="button"
                className={`pill ${favoritesFilter === 'cars' ? 'on' : ''}`}
                onClick={() => setFavoritesFilter('cars')}
                style={{ cursor: 'pointer', fontSize: '12.5px' }}
              >
                🚗 Voitures ({favoriteCars.length})
              </button>
            </div>
          </div>

          {isLoadingFavorites ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
              {[1, 2, 3].map((n) => (
                <div key={`skel-fav-${n}`} className="card animate-pulse" style={{ padding: '0', overflow: 'hidden' }}>
                  <div style={{ height: '180px', background: '#e2e8f0' }} />
                  <div style={{ padding: '16px' }}>
                    <div style={{ height: '18px', width: '70%', background: '#e2e8f0', borderRadius: '4px', marginBottom: '8px' }} />
                    <div style={{ height: '14px', width: '50%', background: '#e2e8f0', borderRadius: '4px', marginBottom: '12px' }} />
                    <div style={{ height: '24px', width: '40%', background: '#e2e8f0', borderRadius: '4px' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : favoritesList.length === 0 ? (
            <div
              className="card"
              style={{
                textAlign: 'center',
                padding: '48px 24px',
                borderRadius: '16px',
                border: '1px dashed #cbd5e1',
                background: '#fafafa',
              }}
            >
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>🤍</div>
              <h3 style={{ fontSize: '18px', margin: '0 0 8px' }}>Votre liste de favoris est vide</h3>
              <p style={{ color: 'var(--m)', maxWidth: '440px', margin: '0 auto 20px', fontSize: '14px' }}>
                Enregistrez vos logements d'exception ou vos véhicules favoris en cliquant sur l'icône cœur pour les retrouver ici à tout moment.
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="bt"
                  onClick={() => navigate('/search')}
                  style={{ padding: '9px 20px', fontSize: '13.5px' }}
                >
                  🏠 Découvrir les logements
                </button>
                <button
                  type="button"
                  className="bt o"
                  onClick={() => navigate('/cars')}
                  style={{ padding: '9px 20px', fontSize: '13.5px' }}
                >
                  🚗 Explorer les véhicules
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
              {/* SECTION 1: LOGEMENTS FAVORIS */}
              {(favoritesFilter === 'all' || favoritesFilter === 'properties') && favoriteProperties.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '16px', margin: '0 0 14px', color: '#1e293b' }}>
                    🏠 Logements enregistrés ({favoriteProperties.length})
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {favoriteProperties.map((prop) => {
                      const image = (Array.isArray(prop.images) && prop.images[0]) ||
                        (typeof prop.images === 'string' ? prop.images.split(' ')[0] : null) ||
                        prop.image ||
                        'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80';
                      const price = prop.price_per_night ?? prop.price ?? 0;
                      const rating = prop.rating ? Number(prop.rating).toFixed(1) : '4.8';
                      const reviewsCount = prop.reviewsCount ?? (prop.reviews ? prop.reviews.length : 0);

                      return (
                        <div
                          key={`fav-prop-${prop.id}`}
                          className="card"
                          style={{
                            padding: 0,
                            overflow: 'hidden',
                            borderRadius: '14px',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                          }}
                        >
                          <div style={{ position: 'relative', height: '170px', overflow: 'hidden' }}>
                            <img
                              src={image}
                              alt={prop.title || prop.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <span
                              style={{
                                position: 'absolute',
                                top: '10px',
                                left: '10px',
                                background: 'rgba(255,255,255,0.92)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                              }}
                            >
                              {prop.type || 'Logement'} · {prop.city || 'Maroc'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleRemoveFavorite({ property_id: prop.id }, e)}
                              style={{
                                position: 'absolute',
                                top: '10px',
                                right: '10px',
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                background: 'rgba(255,255,255,0.9)',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '16px',
                                color: '#e11d48',
                              }}
                              title="Retirer des favoris"
                            >
                              ♥
                            </button>
                          </div>
                          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                            <b style={{ fontSize: '15px', color: '#0f172a', marginBottom: '6px', lineHeight: 1.3 }}>
                              {prop.title || prop.name}
                            </b>
                            <div style={{ fontSize: '12.5px', color: 'var(--m)', marginBottom: '12px' }}>
                              ★ {rating} ({reviewsCount} avis) {prop.bedrooms ? `· ${prop.bedrooms} ch.` : ''} {prop.guests ? `· ${prop.guests} voy.` : ''}
                            </div>
                            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <div>
                                <b style={{ fontSize: '16px', color: 'var(--primary, #059669)' }}>{Number(price).toLocaleString('fr-FR')} MAD</b>
                                <span style={{ fontSize: '12px', color: 'var(--m)' }}> / nuit</span>
                              </div>
                              <button
                                type="button"
                                className="bt"
                                onClick={() => navigate(`/property/${prop.id}`)}
                                style={{ padding: '6px 14px', fontSize: '12px' }}
                              >
                                Voir
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SECTION 2: VOITURES FAVORITES */}
              {(favoritesFilter === 'all' || favoritesFilter === 'cars') && favoriteCars.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '16px', margin: '0 0 14px', color: '#1e293b' }}>
                    🚗 Véhicules enregistrés ({favoriteCars.length})
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {favoriteCars.map((car) => {
                      const image = (Array.isArray(car.images) && car.images[0]) ||
                        (Array.isArray(car.photos) && (typeof car.photos[0] === 'string' ? car.photos[0] : car.photos[0]?.url)) ||
                        car.photo ||
                        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80';
                      const carName = car.name || `${car.brand} ${car.model}`;
                      const price = car.price_per_day ?? car.pricePerDay ?? 350;
                      const rating = car.rating ? Number(car.rating).toFixed(1) : '4.9';
                      const reviewsCount = car.reviewsCount ?? (car.reviews ? car.reviews.length : 0);

                      return (
                        <div
                          key={`fav-car-${car.id}`}
                          className="card"
                          style={{
                            padding: 0,
                            overflow: 'hidden',
                            borderRadius: '14px',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                          }}
                        >
                          <div style={{ position: 'relative', height: '170px', overflow: 'hidden' }}>
                            <img
                              src={image}
                              alt={carName}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <span
                              style={{
                                position: 'absolute',
                                top: '10px',
                                left: '10px',
                                background: 'rgba(255,255,255,0.92)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                              }}
                            >
                              Véhicule · {car.transmission || 'Automatique'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleRemoveFavorite({ car_id: car.id }, e)}
                              style={{
                                position: 'absolute',
                                top: '10px',
                                right: '10px',
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                background: 'rgba(255,255,255,0.9)',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '16px',
                                color: '#e11d48',
                              }}
                              title="Retirer des favoris"
                            >
                              ♥
                            </button>
                          </div>
                          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                            <b style={{ fontSize: '15px', color: '#0f172a', marginBottom: '6px', lineHeight: 1.3 }}>
                              {carName}
                            </b>
                            <div style={{ fontSize: '12.5px', color: 'var(--m)', marginBottom: '12px' }}>
                              ★ {rating} ({reviewsCount} avis) · {car.seats || 5} places · {car.fuel || car.fuel_type || 'Diesel'}
                            </div>
                            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <div>
                                <b style={{ fontSize: '16px', color: 'var(--primary, #059669)' }}>{Number(price).toLocaleString('fr-FR')} MAD</b>
                                <span style={{ fontSize: '12px', color: 'var(--m)' }}> / jour</span>
                              </div>
                              <button
                                type="button"
                                className="bt"
                                onClick={() => navigate(`/car/${car.id}`)}
                                style={{ padding: '6px 14px', fontSize: '12px' }}
                              >
                                Voir
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* 3. ONGLET: MESSAGERIE VOYAGEUR (messages)            */}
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
                          <div className="dash-chat-property">{conv.property}</div>
                          <p className="dash-chat-item-last">{lastMsg?.text || lastMsg?.content || ''}</p>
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
                        placeholder={`Écrire à ${currentChat.guest}...`}
                        value={msgInput}
                        onChange={(e) => setMsgInput(e.target.value)}
                        disabled={isSendingMessage}
                      />
                      <button
                        type="submit"
                        className="dash-chat-send-btn"
                        onClick={handleSendChatMessage}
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
                Toutes ({reservationsList.length})
              </button>
              <button
                type="button"
                className={`pill ${historyFilter === 'upcoming' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('upcoming')}
              >
                À venir ({reservationsList.filter((r) => r.type === 'upcoming').length})
              </button>
              <button
                type="button"
                className={`pill ${historyFilter === 'past' ? 'on' : ''}`}
                onClick={() => setHistoryFilter('past')}
              >
                Passées ({reservationsList.filter((r) => r.type === 'past').length})
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              {filteredHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                  Aucune réservation pour le moment.
                </div>
              ) : (
                filteredHistory.map((res) => (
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
                      <small style={{ color: 'var(--m)' }}>
                        Dates : {formatBookingDates(
                          res.arrival_date || res.check_in || res.start_date,
                          res.departure_date || res.check_out || res.end_date
                        )}
                      </small>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <b style={{ fontSize: '14.5px', color: 'var(--t)' }}>{res.amount}</b>
                      <span className={`tag ${res.tag}`}>{res.status}</span>
                      <button
                        type="button"
                        className="pill"
                        onClick={() => handleOpenReviewModal(res)}
                        style={{ fontSize: '12px', background: '#f59e0b', color: '#ffffff', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                        title="Partager votre avis d'expérience"
                      >
                        ★ Laisser un avis
                      </button>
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
                ))
              )}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="bt d" onClick={() => setIsHistoryModalOpen(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Notation & Dépôt d'Avis Voyageur */}
      {isReviewModalOpen && selectedBookingForReview && (
        <div className="dash-modal-overlay" onClick={() => setIsReviewModalOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Laisser un avis vérifié</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  {selectedBookingForReview.title} (#{selectedBookingForReview.id})
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsReviewModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1, cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleModalSubmitReview}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, marginBottom: '6px' }}>
                  Votre note globale :
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setModalReviewRating(star)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '28px',
                        color: star <= modalReviewRating ? '#f59e0b' : '#cbd5e1',
                        padding: '0 2px',
                        lineHeight: 1,
                      }}
                      title={`${star} étoile${star > 1 ? 's' : ''}`}
                    >
                      ★
                    </button>
                  ))}
                  <b style={{ marginLeft: '10px', fontSize: '15px', color: '#f59e0b' }}>
                    {modalReviewRating} / 5
                  </b>
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13.5px', fontWeight: 600, marginBottom: '6px' }}>
                  Votre commentaire :
                </label>
                <textarea
                  className="in"
                  rows="4"
                  placeholder="Partagez vos impressions sur votre séjour ou votre véhicule (propreté, confort, accueil, respect des prestations)..."
                  value={modalReviewComment}
                  onChange={(e) => setModalReviewComment(e.target.value)}
                  style={{ width: '100%', resize: 'vertical', borderRadius: '8px', padding: '10px' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="bt d"
                  onClick={() => setIsReviewModalOpen(false)}
                  disabled={isSubmittingModalReview}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="bt"
                  disabled={isSubmittingModalReview}
                  style={{ minWidth: '140px' }}
                >
                  {isSubmittingModalReview ? 'Publication...' : 'Publier mon avis'}
                </button>
              </div>
            </form>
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

export const TravelerDashboard = UserDashboard;
export default UserDashboard;
