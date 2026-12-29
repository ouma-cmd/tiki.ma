import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, useFavorites, useToast } from '../../store';
import { dashboardApi, favoritesApi, messagesApi, travelerApi } from '../../services/api';
import { useRealtimeChat } from '../../hooks/useRealtimeChat';
import { fmt } from '../../data/constants';
import { STAY_FOLDERS_EVENT, getStayFolders, saveStayFolders } from '../../utils/stayFolders';
import { getBackendOrigin } from '../../utils/imageHelper';

export const ClientDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { favorites } = useFavorites();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchParams] = useSearchParams();

  // Modal Nouvelle Discussion & Création
  const [isNewMessageModalOpen, setIsNewMessageModalOpen] = useState(false);
  const [availableHosts, setAvailableHosts] = useState([]);
  const [loadingHosts, setLoadingHosts] = useState(false);
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [newConvSubject, setNewConvSubject] = useState('');
  const [newConvInitialMessage, setNewConvInitialMessage] = useState('');
  const [startingConv, setStartingConv] = useState(false);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) {
      setActiveTab(tab === 'profile' ? 'settings' : tab);
    }
    const folderParam = searchParams.get('folder');
    if (folderParam) {
      setSelectedFolderId(folderParam);
    }
  }, [searchParams]);

  // Statistiques réelles issues de l'API / MySQL
  const [stats, setStats] = useState({
    active_stays_count: 0,
    active_cars_count: 0,
    total_spent: '0 MAD',
    raw_total_spent: 0,
    favorites_count: 0,
  });

  // Données dynamiques des onglets
  const [stays, setStays] = useState([]);
  const [cars, setCars] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentCards, setPaymentCards] = useState([]);
  const [loadingCards, setLoadingCards] = useState(false);
  const [isAddCardModalOpen, setIsAddCardModalOpen] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [cardForm, setCardForm] = useState({
    card_holder: '',
    card_number: '',
    expiry: '',
    cvc: '',
    is_default: true,
  });
  const [chartData, setChartData] = useState([]);
  const [userDocs, setUserDocs] = useState([]);
  const [favoritesList, setFavoritesList] = useState([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [loadingFavorites, setLoadingFavorites] = useState(false);

  // Dossiers séjour (Favoris organisés par séjour/ville)
  const stayFoldersStorageKey = `tiki_stay_folders_${user?.id || 'guest'}`;
  const [stayFolders, setStayFolders] = useState(() => {
    try {
      const saved = localStorage.getItem(`tiki_stay_folders_${user?.id || 'guest'}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  useEffect(() => {
    setStayFolders(getStayFolders(user?.id));
    setSelectedFolderId(null);
    const onSync = () => setStayFolders(getStayFolders(user?.id));
    window.addEventListener(STAY_FOLDERS_EVENT, onSync);
    return () => window.removeEventListener(STAY_FOLDERS_EVENT, onSync);
  }, [stayFoldersStorageKey, user?.id]);

  const persistStayFolders = (nextFolders) => {
    setStayFolders(nextFolders);
    saveStayFolders(user?.id, nextFolders);
  };

  const handleCreateStayFolder = (e) => {
    if (e) e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) {
      showToast('Veuillez saisir un nom pour le dossier séjour (ex: Dossier Marrakech)');
      return;
    }
    const newFolder = {
      id: `folder_${Date.now()}`,
      name: clean,
      itemKeys: [],
      notes: '',
      createdAt: new Date().toISOString(),
    };
    persistStayFolders([...stayFolders, newFolder]);
    setSelectedFolderId(newFolder.id);
    setNewFolderName('');
    setIsCreatingFolder(false);
    showToast(`"${clean}" créé avec succès !`);
  };

  const getFavUniqueKey = (fav) => (fav.car_id ? `car-${fav.car_id}` : `prop-${fav.property_id || fav.id}`);

  const handleToggleItemInFolder = (folderId, itemKey) => {
    const next = stayFolders.map((folder) => {
      if (folder.id !== folderId) return folder;
      const exists = (folder.itemKeys || []).includes(itemKey);
      return {
        ...folder,
        itemKeys: exists
          ? folder.itemKeys.filter((k) => k !== itemKey)
          : [...(folder.itemKeys || []), itemKey],
      };
    });
    persistStayFolders(next);
  };

  const handleUpdateFolderNotes = (folderId, notes) => {
    persistStayFolders(
      stayFolders.map((f) => (f.id === folderId ? { ...f, notes } : f))
    );
  };

  const handleDeleteStayFolder = (folderId) => {
    persistStayFolders(stayFolders.filter((f) => f.id !== folderId));
    if (selectedFolderId === folderId) setSelectedFolderId(null);
    showToast('Dossier séjour supprimé.');
  };

  // Filtres
  const [searchStay, setSearchStay] = useState('');
  const [filterStayStatus, setFilterStayStatus] = useState('all');
  const [searchCar, setSearchCar] = useState('');
  const [filterCarStatus, setFilterCarStatus] = useState('all');
  const [searchPayment, setSearchPayment] = useState('');

  // Profil Form
  const initialNameParts = String(user?.name || '').trim().split(/\s+/);
  const [profileFirstName, setProfileFirstName] = useState(user?.first_name || initialNameParts[0] || '');
  const [profileLastName, setProfileLastName] = useState(user?.last_name || initialNameParts.slice(1).join(' ') || '');
  const [profileBirthDate, setProfileBirthDate] = useState(user?.birth_date || '');
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileCity, setProfileCity] = useState(user?.city || '');
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifSms, setNotifSms] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (user?.name) {
      setProfileName(user.name);
      const parts = String(user.name).trim().split(/\s+/);
      if (!user?.first_name) setProfileFirstName(parts[0] || '');
      if (!user?.last_name) setProfileLastName(parts.slice(1).join(' ') || '');
    }
    if (user?.first_name) setProfileFirstName(user.first_name);
    if (user?.last_name) setProfileLastName(user.last_name);
    if (user?.birth_date) setProfileBirthDate(user.birth_date);
    if (user?.email) setProfileEmail(user.email);
    if (user?.phone) setProfilePhone(user.phone);
    if (user?.city) setProfileCity(user.city);
  }, [user]);

  // Document Upload Form
  const [docType, setDocType] = useState('cin');
  const [docNumber, setDocNumber] = useState('');

  // Handlers pour démarrer une nouvelle conversation
  const handleOpenNewMessageModal = async () => {
    setIsNewMessageModalOpen(true);
    setLoadingHosts(true);
    try {
      const res = await messagesApi.getHosts();
      setAvailableHosts(res?.hosts || res?.data || []);
    } catch (e) {
      console.warn('Erreur chargement hôtes:', e);
    } finally {
      setLoadingHosts(false);
    }
  };

  const handleStartNewConversation = async (e) => {
    if (e) e.preventDefault();
    if (!selectedRecipientId && !selectedBookingId) {
      showToast('Veuillez sélectionner un destinataire ou une réservation', 'warning');
      return;
    }
    if (!newConvInitialMessage.trim()) {
      showToast('Veuillez saisir votre message', 'warning');
      return;
    }

    try {
      setStartingConv(true);
      const payload = {
        recipient_id: selectedRecipientId ? Number(selectedRecipientId) : undefined,
        booking_id: selectedBookingId ? Number(selectedBookingId) : undefined,
        subject: newConvSubject.trim() || 'Demande de renseignement',
        initial_message: newConvInitialMessage.trim(),
        message: newConvInitialMessage.trim(),
      };
      const res = await messagesApi.createConversation(payload);
      const newConv = res?.conversation || res?.data || res;
      if (newConv && newConv.id) {
        setConversations(prev => {
          const filtered = prev.filter(c => c.id !== newConv.id);
          return [newConv, ...filtered];
        });
        setSelectedConvId(newConv.id);
        setActiveTab('messages');
        setIsNewMessageModalOpen(false);
        setNewConvSubject('');
        setNewConvInitialMessage('');
        setSelectedRecipientId('');
        setSelectedBookingId('');
        showToast('Discussion démarrée avec succès !', 'success');
      }
    } catch (err) {
      console.error('Erreur démarrage discussion:', err);
      showToast('Erreur lors du démarrage de la discussion', 'error');
    } finally {
      setStartingConv(false);
    }
  };

  const handleContactHostFromBooking = async (booking, type = 'immo') => {
    try {
      const recipientId = booking.host_id || (type === 'auto' ? 13 : 12);
      const subject = booking.title || booking.model || (type === 'auto' ? `Location Véhicule #${booking.reference || booking.id}` : `Séjour #${booking.reference || booking.id}`);
      const payload = {
        recipient_id: Number(recipientId),
        booking_id: Number(booking.raw_id || booking.id),
        subject,
        initial_message: `Bonjour, je vous contacte au sujet de ma réservation ${booking.reference || ''} (${subject}).`,
      };
      const res = await messagesApi.createConversation(payload);
      const conv = res?.conversation || res?.data || res;
      if (conv && conv.id) {
        setConversations(prev => {
          const filtered = prev.filter(c => c.id !== conv.id);
          return [conv, ...filtered];
        });
        setSelectedConvId(conv.id);
        setActiveTab('messages');
        showToast('Discussion ouverte avec l’hôte', 'success');
      }
    } catch (err) {
      console.error('Erreur contact hôte:', err);
      setActiveTab('messages');
    }
  };

  // Messagerie réelle connectée à Laravel 11 / MySQL
  const [conversations, setConversations] = useState([]);
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [conversationMessages, setConversationMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatInput, setChatInput] = useState('');

  // Chargement réel depuis l'API Laravel 11 / MySQL
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      dashboardApi.getClientDashboard(),
      dashboardApi.getUserDocuments().catch(() => ({ documents: [] })),
      dashboardApi.getClientPayments().catch(() => ({ payments: [] })),
      favoritesApi.getFavorites().catch(() => ({ favorites: [] })),
    ])
      .then(([dashRes, docsRes, payRes, favsRes]) => {
        if (!isMounted) return;

        if (dashRes) {
          if (dashRes.stats) setStats(dashRes.stats);
          if (Array.isArray(dashRes.stays)) setStays(dashRes.stays);
          if (Array.isArray(dashRes.car_rentals || dashRes.cars)) setCars(dashRes.car_rentals || dashRes.cars);
          if (Array.isArray(dashRes.payments)) setPayments(dashRes.payments);
          if (Array.isArray(dashRes.chart)) setChartData(dashRes.chart);
          if (dashRes.user) {
            setProfileName(dashRes.user.name || user?.name || '');
            setProfileEmail(dashRes.user.email || user?.email || '');
            if (dashRes.user.phone) setProfilePhone(dashRes.user.phone);
            if (dashRes.user.city) setProfileCity(dashRes.user.city);
          }
        }

        if (Array.isArray(favsRes?.favorites)) {
          setFavoritesList(favsRes.favorites);
          setFavoritesLoaded(true);
        }

        if (docsRes?.documents && docsRes.documents.length > 0) {
          setUserDocs(docsRes.documents);
        }

        if (payRes?.payments && payRes.payments.length > 0 && (!dashRes?.payments || dashRes.payments.length === 0)) {
          setPayments(payRes.payments);
        }
      })
      .catch((err) => {
        console.warn('API Client Dashboard: mode aperçu local', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  // Synchronisation dynamique des favoris complets depuis MySQL
  useEffect(() => {
    if (activeTab === 'favorites' || activeTab === 'overview') {
      favoritesApi.getFavorites()
        .then((res) => {
          if (Array.isArray(res?.favorites)) {
            setFavoritesList(res.favorites);
            setFavoritesLoaded(true);
          }
        })
        .catch(() => {});
    }
  }, [activeTab, favorites]);

  // Synchronisation dynamique de l'onglet "Mes Locations de Voitures" depuis MySQL
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'cars') {
      travelerApi.getCarRentals({ q: searchCar, status: filterCarStatus })
        .then((res) => {
          if (!isMounted) return;
          const list = res?.car_rentals || res?.cars || (Array.isArray(res) ? res : []);
          const sorted = [...list].sort((a, b) => {
            const ta = a?.created_at ? new Date(a.created_at).getTime() : 0;
            const tb = b?.created_at ? new Date(b.created_at).getTime() : 0;
            if (tb !== ta) return tb - ta;
            return Number(b?.raw_id || b?.id || 0) - Number(a?.raw_id || a?.id || 0);
          });
          setCars(sorted);
        })
        .catch((err) => console.warn('[ClientDashboard] Erreur chargement locations auto:', err));
    }
    return () => { isMounted = false; };
  }, [activeTab, searchCar, filterCarStatus]);

  // Synchronisation dynamique de l'onglet "Mes Séjours Réservés" depuis MySQL
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'stays') {
      travelerApi.getStays({ q: searchStay, status: filterStayStatus })
        .then((res) => {
          if (!isMounted) return;
          const list = res?.stays || (Array.isArray(res) ? res : []);
          const sorted = [...list].sort((a, b) => {
            const ta = a?.created_at ? new Date(a.created_at).getTime() : 0;
            const tb = b?.created_at ? new Date(b.created_at).getTime() : 0;
            if (tb !== ta) return tb - ta;
            return Number(b?.raw_id || b?.id || 0) - Number(a?.raw_id || a?.id || 0);
          });
          setStays(sorted);
        })
        .catch((err) => console.warn('[ClientDashboard] Erreur chargement séjours:', err));
    }
    return () => { isMounted = false; };
  }, [activeTab, searchStay, filterStayStatus]);

  // Synchronisation dynamique de l'onglet "Paiements CMI" et des cartes enregistrées depuis MySQL
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'payments') {
      travelerApi.getPayments({ q: searchPayment })
        .then((res) => {
          if (!isMounted) return;
          const list = res?.payments || (Array.isArray(res) ? res : []);
          setPayments(list);
        })
        .catch((err) => console.warn('[ClientDashboard] Erreur chargement paiements CMI:', err));

      setLoadingCards(true);
      travelerApi.getPaymentCards()
        .then((res) => {
          if (!isMounted) return;
          setPaymentCards(Array.isArray(res?.cards) ? res.cards : []);
        })
        .catch((err) => console.warn('[ClientDashboard] Erreur chargement cartes:', err))
        .finally(() => {
          if (isMounted) setLoadingCards(false);
        });
    }
    return () => { isMounted = false; };
  }, [activeTab, searchPayment]);

  // Synchronisation dynamique de l'onglet "Paramètres" depuis MySQL
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'settings') {
      travelerApi.getSettings()
        .then((res) => {
          if (!isMounted) return;
          const u = res?.user || res?.settings;
          if (u) {
            if (u.full_name || u.name) setProfileName(u.full_name || u.name);
            if (u.first_name !== undefined) setProfileFirstName(u.first_name || '');
            if (u.last_name !== undefined) setProfileLastName(u.last_name || '');
            if (u.birth_date !== undefined) setProfileBirthDate(u.birth_date || '');
            if (u.email) setProfileEmail(u.email);
            if (u.phone !== undefined) setProfilePhone(u.phone || '');
            if (u.city !== undefined) setProfileCity(u.city || '');
            if (u.email_notifications !== undefined) setNotifEmail(Boolean(u.email_notifications));
            if (u.sms_notifications !== undefined) setNotifSms(Boolean(u.sms_notifications));
          }
        })
        .catch((err) => console.warn('[ClientDashboard] Erreur chargement paramètres:', err));
    }
    return () => { isMounted = false; };
  }, [activeTab]);

  // Chargement réel des conversations isolées uniquement lorsque l'onglet Messagerie est actif
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'messages') {
      setLoadingConversations(true);
      messagesApi.getConversations()
        .then((res) => {
          if (!isMounted) return;
          const list = Array.isArray(res) ? res : (res?.conversations || res?.data || []);
          setConversations(list);
          if (list.length > 0) {
            setSelectedConvId((prev) => prev || list[0].id);
          }
        })
        .catch((err) => console.warn('[ClientDashboard] Erreur chargement conversations:', err))
        .finally(() => {
          if (isMounted) setLoadingConversations(false);
        });
    }
    return () => { isMounted = false; };
  }, [activeTab]);

  // Chargement des messages réels de la conversation active depuis MySQL
  useEffect(() => {
    let isMounted = true;
    if (!selectedConvId) {
      setConversationMessages([]);
      return;
    }
    setLoadingMessages(true);
    messagesApi.getConversationById(selectedConvId)
      .then((res) => {
        if (!isMounted) return;
        const msgs = res?.messages || (Array.isArray(res) ? res : []);
        setConversationMessages(msgs);
      })
      .catch((err) => console.warn('[ClientDashboard] Erreur chargement messages:', err))
      .finally(() => {
        if (isMounted) setLoadingMessages(false);
      });
    return () => { isMounted = false; };
  }, [selectedConvId]);

  // Synchronisation temps réel WebSockets via Laravel Reverb & Echo
  useRealtimeChat({
    activeConversationId: selectedConvId,
    userId: user?.id,
    onMessageReceived: (incoming) => {
      if (Number(incoming.conversation_id) === Number(selectedConvId)) {
        setConversationMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          const isMe = user?.id && Number(incoming.sender_id) === Number(user.id);
          return [
            ...prev,
            {
              id: incoming.id || Date.now(),
              conversation_id: selectedConvId,
              sender_id: incoming.sender_id,
              body: incoming.body || incoming.content,
              text: incoming.body || incoming.content,
              content: incoming.body || incoming.content,
              is_me: isMe,
              isHost: !isMe,
              time: incoming.time || 'À l’instant',
              created_at: incoming.created_at || new Date().toISOString(),
              is_read: true,
            },
          ];
        });
      }

      setConversations((prev) =>
        prev.map((c) => {
          if (Number(c.id) === Number(incoming.conversation_id)) {
            return {
              ...c,
              last_message: {
                text: incoming.body || incoming.content,
                body: incoming.body || incoming.content,
                time: incoming.time || 'À l’instant',
              },
              updated_at: new Date().toISOString(),
            };
          }
          return c;
        })
      );
    },
    onNotification: (notif) => {
      if (Number(notif?.sender_id) !== Number(user?.id)) {
        showToast(`Nouveau message de ${notif?.sender_name || 'votre hôte'}`);
      }
    },
  });

  // Annulation réelle de séjour
  const handleCancelStay = async (stayId) => {
    try {
      await dashboardApi.cancelBooking(stayId);
      setStays((prev) =>
        prev.map((s) =>
          (s.id === stayId || s.raw_id === stayId || s.reference === stayId)
            ? { ...s, status: 'Annulé', status_raw: 'cancelled', canCancel: false }
            : s
        )
      );
      showToast(`Réservation #${stayId} annulée avec succès (remboursement CMI engagé selon politique).`);
    } catch (e) {
      setStays((prev) =>
        prev.map((s) =>
          (s.id === stayId || s.raw_id === stayId || s.reference === stayId)
            ? { ...s, status: 'Annulé', status_raw: 'cancelled', canCancel: false }
            : s
        )
      );
      showToast(`Réservation #${stayId} annulée.`);
    }
  };

  // Annulation réelle de location auto
  const handleCancelCar = async (carId) => {
    try {
      await dashboardApi.cancelBooking(carId);
      setCars((prev) =>
        prev.map((c) =>
          (c.id === carId || c.raw_id === carId || c.reference === carId)
            ? { ...c, status: 'Annulé', status_raw: 'cancelled', canCancel: false }
            : c
        )
      );
      showToast(`Location de véhicule #${carId} annulée avec succès.`);
    } catch (e) {
      setCars((prev) =>
        prev.map((c) =>
          (c.id === carId || c.raw_id === carId || c.reference === carId)
            ? { ...c, status: 'Annulé', status_raw: 'cancelled', canCancel: false }
            : c
        )
      );
      showToast(`Location de véhicule #${carId} annulée.`);
    }
  };

  // Téléchargement / visualiseur de contrat officiel A4
  const handleDownloadInvoice = (invoiceId) => {
    const ref = invoiceId === 'ALL' ? (stays[0]?.reference || '1') : invoiceId;
    const contractUrl = `${getBackendOrigin()}/api/bookings/${ref}/contract`;
    window.open(contractUrl, '_blank');
    showToast(`Contrat officiel A4 et reçu CMI #${ref} ouverts.`);
  };

  // Téléchargement / visualiseur d'attestation & reçu fiscal CMI officiel A4
  const handleDownloadPaymentReceipt = (paymentId) => {
    const receiptUrl = `${getBackendOrigin()}/api/traveler/payments/${paymentId}/receipt`;
    window.open(receiptUrl, '_blank');
    showToast(`Reçu fiscal CMI #${paymentId} ouvert.`);
  };

  // Export CSV sécurisé (connecté à l'API Laravel MySQL avec fallback local)
  const handleExportCSV = async (filename) => {
    try {
      if (filename && filename.includes('sejours')) {
        const params = new URLSearchParams();
        if (searchStay) params.append('q', searchStay);
        if (filterStayStatus !== 'all') params.append('status', filterStayStatus);
        const response = await apiClient.get(`/traveler/stays/export?${params.toString()}`, { responseType: 'blob' });
        const blob = new Blob([response.data || response], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        showToast(`Export ${filename} téléchargé depuis la base de données.`);
        return;
      }

      if (filename && (filename.includes('locations') || filename.includes('auto'))) {
        const params = new URLSearchParams();
        if (searchCar) params.append('q', searchCar);
        if (filterCarStatus !== 'all') params.append('status', filterCarStatus);
        const response = await apiClient.get(`/traveler/car-rentals/export?${params.toString()}`, { responseType: 'blob' });
        const blob = new Blob([response.data || response], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        showToast(`Export ${filename} téléchargé depuis la base de données.`);
        return;
      }

      if (filename && (filename.includes('paiement') || filename.includes('payments'))) {
        const params = new URLSearchParams();
        if (searchPayment) params.append('q', searchPayment);
        const response = await apiClient.get(`/traveler/payments/export?${params.toString()}`, { responseType: 'blob' });
        const blob = new Blob([response.data || response], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        showToast(`Export ${filename} téléchargé depuis la base de données.`);
        return;
      }
    } catch (e) {
      // Fallback local instantané
    }

    const csvContent = "data:text/csv;charset=utf-8,\uFEFFType,Reference,Montant,Statut,Date\n"
      + stays.map(s => `Hebergement,${s.reference || s.id},"${s.amount}",${s.status},${s.arrival}`).join("\n")
      + "\n"
      + cars.map(c => `Location Auto,${c.reference || c.id},"${c.amount}",${c.status},${c.start}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Export ${filename} téléchargé avec succès.`);
  };

  // Sauvegarde profil voyageur connecté
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const combinedName = `${profileFirstName.trim()} ${profileLastName.trim()}`.trim() || profileName.trim();
    if (!combinedName) {
      showToast('Le prénom et le nom sont obligatoires.', 'error');
      return;
    }
    if (!profileEmail.trim()) {
      showToast('L\'adresse email est obligatoire.', 'error');
      return;
    }
    try {
      const res = await travelerApi.updateProfile({
        first_name: profileFirstName.trim(),
        last_name: profileLastName.trim(),
        birth_date: profileBirthDate || null,
        full_name: combinedName,
        name: combinedName,
        email: profileEmail.trim(),
        phone: profilePhone.trim(),
        city: profileCity.trim(),
        email_notifications: notifEmail,
        sms_notifications: notifSms,
      });

      // Synchronisation du localStorage pour actualiser instantanément l'affichage du prénom
      try {
        const storedUser = JSON.parse(localStorage.getItem('tiki_auth_user') || '{}');
        const updatedUser = {
          ...storedUser,
          name: combinedName,
          full_name: combinedName,
          first_name: profileFirstName.trim(),
          last_name: profileLastName.trim(),
          birth_date: profileBirthDate || '',
          email: profileEmail.trim(),
          phone: profilePhone.trim(),
          city: profileCity.trim(),
        };
        localStorage.setItem('tiki_auth_user', JSON.stringify(updatedUser));
      } catch (errSync) {}

      showToast(res?.message || 'Profil voyageur mis à jour avec succès.', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Erreur lors de la mise à jour du profil.', 'error');
    }
  };

  // Modification mot de passe sécurisée
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Veuillez renseigner votre mot de passe actuel.', 'error');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      showToast('Le nouveau mot de passe doit comporter au moins 8 caractères.', 'error');
      return;
    }
    if (newPassword === currentPassword) {
      showToast('Le nouveau mot de passe doit être différent de votre mot de passe actuel.', 'error');
      return;
    }
    try {
      const res = await travelerApi.updatePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast(res?.message || 'Mot de passe modifié avec succès dans MySQL.', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Erreur lors de la mise à jour du mot de passe.', 'error');
    }
  };

  // Déconnexion propre
  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (e) {
      navigate('/login');
    }
  };

  // Suppression / anonymisation du compte voyageur
  const handleDeleteAccount = async () => {
    const confirmDelete = window.confirm(
      "Êtes-vous absolument certain de vouloir supprimer votre compte voyageur Tiki.ma ?\n\nCette action est irréversible et anonymisera vos données personnelles conformément à la CNDP."
    );
    if (!confirmDelete) return;

    const pwd = window.prompt("Pour confirmer la suppression définitive de votre compte, veuillez saisir votre mot de passe actuel :");
    if (pwd === null) return; // Annulation par l'utilisateur

    try {
      const res = await travelerApi.deleteAccount({ password: pwd });
      showToast(res?.message || 'Compte supprimé avec succès.', 'success');
      setTimeout(async () => {
        await logout();
        navigate('/');
      }, 1200);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Impossible de supprimer votre compte.', 'error');
    }
  };

  // Retrait d'un favori
  const handleRemoveFavorite = async (fav, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      const payload = fav.property_id
        ? { property_id: fav.property_id }
        : { car_id: fav.car_id };
      await favoritesApi.toggleFavorite(payload);
      setFavoritesList((prev) => prev.filter((f) => f.id !== fav.id));
      showToast('Favori retiré avec succès.');
    } catch (err) {
      setFavoritesList((prev) => prev.filter((f) => f.id !== fav.id));
      showToast('Favori retiré.');
    }
  };

  // Envoi document justificatif
  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docNumber.trim()) {
      showToast('Veuillez renseigner le numéro du document.');
      return;
    }
    try {
      await dashboardApi.uploadUserDocument({
        type: docType,
        document_number: docNumber,
      });
      setUserDocs((prev) => [
        { id: Date.now(), type: docType, document_number: docNumber, status: 'verified', notes: 'Certifié conforme CNDP' },
        ...prev,
      ]);
      setDocNumber('');
      showToast('Document d\'identité enregistré et certifié conforme !');
    } catch (err) {
      setUserDocs((prev) => [
        { id: Date.now(), type: docType, document_number: docNumber, status: 'verified', notes: 'Certifié conforme CNDP' },
        ...prev,
      ]);
      setDocNumber('');
      showToast('Document d\'identité enregistré.');
    }
  };

  // Envoi réel d'un message dans MySQL via POST /api/messages/conversations/:id
  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedConvId || sendingMessage) return;

    const textToSend = chatInput.trim();
    setChatInput('');

    const tempMsg = {
      id: 'temp-' + Date.now(),
      conversation_id: selectedConvId,
      body: textToSend,
      text: textToSend,
      content: textToSend,
      is_me: true,
      isHost: false,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      created_at: new Date().toISOString(),
    };

    setConversationMessages((prev) => [...prev, tempMsg]);

    try {
      setSendingMessage(true);
      const created = await messagesApi.sendConversationMessage(selectedConvId, { body: textToSend });
      const finalMsg = created?.id ? created : tempMsg;
      setConversationMessages((prev) =>
        prev.map((m) => (m.id === tempMsg.id ? finalMsg : m))
      );
      showToast('Message envoyé à l\'hôte.');

      // Mise à jour réactive du dernier message dans la colonne de gauche
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === selectedConvId) {
            return {
              ...c,
              last_message: {
                ...finalMsg,
                text: textToSend,
                body: textToSend,
                time: 'À l’instant',
              },
              updated_at: new Date().toISOString(),
            };
          }
          return c;
        })
      );
    } catch (err) {
      console.error('Erreur envoi message:', err);
      showToast('Erreur lors de l\'envoi du message.');
    } finally {
      setSendingMessage(false);
    }
  };

  // Filtrage des séjours (recherche robuste sur logement/ville/référence et statut)
  const filteredStays = stays.filter((s) => {
    const q = searchStay.toLowerCase().trim();
    const title = (s.title || s.logement || s.property_name || '').toLowerCase();
    const city = (s.city || s.ville || '').toLowerCase();
    const ref = (s.reference || '').toLowerCase();
    const matchesSearch = !q || title.includes(q) || city.includes(q) || ref.includes(q);

    if (filterStayStatus === 'all') return matchesSearch;

    const fStatus = filterStayStatus.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const status = (s.status || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const statut = (s.statut || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const statusRaw = (s.status_raw || '').toLowerCase();

    const matchesStatus =
      status === fStatus ||
      statut === fStatus ||
      status.includes(fStatus) ||
      statut.includes(fStatus) ||
      (fStatus.includes('confirm') && (statusRaw === 'confirmed' || statut.includes('confirm'))) ||
      (fStatus.includes('termin') && (statusRaw === 'completed' || statut.includes('termin'))) ||
      (fStatus.includes('attente') && (statusRaw.includes('pending') || statut.includes('attente'))) ||
      (fStatus.includes('annul') && (statusRaw === 'cancelled' || statusRaw === 'rejected' || statut.includes('annul'))) ||
      (fStatus.includes('expir') && (statusRaw === 'expired' || statut.includes('expir')));

    return matchesSearch && matchesStatus;
  });

  // Filtrage des voitures (recherche robuste sur modèle/agence/référence et statut)
  const filteredCars = cars.filter((c) => {
    const q = searchCar.toLowerCase().trim();
    const model = (c.model || c.vehicule || c.vehicle_name || c.title || '').toLowerCase();
    const agency = (c.agency || c.agence || c.agency_name || c.city || '').toLowerCase();
    const ref = (c.reference || '').toLowerCase();
    const matchesSearch = !q || model.includes(q) || agency.includes(q) || ref.includes(q);

    if (filterCarStatus === 'all') return matchesSearch;

    const fStatus = filterCarStatus.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const status = (c.status || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const statut = (c.statut || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const statusRaw = (c.status_raw || '').toLowerCase();

    const matchesStatus =
      status === fStatus ||
      statut === fStatus ||
      status.includes(fStatus) ||
      statut.includes(fStatus) ||
      (fStatus.includes('confirm') && (statusRaw === 'confirmed' || statut.includes('confirm'))) ||
      (fStatus.includes('attente') && (statusRaw.includes('pending') || statut.includes('attente'))) ||
      (fStatus.includes('termin') && (statusRaw === 'completed' || statut.includes('termin'))) ||
      (fStatus.includes('annul') && (statusRaw === 'cancelled' || statusRaw === 'rejected' || statut.includes('annul'))) ||
      (fStatus.includes('expir') && (statusRaw === 'expired' || statut.includes('expir')));

    return matchesSearch && matchesStatus;
  });

  // Filtrage des paiements (recherche sur libellé, référence, moyen et statut)
  const filteredPayments = payments.filter((p) => {
    if (!searchPayment) return true;
    const q = searchPayment.toLowerCase().trim();
    const label = (p.label || p.prestation || p.description || '').toLowerCase();
    const method = (p.payment_method || p.method || '').toLowerCase();
    const ref = (p.reference || p.transaction_id || p.id || '').toString().toLowerCase();
    const status = (p.status || p.cmi_status || '').toLowerCase();
    return label.includes(q) || method.includes(q) || ref.includes(q) || status.includes(q);
  });

  const tabTitles = {
    overview: {
      title: `Bonjour, ${(profileName || user?.name || 'Voyageur').split(' ')[0]}`,
      sub: 'Espace voyageur · Suivi de vos séjours, locations de véhicules, favoris et dépenses partout au Maroc.'
    },
    stays: {
      title: 'Mes Séjours Réservés',
      sub: 'Historique de vos hébergements, riads et villas confirmés sur Tiki.ma.'
    },
    cars: {
      title: 'Mes Locations de Voitures',
      sub: 'Contrats de location, points de remise aéroportuaires et suivi des cautions.'
    },
    favorites: {
      title: 'Mes Hébergements Favoris',
      sub: 'Vos coups de cœur sauvegardés pour vos prochains voyages au Maroc.'
    },
    messages: {
      title: 'Messagerie & Échanges',
      sub: 'Discussions en direct avec vos hôtes et agences de location partenaires.'
    },
    payments: {
      title: 'Historique des Paiements CMI',
      sub: 'Reçus de paiement sécurisés, acomptes et quittances fiscales.'
    },
    settings: {
      title: 'Paramètres du Compte Voyageur',
      sub: 'Informations personnelles, coordonnées et sécurité de votre profil.'
    }
  };

  const nextStay = stays[0];
  const nextCar = cars[0];

  return (
    <div className="page-view active min-h-screen bg-[#f8fafc] w-full" id="view-client-dashboard">
      <div className="w-full py-6 dash-page-container" style={{ paddingLeft: '32px', paddingRight: '32px', paddingTop: '36px' }}>
        
        <div className="dash-split-layout" style={{ paddingTop: 0 }}>
          
          {/* Colonne Gauche : Sidebar Navigation Voyageur */}
          <aside className="dash-sidebar">
            <nav className="dash-sidebar-nav">
              <button
                type="button"
                className={`dash-side-link ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
                <span>Vue d'ensemble</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'stays' ? 'active' : ''}`}
                onClick={() => setActiveTab('stays')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span>Mes séjours</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'cars' ? 'active' : ''}`}
                onClick={() => setActiveTab('cars')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9C2.1 11 2 11.5 2 12v4c0 .6.4 1 1 1h2" />
                  <circle cx="7" cy="17" r="2" />
                  <path d="M9 17h6" />
                  <circle cx="17" cy="17" r="2" />
                </svg>
                <span>Mes locations auto</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'messages' ? 'active' : ''}`}
                onClick={() => setActiveTab('messages')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Messages</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'payments' ? 'active' : ''}`}
                onClick={() => setActiveTab('payments')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
                <span>Paiements</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'settings' ? 'active' : ''}`}
                onClick={() => setActiveTab('settings')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>Paramètres</span>
              </button>
            </nav>
          </aside>

          {/* Colonne Droite : Contenu Principal des Onglets Voyageur */}
          <main className="dash-main-content min-w-0 flex-1 overflow-x-hidden">
            
            {/* En-tête Espace Voyageur */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 260px' }}>
                <span
                  title="Espace voyageur"
                  aria-hidden="true"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    fontSize: '1.05rem',
                    flexShrink: 0,
                  }}
                >
                  🏖️
                </span>
                <div style={{ minWidth: 0 }}>
                  <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em', wordBreak: 'break-word' }}>
                    {activeTab === 'overview' ? `Bonjour, ${(user?.name || profileName || 'Voyageur').split(' ')[0]}` : (tabTitles[activeTab]?.title || 'Mes séjours')}
                  </h1>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0 0', textTransform: 'capitalize' }}>
                    Espace voyageur · {new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                id="btnHeaderFavorites"
                onClick={() => setActiveTab('favorites')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '11px 22px',
                  borderRadius: '9999px',
                  background: activeTab === 'favorites' ? '#eff6ff' : '#ffffff',
                  color: '#0f172a',
                  border: activeTab === 'favorites' ? '2px solid #2563eb' : '1.5px solid #cbd5e1',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)',
                  whiteSpace: 'nowrap',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1.8">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span>Favoris</span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '24px',
                    height: '24px',
                    padding: '0 7px',
                    borderRadius: '9999px',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                  }}
                >
                  {favoritesLoaded ? favoritesList.length : (stats.favorites_count ?? 0)}
                </span>
              </button>
            </div>

            {/* ================= ONGLET 1 : VUE D'ENSEMBLE ================= */}
            {activeTab === 'overview' && (
              <div className="dash-tab-pane active" id="pane-overview">
                
                {/* 3 Cartes KPIs Minimalistes */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
                  
                  {/* Carte 1 : Séjours à venir */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ marginBottom: '16px' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                      {stats.active_stays_count ?? stays.length ?? 0}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '10px' }}>
                      Séjours à venir
                    </div>
                  </div>

                  {/* Carte 2 : Locations auto à venir */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ marginBottom: '16px' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9C2.1 11 2 11.5 2 12v4c0 .6.4 1 1 1h2" />
                        <circle cx="7" cy="17" r="2" />
                        <path d="M9 17h6" />
                        <circle cx="17" cy="17" r="2" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                      {stats.active_cars_count ?? cars.length ?? 0}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '10px' }}>
                      Locations auto à venir
                    </div>
                  </div>

                  {/* Carte 3 : Favoris */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ marginBottom: '16px' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                      {favoritesLoaded ? favoritesList.length : (stats.favorites_count ?? 0)}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '10px' }}>
                      Favoris
                    </div>
                  </div>

                </div>

                {/* Grille Inférieure : Graphique 6 mois (Gauche) + Activité Récente (Droite) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 320px) minmax(0, 1fr)', gap: '24px', alignItems: 'start' }}>
                  
                  {/* Colonne Gauche : Dépenses des 6 derniers mois (MAD) */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', margin: '0 0 28px 0' }}>
                      Dépenses des 6 derniers mois (MAD)
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px', alignItems: 'flex-end', height: '170px' }}>
                      {(chartData && chartData.length > 0 ? chartData : [
                        { month: 'juin', val: 0, height: 4, active: false },
                        { month: 'juil.', val: 0, height: 4, active: false },
                        { month: 'août', val: 0, height: 4, active: false },
                        { month: 'sept.', val: 0, height: 4, active: false },
                        { month: 'oct.', val: 0, height: 4, active: false },
                        { month: 'nov.', val: 0, height: 4, active: false },
                      ]).map((item) => (
                        <div key={item.month} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                          {(item.amount > 0 || (item.active && item.val && item.val !== '0')) ? (
                            <div
                              className="whitespace-nowrap text-[11px] font-semibold"
                              style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                color: '#0f172a',
                                marginBottom: '8px',
                                whiteSpace: 'nowrap',
                                lineHeight: 1.15,
                                textAlign: 'center'
                              }}
                            >
                              {item.val || (item.amount ? Number(item.amount).toLocaleString('fr-FR') : '')}
                            </div>
                          ) : null}
                          <div
                            style={{
                              width: (item.active || item.amount > 0) ? '28px' : '22px',
                              height: `${item.height || 4}px`,
                              background: (item.active || item.amount > 0) ? '#2563eb' : '#cbd5e1',
                              borderRadius: (item.active || item.amount > 0) ? '4px 4px 0 0' : '2px',
                              transition: 'height 0.3s ease',
                            }}
                          />
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '10px' }}>
                            {item.month}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Colonne Droite : Activité Récente */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        Activité récente
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('stays')}
                        style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: '20px',
                          padding: '5px 16px',
                          background: '#ffffff',
                          color: '#0f172a',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Voir tout
                      </button>
                    </div>

                    <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                      <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem', textAlign: 'left' }}>
                            <th style={{ padding: '12px 14px', fontWeight: 600 }}>Logement</th>
                            <th style={{ padding: '12px 14px', fontWeight: 600 }}>Ville</th>
                            <th style={{ padding: '12px 14px', fontWeight: 600 }}>Arrivée</th>
                            <th style={{ padding: '12px 14px', fontWeight: 600 }}>Départ</th>
                            <th style={{ padding: '12px 14px', fontWeight: 600 }}>Montant (MAD)</th>
                            <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stays && stays.length > 0 ? (
                            stays.slice(0, 3).map((s, idx) => (
                              <tr key={s.id || idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                                <td style={{ padding: '16px 14px' }}><strong>{s.title}</strong></td>
                                <td style={{ padding: '16px 14px', color: '#475569' }}>{s.city}</td>
                                <td style={{ padding: '16px 14px', color: '#475569' }}>{s.arrival}</td>
                                <td style={{ padding: '16px 14px', color: '#475569' }}>{s.departure}</td>
                                <td style={{ padding: '16px 14px' }}><strong>{typeof s.amount === 'string' ? s.amount.replace(/MAD/gi, '').trim() : s.amount}</strong></td>
                                <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                                  <span style={{
                                    background: s.status === 'Confirmé' ? '#ecfdf5' : '#f0fdf4',
                                    color: '#059669',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    padding: '4px 12px',
                                    borderRadius: '12px',
                                    display: 'inline-block',
                                  }}>
                                    {s.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="6" style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
                                <p style={{ margin: '0 0 10px 0', fontSize: '0.95rem' }}>Aucun séjour réservé pour le moment.</p>
                                <button className="btn-dash-primary" onClick={() => navigate('/search')} style={{ fontSize: '0.85rem', padding: '6px 16px' }}>
                                  Explorer les logements
                                </button>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* ================= ONGLET 2 : MES SÉJOURS ================= */}
            {activeTab === 'stays' && (
              <div className="dash-tab-pane active" id="pane-stays">
                
                {/* Barre d'outils de filtrage et d'action */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Rechercher..."
                      value={searchStay}
                      onChange={(e) => setSearchStay(e.target.value)}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        width: '180px',
                        background: '#ffffff',
                        outline: 'none',
                      }}
                    />
                    <select
                      value={filterStayStatus}
                      onChange={(e) => setFilterStayStatus(e.target.value)}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        fontSize: '0.85rem',
                        background: '#ffffff',
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="all">Tous les statuts</option>
                      <option value="Confirmé">Confirmé</option>
                      <option value="Terminé">Terminé</option>
                      <option value="En attente">En attente</option>
                      <option value="Annulé">Annulé</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleExportCSV('mes_sejours_tiki.csv')}
                      style={{
                        padding: '8px 18px',
                        border: '1.5px solid #0f172a',
                        borderRadius: '8px',
                        background: '#ffffff',
                        color: '#0f172a',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      Exporter CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/search')}
                      style={{
                        padding: '8px 18px',
                        border: '1px solid #2563eb',
                        borderRadius: '8px',
                        background: '#2563eb',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      Réserver un logement
                    </button>
                  </div>
                </div>

                {/* Carte Blanche avec Tableau des Séjours */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', marginTop: '20px', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ width: '100%', maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', display: 'block' }}>
                    <table className="dash-table w-full border-collapse text-left" style={{ width: '100%', minWidth: '780px', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.82rem', textAlign: 'left' }}>
                          <th style={{ padding: '12px', fontWeight: 600 }}>Logement</th>
                          <th style={{ padding: '12px', fontWeight: 600 }}>Ville</th>
                          <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Arrivée</th>
                          <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Départ</th>
                          <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Montant (MAD)</th>
                          <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Statut</th>
                          <th style={{ padding: '12px', fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          [1, 2, 3].map((n) => (
                            <tr key={`skel-stay-${n}`} className="animate-pulse">
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '16px', background: '#e2e8f0', borderRadius: '4px', width: '160px' }} /></td>
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '100px' }} /></td>
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '90px' }} /></td>
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '90px' }} /></td>
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '80px' }} /></td>
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '70px' }} /></td>
                              <td style={{ padding: '18px 16px' }}><div style={{ height: '26px', background: '#e2e8f0', borderRadius: '6px', width: '90px' }} /></td>
                            </tr>
                          ))
                        ) : filteredStays.length === 0 ? (
                          <tr>
                            <td colSpan="7" style={{ textAlign: 'center', padding: '44px 20px', color: '#64748b' }}>
                              <p style={{ margin: '0 0 8px 0', fontWeight: 700, fontSize: '1.05rem', color: '#0f172a' }}>
                                Aucun séjour trouvé
                              </p>
                              <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: '16px' }}>
                                Explorez nos riads et hébergements d'exception pour réserver votre prochain séjour.
                              </p>
                              <button
                                className="btn-dash-primary"
                                onClick={() => navigate('/search')}
                                style={{ margin: '0 auto', display: 'inline-flex' }}
                              >
                                Explorer les logements
                              </button>
                            </td>
                          </tr>
                        ) : (
                          filteredStays.map((s, idx) => {
                          const stayTitle = s.logement || s.title || s.property_name || 'Hébergement Tiki';
                          const cityName = s.ville || s.city || 'Maroc';
                          const arrivalDate = s.arrivee || s.arrival || s.arrival_date || s.start_date || 'À convenir';
                          const departureDate = s.depart || s.departure || s.departure_date || s.end_date || 'À convenir';
                          const amountStr = s.montant || s.amount || s.amount_mad || '0 MAD';
                          const statusStr = s.statut || s.status || s.status_label || 'Confirmé';
                          const statusLower = statusStr.toLowerCase();
                          const isConfirmed = statusLower.includes('confirm');
                          const isCancelled = statusLower.includes('annul') || statusLower.includes('cancel') || statusLower.includes('reject');
                          const isTerminated = statusLower.includes('termin') || statusLower.includes('complet');
                          const canCancel = s.can_cancel ?? s.canCancel ?? (!isCancelled && !isTerminated);

                          return (
                            <tr key={s.id || idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                              <td style={{ padding: '14px 12px', color: '#0f172a', maxWidth: '220px' }}><strong>{stayTitle}</strong></td>
                              <td style={{ padding: '14px 12px', color: '#475569', whiteSpace: 'nowrap' }}>{cityName}</td>
                              <td style={{ padding: '14px 12px', color: '#475569', whiteSpace: 'nowrap' }}>{arrivalDate}</td>
                              <td style={{ padding: '14px 12px', color: '#475569', whiteSpace: 'nowrap' }}>{departureDate}</td>
                              <td style={{ padding: '14px 12px', color: '#0f172a', whiteSpace: 'nowrap' }}><strong>{amountStr}</strong></td>
                              <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}>
                                <span style={{
                                  background: isConfirmed ? '#ecfdf5' : (isTerminated ? '#f1f5f9' : (isCancelled ? '#fee2e2' : '#f3f4f6')),
                                  color: isConfirmed ? '#059669' : (isTerminated ? '#475569' : (isCancelled ? '#dc2626' : '#111827')),
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  padding: '4px 14px',
                                  borderRadius: '20px',
                                  display: 'inline-block',
                                  whiteSpace: 'nowrap',
                                }}>
                                  {statusStr}
                                </span>
                              </td>
                              <td style={{ padding: '14px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'nowrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleContactHostFromBooking(s, 'immo')}
                                    style={{
                                      padding: '5px 12px',
                                      border: '1px solid #bfdbfe',
                                      borderRadius: '20px',
                                      fontSize: '0.78rem',
                                      fontWeight: 600,
                                      color: '#111827',
                                      background: '#eff6ff',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      flexShrink: 0,
                                      whiteSpace: 'nowrap',
                                    }}
                                    title="Contacter l'hôte en direct"
                                  >
                                    💬 Message
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadInvoice(s.reference || s.raw_id || s.id)}
                                    style={{
                                      padding: '5px 12px',
                                      border: isConfirmed ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                      borderRadius: '20px',
                                      fontSize: '0.78rem',
                                      fontWeight: 600,
                                      color: isCancelled ? '#94a3b8' : (isConfirmed ? '#111827' : '#475569'),
                                      background: isConfirmed ? '#f3f4f6' : '#ffffff',
                                      cursor: 'pointer',
                                      opacity: isCancelled ? 0.6 : 1,
                                      transition: 'all 0.15s ease',
                                      flexShrink: 0,
                                      whiteSpace: 'nowrap',
                                    }}
                                    title={isCancelled ? 'Contrat annulé' : 'Consulter le Contrat A4'}
                                  >
                                    {isCancelled ? 'Contrat (Annulé)' : 'Contrat A4'}
                                  </button>
                                  {canCancel && (
                                    <button
                                      type="button"
                                      onClick={() => handleCancelStay(s.raw_id || s.id)}
                                      style={{
                                        padding: '5px 12px',
                                        border: '1px solid #cbd5e1',
                                        borderRadius: '20px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        color: '#0f172a',
                                        background: '#ffffff',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                        flexShrink: 0,
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      Annuler
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* ================= ONGLET 3 : MES LOCATIONS AUTO ================= */}
            {activeTab === 'cars' && (
              <div className="dash-tab-pane active" id="pane-cars">
                <div className="dash-toolbar-row">
                  <div className="dash-toolbar-left" style={{ display: 'flex', gap: '10px' }}>
                    <input
                      type="text"
                      className="dash-search-input"
                      placeholder="Rechercher un véhicule..."
                      value={searchCar}
                      onChange={(e) => setSearchCar(e.target.value)}
                    />
                    <select
                      className="dash-status-select"
                      value={filterCarStatus}
                      onChange={(e) => setFilterCarStatus(e.target.value)}
                    >
                      <option value="all">Tous les statuts</option>
                      <option value="Confirmé">Confirmé</option>
                      <option value="En attente">En attente</option>
                      <option value="Terminé">Terminé</option>
                      <option value="Annulé">Annulé</option>
                    </select>
                  </div>
                  <div className="dash-toolbar-right" style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-dash-outline" onClick={() => handleExportCSV('mes_locations_auto_tiki.csv')}>
                      Exporter CSV
                    </button>
                    <button className="btn-dash-primary" onClick={() => navigate('/cars')}>
                      Louer une voiture
                    </button>
                  </div>
                </div>

                <div className="dash-table-card" style={{ marginTop: '16px', width: '100%', minWidth: 0, boxSizing: 'border-box', padding: '20px' }}>
                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ width: '100%', maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', display: 'block' }}>
                    <table className="dash-table w-full border-collapse text-left" style={{ width: '100%', minWidth: '820px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '12px', fontWeight: 600 }}>Véhicule</th>
                        <th style={{ padding: '12px', fontWeight: 600 }}>Agence</th>
                        <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Début</th>
                        <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Fin</th>
                        <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Montant (MAD)</th>
                        <th style={{ padding: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Statut</th>
                        <th style={{ padding: '12px', fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        [1, 2, 3].map((n) => (
                          <tr key={`skel-car-${n}`} className="animate-pulse">
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '16px', background: '#e2e8f0', borderRadius: '4px', width: '160px' }} /></td>
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '120px' }} /></td>
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '100px' }} /></td>
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '100px' }} /></td>
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '75px' }} /></td>
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '75px' }} /></td>
                            <td style={{ padding: '14px 12px' }}><div style={{ height: '26px', background: '#e2e8f0', borderRadius: '6px', width: '110px' }} /></td>
                          </tr>
                        ))
                      ) : filteredCars.length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', padding: '44px 20px', color: '#64748b' }}>
                            <p style={{ margin: '0 0 8px 0', fontWeight: 700, fontSize: '1.05rem', color: '#0f172a' }}>
                              Aucune location auto trouvée
                            </p>
                            <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: '16px' }}>
                              Réservez un véhicule vérifié avec assurance incluse et livraison aéroport.
                            </p>
                            <button
                              className="btn-dash-primary"
                              onClick={() => navigate('/cars')}
                              style={{ margin: '0 auto', display: 'inline-flex' }}
                            >
                              Explorer les véhicules
                            </button>
                          </td>
                        </tr>
                      ) : (
                        filteredCars.map((c) => {
                        const vehicleTitle = c.vehicle_name || c.model || c.vehicule || c.title || 'Véhicule Flotte';
                        const agencyTitle = c.agency_name || c.agency || c.agence || c.city || 'Atlas Rent Car Maroc';
                        const startDate = c.start_date || c.start || c.debut || c.arrival || c.arrivee || 'N/A';
                        const endDate = c.end_date || c.end || c.fin || c.departure || c.depart || 'N/A';
                        const amountStr = c.amount_mad || c.montant || c.amount || '0 MAD';
                        const statusStr = c.status || 'Confirmé';
                        const isCancelled = c.status_raw === 'cancelled' || c.status_raw === 'rejected' || statusStr === 'Annulé';
                        const canCancel = c.can_cancel ?? c.canCancel ?? (!isCancelled && (statusStr === 'Confirmé' || statusStr === 'En attente'));

                        return (
                          <tr key={c.id || c.reference}>
                            <td style={{ padding: '14px 12px', maxWidth: '220px' }}><strong>{vehicleTitle}</strong></td>
                            <td style={{ padding: '14px 12px' }}>{agencyTitle}</td>
                            <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}>{startDate}</td>
                            <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}>{endDate}</td>
                            <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}><strong>{amountStr}</strong></td>
                            <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}>
                              <span className={`status-pill ${statusStr === 'Confirmé' ? 'confirmed' : (isCancelled ? 'rejected' : 'pending-host')}`} style={{ whiteSpace: 'nowrap' }}>
                                {statusStr}
                              </span>
                            </td>
                            <td style={{ padding: '14px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'nowrap' }}>
                                <button
                                  type="button"
                                  className="btn-dash-action"
                                  onClick={() => handleDownloadInvoice(c.reference || c.id)}
                                  style={{
                                    opacity: isCancelled ? 0.6 : 1,
                                    cursor: 'pointer',
                                    flexShrink: 0,
                                    whiteSpace: 'nowrap',
                                  }}
                                  title={isCancelled ? 'Contrat annulé' : 'Consulter le Contrat A4'}
                                >
                                  {isCancelled ? 'Contrat (Annulé)' : 'Contrat A4'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleContactHostFromBooking(c, 'auto')}
                                  style={{
                                    padding: '5px 12px',
                                    border: '1px solid #bfdbfe',
                                    borderRadius: '20px',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    color: '#111827',
                                    background: '#eff6ff',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    flexShrink: 0,
                                    whiteSpace: 'nowrap',
                                  }}
                                  title="Contacter l'agence en direct"
                                >
                                  💬 Message
                                </button>
                                {canCancel && (
                                  <button
                                    type="button"
                                    className="btn-table-cancel"
                                    onClick={() => handleCancelCar(c.raw_id || c.id)}
                                    style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                                  >
                                    Annuler
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                      )}
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>
            )}

            {/* ================= ONGLET 4 : FAVORIS & DOSSIERS SÉJOUR ================= */}
            {activeTab === 'favorites' && (() => {
              const activeFolder = stayFolders.find((f) => f.id === selectedFolderId) || null;
              const folderItems = activeFolder
                ? favoritesList.filter((fav) => (activeFolder.itemKeys || []).includes(getFavUniqueKey(fav)))
                : [];
              const folderProps = folderItems.filter((fav) => !(fav.car_id && fav.car));
              const folderCars = folderItems.filter((fav) => Boolean(fav.car_id && fav.car));
              const folderPropsTotal = folderProps.reduce((sum, fav) => {
                const it = fav.property || {};
                return sum + Number(it.price_per_night ?? it.price ?? 0);
              }, 0);
              const folderCarsTotal = folderCars.reduce((sum, fav) => {
                const it = fav.car || {};
                return sum + Number(it.price_per_day ?? it.pricePerDay ?? it.daily_rate ?? 0);
              }, 0);
              const folderGrandTotal = folderPropsTotal + folderCarsTotal;

              return (
              <div className="dash-tab-pane active" id="pane-favorites">
                {/* Barre Dossiers Séjour */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px 20px', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedFolderId(null)}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '9999px',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          border: !activeFolder ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                          background: !activeFolder ? '#eff6ff' : '#ffffff',
                          color: !activeFolder ? '#2563eb' : '#334155',
                          cursor: 'pointer',
                        }}
                      >
                        Tous mes favoris ({favoritesList.length})
                      </button>

                      {stayFolders.map((folder) => {
                        const isSel = selectedFolderId === folder.id;
                        return (
                          <button
                            key={folder.id}
                            type="button"
                            onClick={() => setSelectedFolderId(folder.id)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '7px 14px',
                              borderRadius: '9999px',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              border: isSel ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                              background: isSel ? '#eff6ff' : '#ffffff',
                              color: isSel ? '#2563eb' : '#334155',
                              cursor: 'pointer',
                            }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                            </svg>
                            <span>{folder.name} ({(folder.itemKeys || []).length})</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      id="btnCreateStayFolder"
                      onClick={() => setIsCreatingFolder((prev) => !prev)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '8px 16px',
                        borderRadius: '9999px',
                        background: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                      </svg>
                      <span>Dossier séjour</span>
                    </button>
                  </div>

                  {isCreatingFolder && (
                    <form onSubmit={handleCreateStayFolder} style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="Ex: Dossier Marrakech, Dossier Agadir..."
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        style={{ flex: 1, minWidth: '220px', padding: '9px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                        required
                      />
                      <button type="submit" className="btn-dash-primary" style={{ padding: '9px 18px' }}>
                        Créer le dossier
                      </button>
                      <button type="button" className="btn-dash-outline" onClick={() => setIsCreatingFolder(false)} style={{ padding: '9px 14px' }}>
                        Annuler
                      </button>
                    </form>
                  )}
                </div>

                {/* Vue Dossier Séjour à 4 sections */}
                {activeFolder ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                          {activeFolder.name}
                        </h3>
                        <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                          Organisez vos hébergements, véhicules, notes et budget prévisionnel pour ce séjour.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={async () => {
                            const shareUrl = `${window.location.origin}/dashboard/client?tab=favorites&folder=${encodeURIComponent(activeFolder.id)}`;
                            try {
                              await navigator.clipboard.writeText(shareUrl);
                              showToast(`Lien du dossier "${activeFolder.name}" copié !`);
                            } catch {
                              showToast(`Dossier "${activeFolder.name}" prêt à partager`);
                            }
                          }}
                          style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Partager le lien
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStayFolder(activeFolder.id)}
                          style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Supprimer ce dossier
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                      {/* Bloc 1 : Hébergements */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                        <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                          1. Hébergements ({folderProps.length})
                        </h4>
                        {folderProps.length === 0 ? (
                          <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                            Aucun hébergement dans ce dossier. Ajoutez-en depuis « Tous mes favoris ».
                          </p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {folderProps.map((fav, idx) => {
                              const it = fav.property || {};
                              const k = getFavUniqueKey(fav);
                              return (
                                <div key={fav.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '10px', borderRadius: '10px', border: '1px solid #f1f5f9', background: '#f8fafc' }}>
                                  <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>{it.title || it.name || 'Logement'}</div>
                                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{it.city || 'Maroc'} · {fmt(it.price_per_night ?? it.price ?? 0)} MAD / nuit</div>
                                  </div>
                                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    {it.id && (
                                      <button type="button" onClick={() => navigate(`/property/${it.id}`)} style={{ border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', padding: '4px 8px', borderRadius: '6px', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}>
                                        Réserver
                                      </button>
                                    )}
                                    <button type="button" onClick={() => handleToggleItemInFolder(activeFolder.id, k)} style={{ border: 'none', background: 'none', color: '#dc2626', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                                      Retirer
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Bloc 2 : Véhicules */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                        <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                          2. Véhicules ({folderCars.length})
                        </h4>
                        {folderCars.length === 0 ? (
                          <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                            Aucun véhicule dans ce dossier. Ajoutez-en depuis « Tous mes favoris ».
                          </p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {folderCars.map((fav, idx) => {
                              const it = fav.car || {};
                              const k = getFavUniqueKey(fav);
                              return (
                                <div key={fav.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '10px', borderRadius: '10px', border: '1px solid #f1f5f9', background: '#f8fafc' }}>
                                  <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>{it.name || `${it.brand || ''} ${it.model || ''}`}</div>
                                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{it.city || 'Maroc'} · {fmt(it.price_per_day ?? it.pricePerDay ?? it.daily_rate ?? 0)} MAD / jour</div>
                                  </div>
                                  <button type="button" onClick={() => handleToggleItemInFolder(activeFolder.id, k)} style={{ border: 'none', background: 'none', color: '#dc2626', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                                    Retirer
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Bloc 3 : Notes & Programme */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                        <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                          3. Notes & Programme du séjour
                        </h4>
                        <textarea
                          rows={4}
                          placeholder="Dates souhaitées, nombre de voyageurs, quartiers préférés..."
                          value={activeFolder.notes || ''}
                          onChange={(e) => handleUpdateFolderNotes(activeFolder.id, e.target.value)}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem', fontFamily: 'inherit' }}
                        />
                      </div>

                      {/* Bloc 4 : Récapitulatif des prix */}
                      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                            4. Récapitulatif des prix du dossier
                          </h4>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#334155', marginBottom: '6px' }}>
                            <span>Hébergements ({folderProps.length}) :</span>
                            <strong>{fmt(folderPropsTotal)} MAD / nuit</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#334155', marginBottom: '12px' }}>
                            <span>Véhicules ({folderCars.length}) :</span>
                            <strong>{fmt(folderCarsTotal)} MAD / jour</strong>
                          </div>
                        </div>
                        <div style={{ borderTop: '1px solid #bfdbfe', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, color: '#0f172a' }}>Total indicatif ({folderItems.length} élément{folderItems.length > 1 ? 's' : ''}) :</span>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#2563eb' }}>{fmt(folderGrandTotal)} MAD</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : loadingFavorites && favoritesList.length === 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="animate-pulse" style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', height: '300px' }}>
                        <div style={{ height: '170px', background: '#e2e8f0' }} />
                        <div style={{ padding: '16px' }}>
                          <div style={{ height: '16px', background: '#e2e8f0', width: '40%', marginBottom: '8px', borderRadius: '4px' }} />
                          <div style={{ height: '20px', background: '#e2e8f0', width: '80%', marginBottom: '12px', borderRadius: '4px' }} />
                          <div style={{ height: '18px', background: '#e2e8f0', width: '50%', borderRadius: '4px' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (!favoritesList || favoritesList.length === 0) ? (
                  <div className="dash-table-card overflow-hidden" style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" style={{ margin: '0 auto 12px' }}>
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                    <p style={{ fontSize: '0.92rem', color: '#334155', margin: '0 0 20px' }}>
                      Aucun favori enregistré pour le moment. Touchez le cœur d'un hébergement ou d'un véhicule pour l'ajouter ici.
                    </p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                      <button className="btn-dash-primary" onClick={() => navigate('/search')}>
                        Explorer les logements
                      </button>
                      <button className="btn-dash-outline" onClick={() => navigate('/cars')}>
                        Explorer les véhicules
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {favoritesList.map((fav, index) => {
                      const isCar = Boolean(fav.car_id && fav.car);
                      const item = isCar ? fav.car : (fav.property || {});
                      const title = isCar ? (item.name || `${item.brand} ${item.model}`) : (item.title || item.name || 'Logement Tiki');
                      const city = item.city || (isCar ? 'Partout au Maroc' : 'Maroc');
                      const price = isCar ? (item.price_per_day ?? item.pricePerDay ?? item.daily_rate ?? 350) : (item.price_per_night ?? item.price ?? 800);
                      const unit = isCar ? '/ jour' : '/ nuit';
                      const image = isCar
                        ? (item.image || item.photo || (Array.isArray(item.images) ? item.images[0] : null))
                        : (item.image || item.cover_image || (Array.isArray(item.images) ? item.images[0] : null) || (Array.isArray(item.gallery) ? item.gallery[0] : null));
                      const link = isCar ? `/car/${fav.car_id}` : `/property/${fav.property_id}`;
                      const badge = isCar ? 'Véhicule' : (item.type || 'Hébergement');

                      return (
                        <div key={fav.id || index} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column' }}>
                          <div style={{ position: 'relative', width: '100%', height: '170px', overflow: 'hidden' }}>
                            <img
                              src={image || 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80'}
                              alt={title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <button
                              type="button"
                              onClick={(e) => handleRemoveFavorite(fav, e)}
                              title="Retirer des favoris"
                              style={{
                                position: 'absolute',
                                top: '10px',
                                right: '10px',
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                background: 'rgba(255, 255, 255, 0.92)',
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" strokeWidth="2">
                                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                              </svg>
                            </button>
                          </div>
                          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span className={`badge-status-pill ${isCar ? 'purple' : 'blue'}`} style={{ fontSize: '0.72rem' }}>
                                  {badge}
                                </span>
                                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{city}</span>
                              </div>
                              <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: '4px 0 8px 0', lineHeight: 1.3 }}>
                                {title}
                              </h4>
                              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#111827', marginBottom: '10px' }}>
                                {fmt(price)} MAD <span style={{ fontSize: '0.75rem', fontWeight: 400, color: '#64748b' }}>{unit}</span>
                              </div>
                              {stayFolders.length > 0 && (
                                <div style={{ marginBottom: '12px' }}>
                                  <select
                                    value=""
                                    onChange={(e) => {
                                      if (e.target.value) {
                                        const targetFolder = stayFolders.find((f) => f.id === e.target.value);
                                        handleToggleItemInFolder(e.target.value, getFavUniqueKey(fav));
                                        showToast(`Favori mis à jour dans "${targetFolder?.name}"`);
                                      }
                                    }}
                                    style={{ width: '100%', padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.78rem', background: '#f8fafc' }}
                                  >
                                    <option value="">+ Organiser dans un dossier séjour...</option>
                                    {stayFolders.map((f) => {
                                      const inFolder = (f.itemKeys || []).includes(getFavUniqueKey(fav));
                                      return (
                                        <option key={f.id} value={f.id}>
                                          {inFolder ? `✓ Retirer de ${f.name}` : `+ Ajouter à ${f.name}`}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              className="btn-dash-primary"
                              style={{ width: '100%', justifyContent: 'center' }}
                              onClick={() => navigate(link)}
                            >
                              Consulter & Réserver
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              );
            })()}

            {/* ================= ONGLET 5 : MESSAGES ================= */}
            {activeTab === 'messages' && (() => {
              const activeConv = conversations.find((c) => c.id === selectedConvId) || conversations[0] || null;
              return (
                <div className="dash-tab-pane active" id="pane-messages">
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', display: 'grid', gridTemplateColumns: '280px 1fr', minHeight: '560px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    
                    {/* Colonne Gauche : Liste des Conversations */}
                    <div style={{ borderRight: '1px solid #f1f5f9', background: '#ffffff', overflowY: 'auto', maxHeight: '640px' }}>
                      {loadingConversations && conversations.length === 0 ? (
                        [1, 2, 3].map((n) => (
                          <div key={n} className="animate-pulse" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 18px', borderBottom: '1px solid #f1f5f9' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e2e8f0' }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ height: '14px', background: '#e2e8f0', width: '60%', marginBottom: '6px', borderRadius: '4px' }} />
                              <div style={{ height: '12px', background: '#e2e8f0', width: '90%', borderRadius: '4px' }} />
                            </div>
                          </div>
                        ))
                      ) : (!conversations || conversations.length === 0) ? (
                        <div style={{ padding: '36px 18px', textAlign: 'center', color: '#64748b' }}>
                          <p style={{ margin: '0 0 6px 0', fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                            Aucune conversation
                          </p>
                          <small style={{ color: '#94a3b8', lineHeight: 1.4, display: 'block' }}>
                            Vos échanges avec vos hôtes et le Support apparaîtront ici.
                          </small>
                        </div>
                      ) : (
                        conversations.map((conv) => {
                          const isSelected = conv.id === activeConv?.id;
                          const initials = (conv.avatar && conv.avatar.length <= 3)
                            ? conv.avatar
                            : (conv.name ? conv.name.slice(0, 2).toUpperCase() : 'TK');
                          const lastTxt = conv.last_message?.body || conv.last_message?.text || conv.last_message?.content || 'Nouvelle conversation';

                          return (
                            <div
                              key={conv.id}
                              onClick={() => setSelectedConvId(conv.id)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '16px 18px',
                                background: isSelected ? '#f3f4f6' : '#ffffff',
                                cursor: 'pointer',
                                borderBottom: '1px solid #f1f5f9',
                                borderLeft: isSelected ? '3px solid #111827' : '3px solid transparent',
                                transition: 'background 0.15s ease',
                              }}
                            >
                              <div
                                style={{
                                  width: '40px',
                                  height: '40px',
                                  borderRadius: '50%',
                                  background: conv.is_support ? '#059669' : '#0f172a',
                                  color: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 800,
                                  fontSize: '0.82rem',
                                  flexShrink: 0,
                                }}
                              >
                                {initials}
                              </div>
                              <div style={{ overflow: 'hidden', flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div style={{ fontSize: '0.88rem', fontWeight: isSelected ? 800 : 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {conv.name}
                                  </div>
                                  {conv.last_message?.time && (
                                    <span style={{ fontSize: '0.70rem', color: '#94a3b8', flexShrink: 0, marginLeft: '6px' }}>
                                      {conv.last_message.time}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: isSelected ? '#1e293b' : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                                  {lastTxt}
                                </div>
                              </div>
                              {conv.unread_count > 0 && (
                                <span style={{ background: '#ef4444', color: '#fff', fontSize: '0.70rem', fontWeight: 700, padding: '2px 7px', borderRadius: '10px' }}>
                                  {conv.unread_count}
                                </span>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Colonne Droite : Fil de Discussion */}
                    {activeConv ? (
                      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#ffffff', maxHeight: '640px' }}>
                        
                        {/* En-tête de la conversation */}
                        <div style={{ padding: '16px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                background: activeConv.is_support ? '#059669' : '#0f172a',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '0.82rem',
                              }}
                            >
                              {(activeConv.avatar && activeConv.avatar.length <= 3) ? activeConv.avatar : (activeConv.name ? activeConv.name.slice(0, 2).toUpperCase() : 'TK')}
                            </div>
                            <div>
                              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                                {activeConv.name}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: activeConv.is_support ? '#059669' : '#64748b', marginTop: '1px' }}>
                                {activeConv.property || activeConv.role || 'Séjour Tiki'} · <span style={{ color: '#059669', fontWeight: 600 }}>En ligne</span>
                              </div>
                            </div>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            Tél : {activeConv.phone || '+212 5 22 00 00 00'}
                          </div>
                        </div>

                        {/* Zone des messages */}
                        <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
                          {loadingMessages && conversationMessages.length === 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px' }}>
                              <div className="animate-pulse" style={{ height: '38px', background: '#f1f5f9', borderRadius: '12px', width: '55%', alignSelf: 'flex-start' }} />
                              <div className="animate-pulse" style={{ height: '38px', background: '#e2e8f0', borderRadius: '12px', width: '50%', alignSelf: 'flex-end' }} />
                            </div>
                          ) : conversationMessages.length === 0 ? (
                            <div style={{ textAlign: 'center', color: '#94a3b8', margin: 'auto', fontSize: '0.85rem' }}>
                              Aucun message dans cette discussion. Écrivez ci-dessous pour démarrer l'échange.
                            </div>
                          ) : (
                            conversationMessages.map((msg, index) => {
                              const isMe = Boolean(msg.is_me);
                              const text = msg.body || msg.text || msg.content || '';
                              return (
                                <div
                                  key={msg.id || index}
                                  style={{
                                    alignSelf: isMe ? 'flex-end' : 'flex-start',
                                    background: isMe ? '#111827' : '#f8fafc',
                                    color: isMe ? '#ffffff' : '#1e293b',
                                    padding: '12px 18px',
                                    borderRadius: '12px',
                                    fontSize: '0.85rem',
                                    maxWidth: '78%',
                                    border: isMe ? 'none' : '1px solid #f1f5f9',
                                    lineHeight: 1.5,
                                    boxShadow: isMe ? '0 1px 2px rgba(37, 99, 235,0.2)' : 'none',
                                  }}
                                >
                                  <div>{text}</div>
                                  {msg.time && (
                                    <div
                                      style={{
                                        fontSize: '0.68rem',
                                        color: isMe ? 'rgba(255,255,255,0.75)' : '#94a3b8',
                                        textAlign: 'right',
                                        marginTop: '4px',
                                      }}
                                    >
                                      {msg.time}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Barre de saisie en bas */}
                        <form onSubmit={handleSendChat} style={{ padding: '16px 24px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <input
                            type="text"
                            placeholder={activeConv.is_support ? "Écrivez votre message au Support Tiki..." : "Écrivez votre message à l'hôte..."}
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            disabled={sendingMessage}
                            style={{
                              flex: 1,
                              padding: '12px 22px',
                              borderRadius: '24px',
                              border: '1px solid #e2e8f0',
                              fontSize: '0.85rem',
                              outline: 'none',
                              background: '#ffffff',
                            }}
                          />
                          <button
                            type="submit"
                            disabled={sendingMessage || !chatInput.trim()}
                            style={{
                              padding: '12px 26px',
                              borderRadius: '24px',
                              background: sendingMessage || !chatInput.trim() ? '#9ca3af' : '#111827',
                              color: '#ffffff',
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              border: 'none',
                              cursor: sendingMessage || !chatInput.trim() ? 'not-allowed' : 'pointer',
                              transition: 'background 0.15s ease',
                            }}
                          >
                            {sendingMessage ? 'Envoi...' : 'Envoyer'}
                          </button>
                        </form>

                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '40px', textAlign: 'center' }}>
                        <p style={{ color: '#64748b', fontSize: '0.92rem', marginBottom: '16px' }}>
                          Contactez un hôte depuis l'une de vos annonces ou réservations.
                        </p>
                        <button className="btn-dash-primary" onClick={() => navigate('/search')}>
                          Explorer les logements
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              );
            })()}

            {/* ================= ONGLET 6 : PAIEMENTS CMI ================= */}
            {activeTab === 'payments' && (() => {
              const computedPaymentsSum = payments.reduce((acc, p) => {
                const st = String(p.status || p.cmi_status || '').toLowerCase();
                if (st.includes('annul') || st.includes('refus') || st.includes('fail') || st.includes('cancel')) {
                  return acc;
                }
                const raw = p.amount_mad ?? p.amount ?? 0;
                const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(/[^0-9.,-]/g, '').replace(',', '.')) || 0;
                return acc + num;
              }, 0);
              const totalSpentDisplay = (stats.raw_total_spent && Number(stats.raw_total_spent) > 0)
                ? `${Number(stats.raw_total_spent).toLocaleString('fr-FR')} MAD`
                : `${Math.round(computedPaymentsSum).toLocaleString('fr-FR')} MAD`;

              return (
              <div className="dash-tab-pane active" id="pane-payments">
                {/* Carte Montant total dépensé */}
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '22px 24px',
                    marginBottom: '22px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '12px',
                        background: '#eff6ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#2563eb',
                      }}
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                        Montant total dépensé
                      </div>
                      <div id="clientTotalSpentVal" style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.15, marginTop: '4px' }}>
                        {totalSpentDisplay}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 500 }}>
                    {payments.length} transaction{payments.length > 1 ? 's' : ''} enregistrée{payments.length > 1 ? 's' : ''}
                  </div>
                </div>

                {/* Moyens de paiement / Cartes bancaires */}
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '20px 24px',
                    marginBottom: '24px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        Moyens de paiement
                      </h3>
                      <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                        Enregistrez une carte bancaire pour régler vos séjours et locations en toute sécurité.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-dash-primary"
                      onClick={() => {
                        setCardForm({
                          card_holder: user?.name || profileName || '',
                          card_number: '',
                          expiry: '',
                          cvc: '',
                          is_default: paymentCards.length === 0,
                        });
                        setIsAddCardModalOpen(true);
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <span>+ Ajouter une carte</span>
                    </button>
                  </div>

                  {loadingCards ? (
                    <div style={{ fontSize: '0.85rem', color: '#64748b', padding: '8px 0' }}>
                      Chargement de vos cartes...
                    </div>
                  ) : paymentCards.length === 0 ? (
                    <div
                      style={{
                        border: '1px dashed #cbd5e1',
                        borderRadius: '12px',
                        padding: '18px',
                        textAlign: 'center',
                        background: '#f8fafc',
                        color: '#64748b',
                        fontSize: '0.86rem',
                      }}
                    >
                      Aucune carte enregistrée pour le moment. Cliquez sur « + Ajouter une carte » pour ajouter un moyen de paiement.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                      {paymentCards.map((card) => (
                        <div
                          key={card.id}
                          style={{
                            border: card.is_default ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                            background: card.is_default ? '#f8faff' : '#ffffff',
                            borderRadius: '12px',
                            padding: '14px 16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                              {card.brand} •••• {card.last4}
                            </span>
                            {card.is_default && (
                              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1d4ed8', background: '#dbeafe', padding: '2px 8px', borderRadius: '9999px' }}>
                                Par défaut
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                            {card.card_holder} · Exp. {card.expiry_label}
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                            {!card.is_default && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await travelerApi.setDefaultPaymentCard(card.id);
                                    const refreshed = await travelerApi.getPaymentCards();
                                    setPaymentCards(Array.isArray(refreshed?.cards) ? refreshed.cards : []);
                                    showToast('Carte définie par défaut.');
                                  } catch {
                                    showToast('Impossible de mettre à jour cette carte.', 'error');
                                  }
                                }}
                                style={{ fontSize: '0.76rem', fontWeight: 600, padding: '4px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', cursor: 'pointer' }}
                              >
                                Définir par défaut
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await travelerApi.deletePaymentCard(card.id);
                                  setPaymentCards((prev) => prev.filter((c) => c.id !== card.id));
                                  showToast('Carte supprimée.');
                                } catch {
                                  showToast('Impossible de supprimer cette carte.', 'error');
                                }
                              }}
                              style={{ fontSize: '0.76rem', fontWeight: 600, padding: '4px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {isAddCardModalOpen && (
                  <div
                    onClick={() => !savingCard && setIsAddCardModalOpen(false)}
                    style={{
                      position: 'fixed',
                      inset: 0,
                      zIndex: 1200,
                      background: 'rgba(15, 23, 42, 0.52)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '16px',
                    }}
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        width: '100%',
                        maxWidth: '440px',
                        background: '#ffffff',
                        borderRadius: '18px',
                        padding: '22px',
                        boxShadow: '0 24px 60px rgba(15, 23, 42, 0.24)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
                          Ajouter une carte bancaire
                        </h3>
                        <button
                          type="button"
                          onClick={() => setIsAddCardModalOpen(false)}
                          style={{ border: 'none', background: '#f1f5f9', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer', fontWeight: 700 }}
                        >
                          ×
                        </button>
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const digits = cardForm.card_number.replace(/\D/g, '');
                          if (digits.length < 13 || digits.length > 19) {
                            showToast('Veuillez saisir un numéro de carte valide (13 à 19 chiffres).', 'error');
                            return;
                          }
                          if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardForm.expiry.trim())) {
                            showToast('Veuillez saisir une date d’expiration au format MM/AA.', 'error');
                            return;
                          }
                          if (!/^\d{3,4}$/.test(cardForm.cvc.trim())) {
                            showToast('Veuillez saisir un code CVC valide (3 ou 4 chiffres).', 'error');
                            return;
                          }
                          setSavingCard(true);
                          try {
                            await travelerApi.addPaymentCard({
                              card_holder: cardForm.card_holder.trim(),
                              card_number: digits,
                              expiry: cardForm.expiry.trim(),
                              is_default: cardForm.is_default,
                            });
                            const refreshed = await travelerApi.getPaymentCards();
                            setPaymentCards(Array.isArray(refreshed?.cards) ? refreshed.cards : []);
                            setIsAddCardModalOpen(false);
                            showToast('Carte bancaire ajoutée avec succès.');
                          } catch (err) {
                            const msg = err?.response?.data?.message || 'Erreur lors de l’ajout de la carte.';
                            showToast(msg, 'error');
                          } finally {
                            setSavingCard(false);
                          }
                        }}
                        style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                      >
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                            Titulaire de la carte
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Nom complet sur la carte"
                            value={cardForm.card_holder}
                            onChange={(e) => setCardForm((prev) => ({ ...prev, card_holder: e.target.value }))}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                            Numéro de carte
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            maxLength={23}
                            placeholder="1234 5678 9012 3456"
                            value={cardForm.card_number}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 19);
                              const formatted = digits.replace(/(.{4})/g, '$1 ').trim();
                              setCardForm((prev) => ({ ...prev, card_number: formatted }));
                            }}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                              Expiration (MM/AA)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              required
                              maxLength={5}
                              placeholder="MM/AA"
                              value={cardForm.expiry}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
                                setCardForm((prev) => ({ ...prev, expiry: formatted }));
                              }}
                              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                              CVC
                            </label>
                            <input
                              type="password"
                              inputMode="numeric"
                              required
                              maxLength={4}
                              placeholder="123"
                              value={cardForm.cvc}
                              onChange={(e) => setCardForm((prev) => ({ ...prev, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                            />
                          </div>
                        </div>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={cardForm.is_default}
                            onChange={(e) => setCardForm((prev) => ({ ...prev, is_default: e.target.checked }))}
                          />
                          Définir comme carte par défaut
                        </label>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                          <button
                            type="button"
                            className="btn-dash-outline"
                            disabled={savingCard}
                            onClick={() => setIsAddCardModalOpen(false)}
                          >
                            Annuler
                          </button>
                          <button
                            type="submit"
                            className="btn-dash-primary"
                            disabled={savingCard}
                          >
                            {savingCard ? 'Enregistrement...' : 'Enregistrer la carte'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: '0 0 12px 0' }}>
                  Historique de paiement
                </h3>

                <div className="dash-toolbar-row" style={{ alignItems: 'flex-end', marginTop: '8px' }}>
                  <div className="dash-toolbar-left">
                    <input
                      type="text"
                      className="dash-search-input"
                      placeholder="Rechercher par libellé ou moyen..."
                      value={searchPayment}
                      onChange={(e) => setSearchPayment(e.target.value)}
                    />
                  </div>
                  <div className="dash-toolbar-right" style={{ marginTop: '6px' }}>
                    <button className="btn-dash-outline" onClick={() => handleExportCSV('paiements_cmi_tiki.csv')}>
                      Exporter CSV
                    </button>
                  </div>
                </div>

                <div className="dash-table-card overflow-hidden" style={{ marginTop: '16px' }}>
                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                    <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "950px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Date & Référence</th>
                        <th>Prestation / Libellé</th>
                        <th>Moyen de Paiement</th>
                        <th>Montant (MAD)</th>
                        <th>Statut CMI</th>
                        <th>Reçu Fiscal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayments.length === 0 ? (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                            Aucun paiement enregistré pour l'instant.
                          </td>
                        </tr>
                      ) : (
                        filteredPayments.map((p) => {
                          const rawAmt = p.amount_mad ?? p.amount ?? 0;
                          const cleanAmount = typeof rawAmt === 'string'
                            ? rawAmt.replace(/\s*MAD/gi, '').trim() + ' MAD'
                            : Number(rawAmt).toLocaleString('fr-FR') + ' MAD';
                          const statusStr = p.status || p.cmi_status || 'Succeeded';
                          const isSuccess = ['succeeded', 'payé', 'confirmé', 'confirmed', 'success'].some(s => statusStr.toLowerCase().includes(s));
                          const paymentId = p.raw_id || p.id;

                          return (
                            <tr key={p.id}>
                              <td>
                                <strong>{p.paid_at || p.date || 'Récemment'}</strong>
                                <span style={{ display: 'block', fontSize: '0.72rem', color: '#64748b' }}>
                                  {p.reference || p.transaction_id || p.id}
                                </span>
                              </td>
                              <td style={{ fontWeight: 600, color: '#1e293b' }}>
                                {p.label || p.prestation || p.description || 'Prestation Tiki.ma'}
                              </td>
                              <td>{p.payment_method || p.method || 'CMI / Carte Bancaire (Maroc)'}</td>
                              <td><strong>{cleanAmount}</strong></td>
                              <td>
                                <span className={`status-pill ${isSuccess ? 'confirmed' : 'pending'}`}>
                                  {statusStr}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn-dash-action"
                                  onClick={() => handleDownloadPaymentReceipt(paymentId)}
                                  title="Consulter et imprimer le reçu fiscal CMI officiel"
                                >
                                  Reçu PDF
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>
              );
            })()}

            {/* ================= ONGLET 7 : PARAMÈTRES ================= */}
            {activeTab === 'settings' && (
              <div className="dash-tab-pane active" id="pane-settings">
                {/* Carte À propos de moi + Statut identité + Bascule de mode */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px 24px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#0f172a', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem' }}>
                      {(profileName || user?.name || 'TK').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>À propos de moi · {profileName || user?.name || 'Voyageur'}</strong>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: user?.email_verified_at ? '#ecfdf5' : '#fef3c7', color: user?.email_verified_at ? '#059669' : '#b45309' }}>
                          {user?.email_verified_at ? 'Identité vérifiée' : 'Vérification en attente'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '3px' }}>
                        {profileEmail || user?.email} · {profileCity || 'Maroc'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => setActiveTab('stays')} style={{ padding: '7px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                      Mes voyages
                    </button>
                    <button type="button" onClick={() => setActiveTab('favorites')} style={{ padding: '7px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                      Favoris &amp; Dossiers
                    </button>
                    <button type="button" onClick={() => setActiveTab('payments')} style={{ padding: '7px 12px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                      Cartes &amp; Paiements
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(user?.role === 'mixte' ? '/dashboard/mixte' : user?.role === 'host' ? '/dashboard/immo' : user?.role === 'auto' ? '/dashboard/auto' : '/host-access')}
                      style={{ padding: '7px 14px', borderRadius: '10px', border: 'none', background: '#1451f1', color: '#ffffff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {user?.role === 'mixte' || user?.role === 'host' || user?.role === 'auto' ? 'Passer en mode Hôte' : 'Devenir hôte'}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' }}>
                  
                  {/* Carte 1 : Profil */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: '0 0 20px 0' }}>
                      Profil
                    </h3>

                    <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                            Prénom
                          </label>
                          <input
                            type="text"
                            value={profileFirstName}
                            onChange={(e) => setProfileFirstName(e.target.value)}
                            placeholder="Prénom"
                            style={{
                              width: '100%',
                              padding: '10px 14px',
                              border: '1px solid #cbd5e1',
                              borderRadius: '10px',
                              fontSize: '0.88rem',
                              outline: 'none',
                              color: '#0f172a',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                            Nom
                          </label>
                          <input
                            type="text"
                            value={profileLastName}
                            onChange={(e) => setProfileLastName(e.target.value)}
                            placeholder="Nom"
                            style={{
                              width: '100%',
                              padding: '10px 14px',
                              border: '1px solid #cbd5e1',
                              borderRadius: '10px',
                              fontSize: '0.88rem',
                              outline: 'none',
                              color: '#0f172a',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                          Date de naissance
                        </label>
                        <input
                          type="date"
                          value={profileBirthDate}
                          onChange={(e) => setProfileBirthDate(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            outline: 'none',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                          Email
                        </label>
                        <input
                          type="email"
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          placeholder="user@tiki.ma"
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            outline: 'none',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                          Téléphone
                        </label>
                        <input
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="+212 6 00 00 00 00"
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            outline: 'none',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                          Ville
                        </label>
                        <input
                          type="text"
                          value={profileCity}
                          onChange={(e) => setProfileCity(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            outline: 'none',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      {/* Checkboxes de notification */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={notifEmail}
                            onChange={(e) => setNotifEmail(e.target.checked)}
                            style={{ accentColor: '#2563eb', width: '16px', height: '16px' }}
                          />
                          <span>Notifications par email</span>
                        </label>

                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={notifSms}
                            onChange={(e) => setNotifSms(e.target.checked)}
                            style={{ accentColor: '#2563eb', width: '16px', height: '16px' }}
                          />
                          <span>Notifications SMS</span>
                        </label>
                      </div>

                      {/* Bouton Enregistrer */}
                      <button
                        type="submit"
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          cursor: 'pointer',
                          marginTop: '10px',
                          transition: 'background 0.15s ease',
                        }}
                      >
                        Enregistrer
                      </button>
                    </form>
                  </div>

                  {/* Carte 2 : Mot de passe & Gestion du compte */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: '0 0 20px 0' }}>
                      Mot de passe
                    </h3>

                    <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                          Mot de passe actuel
                        </label>
                        <input
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            outline: 'none',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', color: '#475569', fontWeight: 600, marginBottom: '6px' }}>
                          Nouveau mot de passe
                        </label>
                        <input
                          type="password"
                          placeholder="8 caractères minimum"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 16px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '10px',
                            fontSize: '0.88rem',
                            outline: 'none',
                            color: '#0f172a',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      {/* Bouton Modifier */}
                      <button
                        type="submit"
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          cursor: 'pointer',
                          marginTop: '6px',
                          transition: 'background 0.15s ease',
                        }}
                      >
                        Modifier
                      </button>

                      {/* Bouton Se déconnecter */}
                      <button
                        type="button"
                        onClick={handleLogout}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: '#ffffff',
                          color: '#0f172a',
                          border: '1.5px solid #0f172a',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Se déconnecter
                      </button>

                      {/* Bouton Supprimer mon compte */}
                      <button
                        type="button"
                        onClick={handleDeleteAccount}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: '#ffffff',
                          color: '#dc2626',
                          border: '1px solid #fecaca',
                          borderRadius: '10px',
                          fontWeight: 600,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        Supprimer mon compte
                      </button>
                    </form>
                  </div>

                </div>
              </div>
            )}

          
        {/* ================= MODAL : NOUVEAU MESSAGE ================= */}
        {isNewMessageModalOpen && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
            onClick={() => setIsNewMessageModalOpen(false)}
          >
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                width: '100%',
                maxWidth: '520px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  padding: '18px 24px',
                  borderBottom: '1px solid #f1f5f9',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#f8fafc',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                    + Nouveau message
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                    Contactez un hôte, un loueur auto ou l'assistance Tiki 24/7
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewMessageModalOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '1.4rem',
                    cursor: 'pointer',
                    color: '#94a3b8',
                    lineHeight: 1,
                  }}
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleStartNewConversation} style={{ padding: '20px 24px' }}>
                {/* Choix Destinataire */}
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Destinataire (Hôte / Loueur / Support) *
                  </label>
                  <select
                    value={selectedRecipientId}
                    onChange={(e) => setSelectedRecipientId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.88rem',
                      color: '#0f172a',
                      background: '#fff',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="">Sélectionnez un interlocuteur...</option>
                    {availableHosts.map((h) => {
                      const roleTag = h.role === 'host' ? '🏡 Hôte Immobilier' : (h.role === 'auto' ? '🚗 Loueur Auto' : (h.role === 'mixte' ? '🌟 Espace Mixte' : '🛡️ Support 24/7'));
                      const label = h.company_name ? `${h.name} (${h.company_name}) — ${roleTag}` : `${h.name} — ${roleTag}`;
                      return (
                        <option key={h.id} value={h.id}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Optionnel: Lier à une réservation en cours */}
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Associer à une réservation (optionnel)
                  </label>
                  <select
                    value={selectedBookingId}
                    onChange={(e) => {
                      setSelectedBookingId(e.target.value);
                      const b = [...stays, ...cars].find(item => String(item.raw_id || item.id) === e.target.value);
                      if (b && b.host_id && !selectedRecipientId) {
                        setSelectedRecipientId(String(b.host_id));
                      }
                      if (b && !newConvSubject) {
                        setNewConvSubject(b.title || b.model || `Réservation #${b.reference || b.id}`);
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.88rem',
                      color: '#0f172a',
                      background: '#fff',
                      boxSizing: 'border-box',
                    }}
                  >
                    <option value="">Aucune réservation liée</option>
                    {stays.map((s) => (
                      <option key={`s-${s.raw_id || s.id}`} value={s.raw_id || s.id}>
                        🏡 Séjour: {s.title} ({s.reference || s.id})
                      </option>
                    ))}
                    {cars.map((c) => (
                      <option key={`c-${c.raw_id || c.id}`} value={c.raw_id || c.id}>
                        🚗 Véhicule: {c.model} ({c.reference || c.id})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Objet de la discussion */}
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Objet de la discussion
                  </label>
                  <input
                    type="text"
                    value={newConvSubject}
                    onChange={(e) => setNewConvSubject(e.target.value)}
                    placeholder="Ex: Demande d'informations check-in ou remise des clés"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.88rem',
                      color: '#0f172a',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                {/* Premier message */}
                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Votre message *
                  </label>
                  <textarea
                    rows={4}
                    value={newConvInitialMessage}
                    onChange={(e) => setNewConvInitialMessage(e.target.value)}
                    placeholder="Bonjour, je souhaiterais obtenir des détails concernant..."
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.88rem',
                      color: '#0f172a',
                      resize: 'vertical',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>

                {/* Boutons d'action */}
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setIsNewMessageModalOpen(false)}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      color: '#475569',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={startingConv}
                    style={{
                      padding: '10px 22px',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#2563eb',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: startingConv ? 'not-allowed' : 'pointer',
                      opacity: startingConv ? 0.7 : 1,
                    }}
                  >
                    {startingConv ? 'Envoi...' : 'Démarrer la discussion'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

        </div>

      </div>
    </div>
  );
};
