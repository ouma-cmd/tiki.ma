import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';
import { dashboardApi, messagesApi } from '../../services/api';
import { useRealtimeChat } from '../../hooks/useRealtimeChat';

export const MixteDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [conversationsList, setConversationsList] = useState([]);
  const [selectedConvoId, setSelectedConvoId] = useState(null);
  const [convoMessages, setConvoMessages] = useState([]);
  const [newMsgText, setNewMsgText] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [overviewData, setOverviewData] = useState(null);
  const [roleCardsData, setRoleCardsData] = useState(null);
  const [revenueChartData, setRevenueChartData] = useState([]);
  const [agendaData, setAgendaData] = useState(null);
  const [immoData, setImmoData] = useState({ properties: [], bookings: [] });
  const [autoData, setAutoData] = useState({ vehicles: [], bookings: [] });
  const [unifiedCalendar, setUnifiedCalendar] = useState([]);
  const [travels, setTravels] = useState([]);
  const [hostPropertiesList, setHostPropertiesList] = useState([]);
  const [hostPropertiesSummary, setHostPropertiesSummary] = useState(null);
  const [editModalProperty, setEditModalProperty] = useState(null);
  const [editFormData, setEditFormData] = useState({ title: '', city: '', type: '', price: 1000, status: 'Actif' });
  const [savingProperty, setSavingProperty] = useState(false);
  const [scheduleModalProperty, setScheduleModalProperty] = useState(null);
  const [scheduleData, setScheduleData] = useState(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [fleetVehiclesList, setFleetVehiclesList] = useState([]);
  const [fleetSummary, setFleetSummary] = useState(null);
  const [manageModalVehicle, setManageModalVehicle] = useState(null);
  const [manageFormData, setManageFormData] = useState({ daily_rate: 450, cmi_deposit: 10000, airport_hub: 'Marrakech RAK', category: 'SUV Tout-Terrain', status: 'Actif' });
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [trackingModalVehicle, setTrackingModalVehicle] = useState(null);
  const [trackingData, setTrackingData] = useState(null);
  const [loadingTracking, setLoadingTracking] = useState(false);
  const [maintenanceModalVehicle, setMaintenanceModalVehicle] = useState(null);
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const [clientTripsList, setClientTripsList] = useState([]);
  const [clientTripsSummary, setClientTripsSummary] = useState(null);
  const [viewDocTrip, setViewDocTrip] = useState(null);
  const [docModalData, setDocModalData] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [showNewTripModal, setShowNewTripModal] = useState(false);
  const [submittingTrip, setSubmittingTrip] = useState(false);
  const [newTripFormData, setNewTripFormData] = useState({
    destination_or_asset: 'Riad Kasbah Oasis — Palmeraie Ouarzazate',
    category_type: 'Hébergement Riad/Villa',
    arrival_date: '2026-12-25',
    departure_date: '2026-12-30',
    total_price: 3500,
    guests_count: 2,
    pickup_location: 'Marrakech Médina'
  });
  const [calendarMonth, setCalendarMonth] = useState('2026-11');
  const [calendarStream, setCalendarStream] = useState('all');
  const [calendarData, setCalendarData] = useState(null);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [dayModalDate, setDayModalDate] = useState(null);
  const [dayModalEvents, setDayModalEvents] = useState([]);
  const [loadingDayDetails, setLoadingDayDetails] = useState(false);
  const [financesData, setFinancesData] = useState(null);
  const [loadingFinances, setLoadingFinances] = useState(false);
  const [accountSettings, setAccountSettings] = useState(null);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [verifyingAccreditations, setVerifyingAccreditations] = useState(false);
  const [bankFormData, setBankFormData] = useState({
    bank_name: '',
    rib: '',
  });

  // Mémorisation des onglets déjà chargés pour éviter les requêtes répétitives
  const [loadedTabs, setLoadedTabs] = useState({ overview: false });
  const [loadingTab, setLoadingTab] = useState(false);

  // 1. Chargement initial ultra-rapide : Ne requêter QUE l'Overview au montage / F5
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    dashboardApi.getConsolidatedOverview()
      .then((resOverview) => {
        if (!isMounted || !resOverview) return;
        setOverviewData(resOverview);
        if (resOverview.kpis) setKpis(resOverview.kpis);
        if (resOverview.roles || resOverview.role_cards) {
          setRoleCardsData(resOverview.roles || resOverview.role_cards);
        }
        if (resOverview.chart || resOverview.revenue_chart) {
          const c = resOverview.chart || resOverview.revenue_chart;
          setRevenueChartData(c.chart || (Array.isArray(c) ? c : []));
        }
        if (resOverview.agenda) {
          setAgendaData(resOverview.agenda);
          if (resOverview.agenda.events || resOverview.agenda.agenda) {
            setUnifiedCalendar(resOverview.agenda.events || resOverview.agenda.agenda || []);
          }
        }
        setLoadedTabs((prev) => ({ ...prev, overview: true }));
      })
      .catch((err) => {
        console.warn('API Consolidated Overview:', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  // 2. Chargement différé et ciblé (Lazy Loading) déclenché uniquement quand on clique sur un onglet
  const loadTabData = async (tabName) => {
    if (loadedTabs[tabName]) return;
    setLoadingTab(true);
    try {
      if (tabName === 'properties') {
        const res = await dashboardApi.getHostProperties();
        if (res) {
          setHostPropertiesList(res.properties || []);
          setHostPropertiesSummary(res.summary || null);
        }
      } else if (tabName === 'vehicles') {
        const res = await dashboardApi.getFleetVehicles();
        if (res) {
          setFleetVehiclesList(res.vehicles || []);
          setFleetSummary(res.summary || null);
        }
      } else if (tabName === 'travels') {
        const res = await dashboardApi.getClientTrips();
        if (res) {
          setClientTripsList(res.trips || []);
          setClientTripsSummary(res.summary || null);
          setTravels(res.trips || []);
        }
      } else if (tabName === 'calendar') {
        const res = await dashboardApi.getMasterCalendar({ month: calendarMonth, stream: calendarStream });
        if (res) setCalendarData(res);
      } else if (tabName === 'finances') {
        const res = await dashboardApi.getConsolidatedFinances();
        if (res) setFinancesData(res);
      } else if (tabName === 'account') {
        const res = await dashboardApi.getConsolidatedAccountSettings();
        if (res) {
          setAccountSettings(res);
          if (res.bank_account) {
            setBankFormData({
              bank_name: res.bank_account.bank_name || 'Attijariwafa Bank Maroc',
              rib: res.bank_account.rib_formatted || res.bank_account.rib || '',
            });
          }
        }
      } else if (tabName === 'messages') {
        await fetchMixteConversations();
      }
      setLoadedTabs((prev) => ({ ...prev, [tabName]: true }));
    } catch (err) {
      console.warn(`[Mixte] Erreur chargement onglet ${tabName}:`, err);
    } finally {
      setLoadingTab(false);
    }
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    loadTabData(newTab);
  };

  // Chargement des conversations réelles du compte Mixte 3-en-1 (GET /api/conversations)
  const fetchMixteConversations = async () => {
    try {
      const res = await messagesApi.getConversations();
      const list = res?.conversations || (Array.isArray(res) ? res : []);
      setConversationsList(list);
      if (list.length > 0) {
        setSelectedConvoId((prev) => {
          if (prev && list.some(c => c.id === prev)) return prev;
          return list[0].id;
        });
      }
    } catch (e) {
      console.warn('[Mixte] Erreur chargement conversations:', e);
    }
  };

  useEffect(() => {
    if (!loadedTabs.messages && activeTab !== 'messages') return;
    fetchMixteConversations();
    const interval = setInterval(fetchMixteConversations, 10000);
    return () => clearInterval(interval);
  }, [user, activeTab, loadedTabs.messages]);

  // Chargement des messages du fil actif
  useEffect(() => {
    if (!selectedConvoId) {
      setConvoMessages([]);
      return;
    }
    let isMounted = true;
    const fetchActiveMessages = async () => {
      try {
        setLoadingMessages(true);
        const res = await messagesApi.getConversationById(selectedConvoId);
        const msgs = res?.messages || (Array.isArray(res) ? res : []);
        if (isMounted) setConvoMessages(msgs);
      } catch (e) {
        console.warn('[Mixte] Erreur messages:', e);
      } finally {
        if (isMounted) setLoadingMessages(false);
      }
    };
    fetchActiveMessages();
    const msgInterval = setInterval(fetchActiveMessages, 6000);
    return () => {
      isMounted = false;
      clearInterval(msgInterval);
    };
  }, [selectedConvoId]);

  // Synchronisation temps réel WebSockets via Laravel Reverb & Echo
  useRealtimeChat({
    activeConversationId: selectedConvoId,
    userId: user?.id,
    onMessageReceived: (incoming) => {
      if (Number(incoming.conversation_id) === Number(selectedConvoId)) {
        setConvoMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          const isMe = user?.id && Number(incoming.sender_id) === Number(user.id);
          return [
            ...prev,
            {
              id: incoming.id || Date.now(),
              conversation_id: selectedConvoId,
              sender_id: incoming.sender_id,
              body: incoming.body || incoming.content || incoming.text,
              text: incoming.body || incoming.content || incoming.text,
              content: incoming.body || incoming.content || incoming.text,
              is_me: isMe,
              isHost: isMe,
              time: incoming.time || 'À l’instant',
              created_at: incoming.created_at || new Date().toISOString(),
              is_read: true,
            },
          ];
        });
      }

      setConversationsList((prev) =>
        prev.map((c) => {
          if (Number(c.id) === Number(incoming.conversation_id)) {
            return {
              ...c,
              last_message: {
                text: incoming.body || incoming.content || incoming.text,
                body: incoming.body || incoming.content || incoming.text,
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
        showToast(`Nouveau message de ${notif?.sender_name || 'un interlocuteur'}`);
      }
    },
  });

  const handleSendMixteMessage = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = newMsgText.trim();
    if (!text || !selectedConvoId) return;

    const optMsg = {
      id: Date.now(),
      conversation_id: selectedConvoId,
      sender_id: user?.id,
      body: text,
      text: text,
      content: text,
      is_me: true,
      isHost: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      created_at: new Date().toISOString(),
      is_read: false,
    };

    setConvoMessages((prev) => [...prev, optMsg]);
    setNewMsgText('');

    try {
      await messagesApi.sendConversationMessage(selectedConvoId, { body: text });
      fetchMixteConversations();
    } catch (err) {
      console.warn('[handleSendMixteMessage] Erreur:', err);
      showToast("Erreur lors de l'envoi du message", 'error');
    }
  };

  const handleOpenEditProperty = (prop) => {
    setEditModalProperty(prop);
    const rawPrice = prop.price_raw || parseFloat(String(prop.price || '').replace(/[^\d.]/g, '')) || 1000;
    setEditFormData({
      title: prop.title || prop.name || '',
      city: prop.city || '',
      type: prop.type || prop.property_type || '',
      price: rawPrice,
      status: prop.status || 'Actif',
    });
  };

  const handleSaveProperty = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editModalProperty) return;
    setSavingProperty(true);
    try {
      const res = await dashboardApi.updateHostProperty(editModalProperty.id, editFormData);
      showToast('Hébergement mis à jour avec succès.', 'success');
      const updated = res?.property || {
        ...editModalProperty,
        ...editFormData,
        price: `${editFormData.price} MAD`,
        isMaint: editFormData.status === 'Maintenance',
        action: editFormData.status === 'Maintenance' ? 'Planning' : 'Modifier',
      };
      setHostPropertiesList((prev) =>
        prev.map((p) => (p.id === editModalProperty.id ? { ...p, ...updated } : p))
      );
      setEditModalProperty(null);
    } catch (err) {
      console.error('[Mixte] Erreur mise à jour hébergement:', err);
      showToast("Erreur lors de la mise à jour de l'hébergement", 'error');
    } finally {
      setSavingProperty(false);
    }
  };

  const handleOpenSchedule = async (prop) => {
    setScheduleModalProperty(prop);
    setLoadingSchedule(true);
    setScheduleData(null);
    try {
      const res = await dashboardApi.getHostPropertySchedule(prop.id);
      setScheduleData(res);
    } catch (err) {
      console.error('[Mixte] Erreur planning hébergement:', err);
      showToast("Impossible de charger le planning de cet hébergement", 'error');
    } finally {
      setLoadingSchedule(false);
    }
  };

  const handleOpenManageVehicle = (veh) => {
    setManageModalVehicle(veh);
    const rawRate = veh.daily_rate_raw || parseFloat(String(veh.daily_rate || veh.price || '').replace(/[^\d.]/g, '')) || 450;
    const rawDep = veh.cmi_deposit_raw || parseFloat(String(veh.cmi_deposit || veh.deposit || '').replace(/[^\d.]/g, '')) || 10000;
    setManageFormData({
      daily_rate: rawRate,
      cmi_deposit: rawDep,
      airport_hub: veh.airport_hub || veh.hub || 'Marrakech RAK',
      category: veh.category || veh.cat || 'SUV Tout-Terrain',
      status: veh.status || 'Actif',
    });
  };

  const handleSaveManageVehicle = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!manageModalVehicle) return;
    setSavingVehicle(true);
    try {
      await dashboardApi.updateFleetVehicle(manageModalVehicle.id, manageFormData);
      showToast('Paramètres du véhicule enregistrés.', 'success');
      const isRented = manageFormData.status === 'En location';
      const isMaint = manageFormData.status === 'En révision';
      const updated = {
        ...manageModalVehicle,
        ...manageFormData,
        daily_rate: `${manageFormData.daily_rate} MAD`,
        price: `${manageFormData.daily_rate} MAD`,
        cmi_deposit: `${manageFormData.cmi_deposit} MAD`,
        deposit: `${manageFormData.cmi_deposit} MAD`,
        status: manageFormData.status,
        statusBg: isRented ? '#eff6ff' : isMaint ? '#fff7ed' : '#ecfdf5',
        statusColor: isRented ? '#2563eb' : isMaint ? '#ea580c' : '#059669',
        action: isRented ? 'Suivi' : isMaint ? 'Entretien' : 'Gérer',
        is_rented: isRented,
        is_maintenance: isMaint,
      };
      setFleetVehiclesList((prev) =>
        prev.map((v) => (v.id === manageModalVehicle.id ? updated : v))
      );
      setManageModalVehicle(null);
    } catch (err) {
      console.error('[Mixte] Erreur mise à jour véhicule:', err);
      showToast("Erreur lors de la mise à jour du véhicule", 'error');
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleOpenTracking = async (veh) => {
    setTrackingModalVehicle(veh);
    setLoadingTracking(true);
    setTrackingData(null);
    try {
      const res = await dashboardApi.getFleetVehicleTracking(veh.id);
      setTrackingData(res);
    } catch (err) {
      console.error('[Mixte] Erreur suivi véhicule:', err);
      showToast("Impossible de charger le dossier de suivi", 'error');
    } finally {
      setLoadingTracking(false);
    }
  };

  const handleOpenMaintenance = (veh) => {
    setMaintenanceModalVehicle(veh);
  };

  const handleToggleMaintenance = async () => {
    if (!maintenanceModalVehicle) return;
    setSavingMaintenance(true);
    try {
      const res = await dashboardApi.toggleFleetVehicleMaintenance(maintenanceModalVehicle.id, { action: 'toggle' });
      showToast(res?.message || 'Statut d\'entretien mis à jour', 'success');
      const newStatus = res?.new_status || 'Actif';
      const isMaint = newStatus === 'En révision';
      setFleetVehiclesList((prev) =>
        prev.map((v) =>
          v.id === maintenanceModalVehicle.id
            ? {
                ...v,
                status: newStatus,
                statusBg: isMaint ? '#fff7ed' : '#ecfdf5',
                statusColor: isMaint ? '#ea580c' : '#059669',
                action: isMaint ? 'Entretien' : 'Gérer',
                is_maintenance: isMaint,
              }
            : v
        )
      );
      setMaintenanceModalVehicle(null);
    } catch (err) {
      console.error('[Mixte] Erreur bascule entretien:', err);
      showToast("Erreur lors de la modification de l'entretien", 'error');
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleExportFleetReport = (format = 'pdf') => {
    try {
      const url = dashboardApi.getFleetVehiclesReportUrl(format);
      window.open(url, '_blank');
      showToast(`Rapport flotte automobile généré (${format.toUpperCase()})`, 'success');
    } catch {
      showToast("Erreur lors de l'export du rapport", 'error');
    }
  };

  const handleExportHostPropertiesReport = (format = 'pdf') => {
    try {
      const url = dashboardApi.getHostPropertiesReportUrl(format);
      window.open(url, '_blank');
      showToast(`Rapport hébergements généré (${format.toUpperCase()})`, 'success');
    } catch {
      showToast("Erreur lors de l'export du rapport", 'error');
    }
  };

  const handleExportClientTrips = (format = 'pdf') => {
    try {
      const url = dashboardApi.getClientTripsReportUrl(format);
      window.open(url, '_blank');
      showToast(`Relevé voyages généré (${format.toUpperCase()})`, 'success');
    } catch {
      showToast("Erreur lors de l'export des voyages", 'error');
    }
  };

  const handleOpenDocument = async (trip) => {
    setViewDocTrip(trip);
    setLoadingDoc(true);
    setDocModalData(null);
    try {
      const isCar = trip.is_car || trip.category_type?.includes('Auto') || trip.type?.includes('Auto');
      const res = isCar
        ? await dashboardApi.getClientTripContract(trip.id)
        : await dashboardApi.getClientTripVoucher(trip.id);
      setDocModalData(isCar ? res?.contract : res?.voucher);
    } catch (err) {
      console.error('[Mixte] Erreur chargement document officiel:', err);
      showToast('Impossible de charger le document officiel', 'error');
    } finally {
      setLoadingDoc(false);
    }
  };

  const handleCreateNewTrip = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSubmittingTrip(true);
    try {
      const res = await dashboardApi.createClientTrip(newTripFormData);
      if (res?.data?.success || res?.success) {
        showToast('Nouvelle réservation enregistrée avec succès !', 'success');
        setShowNewTripModal(false);
        const created = res.data?.trip || res.trip;
        if (created) {
          setClientTripsList((prev) => [created, ...prev]);
          setTravels((prev) => [created, ...prev]);
        }
        const fresh = await dashboardApi.getClientTrips();
        if (fresh?.trips) {
          setClientTripsList(fresh.trips);
          setTravels(fresh.trips);
          setClientTripsSummary(fresh.summary);
        }
      }
    } catch (err) {
      console.error('[Mixte] Erreur création réservation:', err);
      showToast(err.response?.data?.message || 'Erreur lors de la réservation', 'error');
    } finally {
      setSubmittingTrip(false);
    }
  };

  const handleExportReport = (format = 'pdf') => {
    try {
      const url = dashboardApi.getConsolidatedReportUrl(format);
      window.open(url, '_blank');
      showToast(`Rapport global consolidé 3-en-1 généré (${format.toUpperCase()})`, 'success');
    } catch (e) {
      showToast("Erreur lors de l'export du rapport", 'error');
    }
  };

  const fetchMasterCalendarData = async (month, stream) => {
    setLoadingCalendar(true);
    try {
      const res = await dashboardApi.getMasterCalendar({ month, stream });
      if (res) {
        setCalendarData(res);
      }
    } catch (err) {
      console.error('[Mixte] Erreur chargement calendrier maître:', err);
      showToast('Impossible de charger le calendrier unifié', 'error');
    } finally {
      setLoadingCalendar(false);
    }
  };

  const handlePrevMonth = () => {
    try {
      const [year, month] = calendarMonth.split('-').map(Number);
      const prevDate = new Date(year, month - 2, 1);
      const prevStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      setCalendarMonth(prevStr);
      fetchMasterCalendarData(prevStr, calendarStream);
    } catch (e) {
      console.error(e);
    }
  };

  const handleNextMonth = () => {
    try {
      const [year, month] = calendarMonth.split('-').map(Number);
      const nextDate = new Date(year, month, 1);
      const nextStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
      setCalendarMonth(nextStr);
      fetchMasterCalendarData(nextStr, calendarStream);
    } catch (e) {
      console.error(e);
    }
  };

  const handleStreamChange = (newStream) => {
    setCalendarStream(newStream);
    fetchMasterCalendarData(calendarMonth, newStream);
    const streamNames = {
      all: 'Tous les flux',
      immo: 'Hébergements uniquement',
      auto: 'Flotte auto uniquement',
      trips: 'Mes séjours personnels',
      maintenance: 'Maintenance uniquement'
    };
    showToast(`Filtre actif : ${streamNames[newStream] || newStream}`, 'success');
  };

  const handleOpenDayDetails = async (dayObj) => {
    if (!dayObj) return;
    setDayModalDate(dayObj.date || `Jour ${dayObj.day}`);
    setDayModalEvents(dayObj.all_events || []);
    setLoadingDayDetails(true);
    try {
      if (dayObj.date) {
        const res = await dashboardApi.getMasterCalendarDay(dayObj.date);
        if (res?.events) {
          setDayModalEvents(res.events);
        }
      }
    } catch (err) {
      console.error('[Mixte] Erreur détails journée calendrier:', err);
    } finally {
      setLoadingDayDetails(false);
    }
  };

  const handleVerifyAccreditations = async () => {
    setVerifyingAccreditations(true);
    try {
      const res = await dashboardApi.verifyConsolidatedAccreditations();
      showToast(res?.message || "Vos accréditations multi-rôles sont valides jusqu'en novembre 2027.", 'success');
      if (res?.accreditations) {
        setAccountSettings((prev) => ({
          ...prev,
          security: {
            ...prev?.security,
            last_verified_at: res.verified_at || new Date().toISOString(),
          },
        }));
      }
    } catch (err) {
      console.error('[Mixte] Erreur vérification accréditations:', err);
      showToast("Erreur lors de la vérification des accréditations", 'error');
    } finally {
      setVerifyingAccreditations(false);
    }
  };

  const handleSaveAccountSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await dashboardApi.updateConsolidatedAccountSettings(bankFormData);
      showToast(res?.message || 'Paramètres du compte bancaire enregistrés avec succès.', 'success');
      if (res?.bank_account) {
        setBankFormData({
          bank_name: res.bank_account.bank_name,
          rib: res.bank_account.rib,
        });
        setAccountSettings((prev) => ({
          ...prev,
          bank_account: res.bank_account,
        }));
      }
    } catch (err) {
      console.error('[Mixte] Erreur sauvegarde paramètres:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Erreur lors de la sauvegarde du compte';
      showToast(errMsg, 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleExportAccountReport = (format = 'pdf') => {
    try {
      const url = dashboardApi.getConsolidatedAccountSettingsExportUrl(format);
      window.open(url, '_blank');
      showToast(`Relevé des droits & accréditations généré (${format.toUpperCase()})`, 'success');
    } catch {
      showToast("Erreur lors de l'export du relevé", 'error');
    }
  };

  const handleDownloadAttestationPdf = () => {
    try {
      const url = dashboardApi.getConsolidatedFinancesAttestationUrl();
      window.open(url, '_blank');
      showToast('Attestation comptable officielle ouverte (PDF)', 'success');
    } catch {
      showToast("Erreur lors de l'ouverture de l'attestation", 'error');
    }
  };

  const handleExportFinancesReport = (format = 'pdf') => {
    try {
      const url = dashboardApi.getConsolidatedFinancesExportUrl(format);
      window.open(url, '_blank');
      showToast(`Relevé financier exporté (${format.toUpperCase()})`, 'success');
    } catch {
      showToast("Erreur lors de l'export du relevé financier", 'error');
    }
  };

  const handleExportCalendarReport = (format = 'pdf') => {
    try {
      const url = dashboardApi.getMasterCalendarExportUrl(calendarMonth, calendarStream, format);
      window.open(url, '_blank');
      showToast(`Planning calendrier maître généré (${format.toUpperCase()})`, 'success');
    } catch {
      showToast("Erreur lors de l'export du calendrier", 'error');
    }
  };

  const displayUserName =
    user?.name ||
    overviewData?.user?.name ||
    (user?.email ? user.email.split('@')[0] : 'Mon espace');

  const globalRating = overviewData?.kpis?.average_rating || overviewData?.rating || null;
  const isImmoVerified = Boolean(accountSettings?.roles?.immo?.verified);
  const isAutoVerified = Boolean(accountSettings?.roles?.auto?.verified);

  const tabTitles = {
    overview: {
      title: `Bonjour, ${displayUserName}`,
      sub: 'Compte unique multi-rôles : cumulez vos rôles client voyageur, conciergerie immobilière et agence de location automobile.'
    },
    properties: {
      title: 'Mes Biens Immobiliers (Hôte)',
      sub: 'Gestion centralisée de votre parc de logements, villas et riads en conciergerie.'
    },
    vehicles: {
      title: 'Ma Flotte de Véhicules (Loueur)',
      sub: 'Suivi des véhicules de location, disponibilités et opérations aéroportuaires.'
    },
    travels: {
      title: 'Mes Séjours & Locations (Voyageur)',
      sub: 'Vos réservations de séjours et locations en tant que voyageur client.'
    },
    calendar: {
      title: 'Calendrier Mixte Unifié',
      sub: 'Vue synchronisée multi-métiers : réservations immobilières et rotations auto.'
    },
    finances: {
      title: 'Finances Unifiées & Versements',
      sub: 'Consolidation des revenus hébergement, flotte auto et solde net à reverser.'
    },
    messages: {
      title: 'Messages Multi-Flux',
      sub: 'Boîte de réception centralisée : voyageurs, locataires de véhicules et conciergerie.'
    },
    account: {
      title: 'Rôles & Paramètres Partenaire',
      sub: 'Configuration des accès multi-rôles, notifications et compte bancaire séquestre.'
    }
  };

  return (
    <div className="page-view active min-h-screen bg-[#f8fafc] w-full" id="view-mixed-dashboard">
      <div className="w-full py-6 dash-page-container" style={{ paddingLeft: '32px', paddingRight: '32px', paddingTop: '36px' }}>
        
        <div className="dash-split-layout" style={{ paddingTop: 0 }}>
          
          {/* Colonne Gauche : Sidebar Navigation Profil Mixte */}
          <aside className="dash-sidebar">
            <nav className="dash-sidebar-nav">
              <button
                type="button"
                className={`dash-side-link ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => handleTabChange('overview')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
                <span>Vue Consolidée 360°</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'properties' ? 'active' : ''}`}
                onClick={() => handleTabChange('properties')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span>Mes Biens (Hôte)</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'vehicles' ? 'active' : ''}`}
                onClick={() => handleTabChange('vehicles')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 17h14v-5l-2-6H7L5 12v5z" />
                  <circle cx="7.5" cy="17.5" r="2.5" />
                  <circle cx="16.5" cy="17.5" r="2.5" />
                </svg>
                <span>Ma Flotte (Loueur)</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'travels' ? 'active' : ''}`}
                onClick={() => handleTabChange('travels')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
                <span>Mes Voyages (Client)</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'calendar' ? 'active' : ''}`}
                onClick={() => handleTabChange('calendar')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>Calendrier Maître</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'finances' ? 'active' : ''}`}
                onClick={() => handleTabChange('finances')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                <span>Finances Unifiées</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'messages' ? 'active' : ''}`}
                onClick={() => handleTabChange('messages')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Messages Multi-Flux</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'account' ? 'active' : ''}`}
                onClick={() => handleTabChange('account')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>Rôles & Paramètres</span>
              </button>
            </nav>

            {/* Sélecteur rapide de bascule de rôle (Mode Switcher) */}
            <div style={{ marginTop: '24px', padding: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                BASCULE RAPIDE DE RÔLE
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/client')}
                  className="btn-dash-action"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.8rem', background: '#fff', gap: '8px', padding: '8px 12px' }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                  Mode Voyageur (Client)
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/immo')}
                  className="btn-dash-action"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.8rem', background: '#fff', gap: '8px', padding: '8px 12px' }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#1451f1', display: 'inline-block' }}></span>
                  Mode Hôte Immobilier
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/auto')}
                  className="btn-dash-action"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.8rem', background: '#fff', gap: '8px', padding: '8px 12px' }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0284c7', display: 'inline-block' }}></span>
                  Mode Loueur Auto
                </button>
              </div>
            </div>
          </aside>

          {/* Colonne Droite : Contenu Principal Profil Mixte */}
          <main className="dash-main-content min-w-0 flex-1 overflow-x-hidden">
            
            {/* En-tête Profil Mixte avec badges de cumul des 3 rôles */}
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <span className="badge-status-pill" style={{ background: '#f3e8ff', color: '#7c3aed', fontWeight: 800, border: '1px solid #d8b4fe' }}>
                  Profil Mixte
                </span>
                <span className="badge-status-pill green">Client</span>
                <span className="badge-status-pill blue">
                  {isImmoVerified ? 'Hôte Immo Certifié' : 'Hôte Immo'}
                </span>
                <span className="badge-status-pill" style={{ background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' }}>
                  {isAutoVerified ? 'Loueur Auto Agréé' : 'Loueur Auto'}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                  {globalRating ? (
                    <>
                      Note globale {globalRating}{' '}
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1.5" style={{ display: 'inline-block', verticalAlign: '-1px', marginLeft: '2px' }}>
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </>
                  ) : (
                    'Note globale : — · Nouveau profil'
                  )}
                </span>
              </div>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
                Bonjour, {displayUserName}
              </h1>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 10px 0' }}>
                Compte unique multi-rôles · Cumul des droits client voyageur, conciergerie immobilière et agence de location automobile.
              </p>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => handleExportReport('pdf')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    background: '#ffffff',
                    border: '1.5px solid #0f172a',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    cursor: 'pointer',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Rapport Global PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportReport('csv')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    background: '#f8fafc',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#334155',
                    cursor: 'pointer',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* ================= ONGLET 1 : VUE CONSOLIDÉE 360° ================= */}
            {activeTab === 'overview' && (
              <div className="dash-tab-pane active" id="mixed-pane-overview">
                
                {loading ? (
                  /* Squelette de chargement propre (Skeleton Loader) pendant le fetch initial */
                  <div>
                    {/* Squelette des 4 KPIs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                          <div className="tiki-skeleton" style={{ width: '36px', height: '36px', borderRadius: '10px', marginBottom: '14px' }}></div>
                          <div className="tiki-skeleton" style={{ width: '65%', height: '28px', borderRadius: '6px', marginBottom: '8px' }}></div>
                          <div className="tiki-skeleton" style={{ width: '85%', height: '14px', borderRadius: '4px', marginBottom: '6px' }}></div>
                          <div className="tiki-skeleton" style={{ width: '50%', height: '12px', borderRadius: '4px' }}></div>
                        </div>
                      ))}
                    </div>

                    {/* Squelette des 3 Casquettes */}
                    <div style={{ marginBottom: '24px' }}>
                      <div className="tiki-skeleton" style={{ width: '220px', height: '18px', marginBottom: '14px', borderRadius: '4px' }}></div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                        {[1, 2, 3].map((i) => (
                          <div key={i} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', minHeight: '190px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <div className="tiki-skeleton" style={{ width: '130px', height: '22px', borderRadius: '12px' }}></div>
                                <div className="tiki-skeleton" style={{ width: '55px', height: '18px', borderRadius: '6px' }}></div>
                              </div>
                              <div className="tiki-skeleton" style={{ width: '50%', height: '24px', borderRadius: '6px', marginBottom: '8px' }}></div>
                              <div className="tiki-skeleton" style={{ width: '90%', height: '14px', borderRadius: '4px', marginBottom: '6px' }}></div>
                              <div className="tiki-skeleton" style={{ width: '75%', height: '14px', borderRadius: '4px' }}></div>
                            </div>
                            <div className="tiki-skeleton" style={{ width: '100%', height: '38px', borderRadius: '8px', marginTop: '16px' }}></div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Squelette du Graphique */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <div className="tiki-skeleton" style={{ width: '260px', height: '20px', borderRadius: '6px' }}></div>
                        <div className="tiki-skeleton" style={{ width: '180px', height: '16px', borderRadius: '6px' }}></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', alignItems: 'flex-end', height: '160px', paddingTop: '20px' }}>
                        {[45, 65, 90, 75, 82, 105].map((h, i) => (
                          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '8px' }}>
                            <div className="tiki-skeleton" style={{ width: '45px', height: '14px', borderRadius: '4px' }}></div>
                            <div className="tiki-skeleton" style={{ width: '28px', height: `${h}px`, borderRadius: '4px' }}></div>
                            <div className="tiki-skeleton" style={{ width: '32px', height: '12px', borderRadius: '4px' }}></div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Squelette du Tableau Agenda */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px' }}>
                      <div className="tiki-skeleton" style={{ width: '240px', height: '20px', marginBottom: '16px', borderRadius: '6px' }}></div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="tiki-skeleton" style={{ width: '100%', height: '48px', borderRadius: '8px' }}></div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Données réelles chargées depuis MySQL (sans valeurs par défaut trompeuses) */
                  <>
                    {/* 4 Cartes KPIs Consolidées (Grille de 4) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
                      
                      {/* Carte 1 : Revenus Nets Consolidés */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', marginBottom: '14px' }}>
                          <span style={{ fontSize: '1.15rem', fontWeight: 800 }}>$</span>
                        </div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                          {overviewData?.kpis?.consolidated_net_revenue || overviewData?.consolidated_net_revenue?.value || kpis?.consolidated_net_revenue || '0 MAD'}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                          Revenus Nets Consolidés (ce mois)
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '4px' }}>
                          {overviewData?.kpis?.revenue_split_label || overviewData?.consolidated_net_revenue?.subtext || 'Hôte Immo & Loueur Auto'}
                        </div>
                      </div>

                      {/* Carte 2 : Patrimoine en Gestion Active */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', marginBottom: '14px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2">
                            <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                          </svg>
                        </div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                          {overviewData?.kpis?.assets_count || overviewData?.assets_count?.value || '0 Actifs'}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                          Patrimoine en Gestion Active
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                          {overviewData?.kpis?.assets_sub || overviewData?.assets_count?.subtext || 'Biens Immobiliers & Véhicules'}
                        </div>
                      </div>

                      {/* Carte 3 : Réservations Clients en Cours */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', marginBottom: '14px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                        </div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                          {overviewData?.kpis?.operations_count || overviewData?.operations_count?.value || '0 Opérations'}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                          Réservations Clients en Cours
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                          {overviewData?.kpis?.operations_sub || overviewData?.operations_count?.subtext || 'Séjours hôte & locations auto'}
                        </div>
                      </div>

                      {/* Carte 4 : Cautions CMI & Séquestre */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7', marginBottom: '14px' }}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          </svg>
                        </div>
                        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                          {overviewData?.kpis?.cmi_deposits_total || overviewData?.cmi_deposits_total?.value || '0 MAD'}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '6px' }}>
                          Cautions CMI & Séquestre
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '4px' }}>
                          {overviewData?.kpis?.cmi_deposits_sub || overviewData?.cmi_deposits_total?.subtext || 'Taux de recouvrement 100% (Tiki Guard)'}
                        </div>
                      </div>

                    </div>

                    {/* Section Accès Dédié par Casquette Mixte */}
                    <div style={{ marginBottom: '24px' }}>
                      <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginBottom: '14px' }}>
                        Accès Dédié par Casquette Mixte
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                        
                        {/* Carte 1 : Conciergerie Immobilière */}
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <span style={{ background: '#eff6ff', color: '#1451f1', borderRadius: '12px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                                {roleCardsData?.immo?.badge || roleCardsData?.immo?.title || 'Conciergerie Immobilière'}
                              </span>
                              <span style={{ color: '#1451f1', fontSize: '0.78rem', fontWeight: 700 }}>
                                {roleCardsData?.immo?.count || roleCardsData?.immo?.badge || ''}
                              </span>
                            </div>
                            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                              {roleCardsData?.immo?.revenue || '0 MAD'}
                            </div>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, margin: '0 0 18px 0' }}>
                              {roleCardsData?.immo?.description || roleCardsData?.immo?.sub || "Revenus hébergement ce mois"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(roleCardsData?.immo?.action_url || '/dashboard/immo')}
                            style={{
                              width: '100%',
                              padding: '10px',
                              background: '#1451f1',
                              color: '#ffffff',
                              borderRadius: '8px',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'background 0.15s ease',
                            }}
                          >
                            {roleCardsData?.immo?.action_label || roleCardsData?.immo?.button_text || 'Ouvrir Espace Hôte Immobilier'}
                          </button>
                        </div>

                        {/* Carte 2 : Location Automobile */}
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <span style={{ background: '#e0f2fe', color: '#0369a1', borderRadius: '12px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                                {roleCardsData?.auto?.badge || roleCardsData?.auto?.title || 'Location Automobile'}
                              </span>
                              <span style={{ color: '#0369a1', fontSize: '0.78rem', fontWeight: 700 }}>
                                {roleCardsData?.auto?.count || roleCardsData?.auto?.badge || ''}
                              </span>
                            </div>
                            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                              {roleCardsData?.auto?.revenue || '0 MAD'}
                            </div>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, margin: '0 0 18px 0' }}>
                              {roleCardsData?.auto?.description || roleCardsData?.auto?.sub || "Flotte automobile et aéroports"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(roleCardsData?.auto?.action_url || '/dashboard/auto')}
                            style={{
                              width: '100%',
                              padding: '10px',
                              background: '#0284c7',
                              color: '#ffffff',
                              borderRadius: '8px',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'background 0.15s ease',
                            }}
                          >
                            {roleCardsData?.auto?.action_label || roleCardsData?.auto?.button_text || 'Ouvrir Espace Loueur Auto'}
                          </button>
                        </div>

                        {/* Carte 3 : Voyageur (Client) */}
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <span style={{ background: '#ecfdf5', color: '#059669', borderRadius: '12px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                                {roleCardsData?.traveler?.badge || roleCardsData?.traveler?.title || 'Voyageur (Client)'}
                              </span>
                              <span style={{ color: '#059669', fontSize: '0.78rem', fontWeight: 700 }}>
                                {roleCardsData?.traveler?.count || roleCardsData?.traveler?.badge || ''}
                              </span>
                            </div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                              {roleCardsData?.traveler?.next_departure || roleCardsData?.traveler?.revenue || 'Aucun départ prévu'}
                            </div>
                            <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4, margin: '0 0 18px 0' }}>
                              {roleCardsData?.traveler?.description || roleCardsData?.traveler?.sub || 'Réservations séjours et locations'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(roleCardsData?.traveler?.action_url || '/dashboard/client')}
                            style={{
                              width: '100%',
                              padding: '10px',
                              background: '#059669',
                              color: '#ffffff',
                              borderRadius: '8px',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'background 0.15s ease',
                            }}
                          >
                            {roleCardsData?.traveler?.action_label || roleCardsData?.traveler?.button_text || 'Ouvrir Mon Espace Voyageur'}
                          </button>
                        </div>

                      </div>
                    </div>

                    {/* Graphique Barchart Bicolore Consolidé (Immobilier vs Automobile) */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', marginBottom: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                            Évolution des Revenus Consolidés (6 derniers mois)
                          </h3>
                          <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '3px 0 0 0' }}>
                            Comparatif mensuel : Conciergerie Immobilière vs Flotte Automobile (MAD)
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '10px', height: '10px', background: '#1451f1', borderRadius: '2px' }}></span>
                            Hébergement Immo
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '10px', height: '10px', background: '#0284c7', borderRadius: '2px' }}></span>
                            Flotte Automobile
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', alignItems: 'flex-end', height: '160px', paddingTop: '20px' }}>
                        {(revenueChartData && revenueChartData.length > 0 ? revenueChartData : []).map((item, idx) => {
                          const totalLabel = item.total_formatted || item.total || `${item.total_revenue || 0} MAD`;
                          const isAct = item.is_active !== undefined ? item.is_active : item.active;
                          const hImmo = item.immo_height || item.hImmo || 40;
                          const hAuto = item.auto_height || item.hAuto || 30;
                          return (
                            <div key={item.month || idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                              <div style={{ fontSize: '0.72rem', fontWeight: isAct ? 800 : 700, color: isAct ? '#1451f1' : '#64748b', marginBottom: '6px' }}>
                                {totalLabel}
                              </div>
                              <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', justifyContent: 'center' }}>
                                <div style={{ width: '14px', height: `${hImmo}px`, background: '#1451f1', borderRadius: '3px 3px 0 0' }} title={`Immo: ${item.immo_formatted || item.immo_revenue || 0}`}></div>
                                <div style={{ width: '14px', height: `${hAuto}px`, background: '#0284c7', borderRadius: '3px 3px 0 0' }} title={`Auto: ${item.auto_formatted || item.auto_revenue || 0}`}></div>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '10px' }}>
                                {item.month}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Agenda Unifié du Jour */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                        <div>
                          <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                            {agendaData?.date_formatted ? `Agenda Unifié du Jour · ${agendaData.date_formatted}` : "Agenda Unifié du Jour"}
                          </h3>
                          <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '3px 0 0 0' }}>
                            Toutes les arrivées, départs et remises de clés prévus aujourd'hui
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTabChange('calendar')}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#1451f1',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Voir Calendrier Complet
                        </button>
                      </div>

                      <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                        <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem', textAlign: 'left' }}>
                              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Heure</th>
                              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Branche</th>
                              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Prestation / Actif</th>
                              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Client / Voyageur</th>
                              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Lieu / Hub</th>
                              <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                              <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(agendaData?.agenda || unifiedCalendar || []).map((item, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                                <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.time}</strong></td>
                                <td style={{ padding: '16px 14px' }}>
                                  <span style={{ background: item.branchBg || '#eff6ff', color: item.branchColor || '#1451f1', fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '12px', display: 'inline-block' }}>
                                    {item.branch}
                                  </span>
                                </td>
                                <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.title}</strong></td>
                                <td style={{ padding: '16px 14px', color: '#475569' }}>{item.client}</td>
                                <td style={{ padding: '16px 14px', color: '#475569' }}>{item.location}</td>
                                <td style={{ padding: '16px 14px' }}>
                                  <span style={{ background: item.statusBg || '#ecfdf5', color: item.statusColor || '#059669', fontSize: '0.75rem', fontWeight: 700, padding: '3px 12px', borderRadius: '12px', display: 'inline-block' }}>
                                    {item.status}
                                  </span>
                                </td>
                                <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                                  <button
                                    type="button"
                                    onClick={() => item.action_url ? navigate(item.action_url) : (item.type === 'immo' ? handleTabChange('properties') : handleTabChange('vehicles'))}
                                    style={{
                                      padding: '4px 14px',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '20px',
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      color: '#0f172a',
                                      background: '#ffffff',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {item.action || 'Gérer'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

              </div>
            )}

            {/* ================= ONGLET 2 : MES BIENS (HÔTE) ================= */}
            {activeTab === 'properties' && (
              <div className="dash-tab-pane active" id="mixed-pane-properties">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Mes Hébergements en Location (Hôte Immobilier)
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      {hostPropertiesSummary?.subtitle || 'Gérez vos biens et leurs disponibilités'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleExportHostPropertiesReport('pdf')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        background: '#ffffff',
                        border: '1.5px solid #0f172a',
                        borderRadius: '10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#0f172a',
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>Rapport Global PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportHostPropertiesReport('csv')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        background: '#f8fafc',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#334155',
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      <span>Export CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/immo')}
                      style={{
                        background: '#1451f1',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '8px 18px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      Accéder au Studio Hôte Complet
                    </button>
                  </div>
                </div>

                {loadingTab && hostPropertiesList.length === 0 ? (
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                    <div className="tiki-skeleton" style={{ width: '280px', height: '22px', marginBottom: '16px', borderRadius: '6px' }}></div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="tiki-skeleton" style={{ width: '100%', height: '54px', borderRadius: '8px' }}></div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Bien</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Ville</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Type</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Prix / nuit (MAD)</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Occ.</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(hostPropertiesList && hostPropertiesList.length > 0 ? hostPropertiesList : [
                        { id: 8912, name: 'Riad Anour Médina', city: 'Marrakech', type: 'Riad avec patio & piscine', price: '1 200 MAD', occ: '88%', status: 'Actif', action: 'Modifier' },
                        { id: 8913, name: 'Villa Palmeraie & Piscine', city: 'Agadir', type: 'Villa de luxe 4 suites', price: '2 800 MAD', occ: '92%', status: 'Actif', action: 'Modifier' },
                        { id: 8914, name: 'Penthouse Lusaïl Gauthier', city: 'Casablanca', type: 'Appartement design terrasse', price: '950 MAD', occ: '75%', status: 'Actif', action: 'Modifier' },
                        { id: 8915, name: 'Maison Bleue Fès', city: 'Fès', type: 'Riad traditionnel Fassi', price: '880 MAD', occ: '50%', status: 'Maintenance', isMaint: true, action: 'Planning' },
                        { id: 8916, name: 'Riad Mogador', city: 'Essaouira', type: 'Riad vue remparts & océan', price: '980 MAD', occ: '80%', status: 'Actif', action: 'Modifier' },
                      ]).map((item, idx) => {
                        const isMaint = item.isMaint || item.status === 'Maintenance' || item.status === 'maintenance';
                        const actionLabel = item.action || (isMaint ? 'Planning' : 'Modifier');
                        return (
                          <tr key={item.id || idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                            <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.title || item.name}</strong></td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{item.city}</td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{item.type || item.property_type}</td>
                            <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{item.price || item.nightly_rate}</strong></td>
                            <td style={{ padding: '16px 14px' }}>
                              <span style={{
                                background: isMaint ? '#fef3c7' : '#ecfdf5',
                                color: isMaint ? '#d97706' : '#059669',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '3px 10px',
                                borderRadius: '12px',
                                display: 'inline-block'
                              }}>
                                {item.occ || item.occupancy_rate}
                              </span>
                            </td>
                            <td style={{ padding: '16px 14px' }}>
                              <span style={{
                                color: isMaint ? '#d97706' : '#059669',
                                background: isMaint ? '#fef3c7' : '#ecfdf5',
                                padding: '3px 10px',
                                borderRadius: '12px',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                display: 'inline-block'
                              }}>
                                {item.status}
                              </span>
                            </td>
                            <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isMaint || actionLabel === 'Planning') {
                                    handleOpenSchedule(item);
                                  } else {
                                    handleOpenEditProperty(item);
                                  }
                                }}
                                style={{
                                  padding: '4px 16px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '20px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: isMaint ? '#d97706' : '#0f172a',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {actionLabel}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                )}

                {/* MODAL 1 : Modification de l'hébergement */}
                {editModalProperty && (
                  <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                  }}>
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      maxWidth: '520px',
                      width: '100%',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                      padding: '24px',
                      animation: 'fadeIn 0.2s ease-out'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                            Modifier l'Hébergement
                          </h3>
                          <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                            Réf #{editModalProperty.id} · Synchronisation MySQL tiki_ma
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditModalProperty(null)}
                          style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94a3b8', cursor: 'pointer' }}
                        >
                          &times;
                        </button>
                      </div>

                      <form onSubmit={handleSaveProperty}>
                        <div style={{ marginBottom: '14px' }}>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                            Nom / Titre du bien
                          </label>
                          <input
                            type="text"
                            value={editFormData.title}
                            onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                            required
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              border: '1.5px solid #cbd5e1',
                              borderRadius: '8px',
                              fontSize: '0.85rem'
                            }}
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Ville
                            </label>
                            <input
                              type="text"
                              value={editFormData.city}
                              onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                              required
                              style={{
                                width: '100%',
                                padding: '10px 12px',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: '8px',
                                fontSize: '0.85rem'
                              }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Prix / nuit (MAD)
                            </label>
                            <input
                              type="number"
                              min="100"
                              value={editFormData.price}
                              onChange={(e) => setEditFormData({ ...editFormData, price: parseFloat(e.target.value) || 0 })}
                              required
                              style={{
                                width: '100%',
                                padding: '10px 12px',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: '8px',
                                fontSize: '0.85rem'
                              }}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '12px', marginBottom: '20px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Type de logement
                            </label>
                            <input
                              type="text"
                              value={editFormData.type}
                              onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                              required
                              style={{
                                width: '100%',
                                padding: '10px 12px',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: '8px',
                                fontSize: '0.85rem'
                              }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Statut
                            </label>
                            <select
                              value={editFormData.status}
                              onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                              style={{
                                width: '100%',
                                padding: '10px 12px',
                                border: '1.5px solid #cbd5e1',
                                borderRadius: '8px',
                                fontSize: '0.85rem',
                                background: '#fff'
                              }}
                            >
                              <option value="Actif">Actif</option>
                              <option value="Maintenance">Maintenance</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                          <button
                            type="button"
                            onClick={() => setEditModalProperty(null)}
                            style={{
                              padding: '10px 16px',
                              background: '#f1f5f9',
                              border: 'none',
                              borderRadius: '8px',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              color: '#475569',
                              cursor: 'pointer'
                            }}
                          >
                            Annuler
                          </button>
                          <button
                            type="submit"
                            disabled={savingProperty}
                            style={{
                              padding: '10px 20px',
                              background: '#1451f1',
                              border: 'none',
                              borderRadius: '8px',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              color: '#ffffff',
                              cursor: savingProperty ? 'not-allowed' : 'pointer',
                              opacity: savingProperty ? 0.7 : 1
                            }}
                          >
                            {savingProperty ? 'Enregistrement...' : 'Enregistrer les modifications'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 2 : Planning & Disponibilités (ex. Maison Bleue Fès) */}
                {scheduleModalProperty && (
                  <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                  }}>
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      maxWidth: '650px',
                      width: '100%',
                      maxHeight: '85vh',
                      overflowY: 'auto',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      padding: '24px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                              Planning · {scheduleModalProperty.title || scheduleModalProperty.name}
                            </h3>
                            <span style={{
                              background: scheduleModalProperty.isMaint ? '#fef3c7' : '#ecfdf5',
                              color: scheduleModalProperty.isMaint ? '#d97706' : '#059669',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '10px'
                            }}>
                              {scheduleModalProperty.status}
                            </span>
                          </div>
                          <p style={{ margin: '3px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                            {scheduleModalProperty.city} · Tarif : {scheduleModalProperty.price || scheduleModalProperty.nightly_rate}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setScheduleModalProperty(null)}
                          style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94a3b8', cursor: 'pointer' }}
                        >
                          &times;
                        </button>
                      </div>

                      {loadingSchedule ? (
                        <div style={{ padding: '36px', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
                          Chargement du calendrier et des travaux en cours...
                        </div>
                      ) : (
                        <div>
                          {/* Bloc Travaux / Maintenance si existant */}
                          {scheduleData?.blocks && scheduleData.blocks.length > 0 && (
                            <div style={{ marginBottom: '20px', background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: '12px', padding: '16px' }}>
                              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#b45309', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#d97706', display: 'inline-block' }}></span>
                                PÉRIODE DE MAINTENANCE & BLOCAGE ACTIF
                              </div>
                              {scheduleData.blocks.map((bl, i) => (
                                <div key={i} style={{ fontSize: '0.8rem', color: '#78350f' }}>
                                  <strong>Du {bl.start_date} au {bl.end_date}</strong> : {bl.reason}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Réservations Voyageurs */}
                          <div style={{ marginBottom: '20px' }}>
                            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
                              Réservations Confirmées ({scheduleData?.bookings?.length || 0})
                            </div>
                            {scheduleData?.bookings && scheduleData.bookings.length > 0 ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {scheduleData.bookings.map((b) => (
                                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <div>
                                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                                        {b.client_name} ({b.reference})
                                      </div>
                                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                        Du {b.arrival_date} au {b.departure_date} ({b.nights} nuits)
                                      </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                      <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1451f1' }}>
                                        {b.net_revenue} net
                                      </div>
                                      <span style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 700 }}>
                                        {b.status}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div style={{ fontSize: '0.8rem', color: '#94a3b8', fontStyle: 'italic' }}>
                                Aucune réservation active sur cette période.
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px', borderTop: '1px solid #f1f5f9' }}>
                            <button
                              type="button"
                              onClick={() => setScheduleModalProperty(null)}
                              style={{
                                padding: '8px 18px',
                                background: '#0f172a',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              Fermer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= ONGLET 3 : MA FLOTTE (LOUEUR) ================= */}
            {activeTab === 'vehicles' && (
              <div className="dash-tab-pane active" id="mixed-pane-vehicles">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Ma Flotte de Véhicules (Loueur Automobile)
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      {fleetSummary?.subtitle || 'Gérez votre flotte automobile et vos locations'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleExportFleetReport('pdf')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        background: '#ffffff',
                        border: '1.5px solid #0f172a',
                        borderRadius: '10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#0f172a',
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>Rapport Global PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportFleetReport('csv')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        background: '#f8fafc',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '10px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: '#334155',
                        cursor: 'pointer',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      <span>Export CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/auto')}
                      style={{
                        background: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '8px 18px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      Accéder au Studio Loueur Auto
                    </button>
                  </div>
                </div>

                {loadingTab && hostPropertiesList.length === 0 ? (
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                    <div className="tiki-skeleton" style={{ width: '280px', height: '22px', marginBottom: '16px', borderRadius: '6px' }}></div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="tiki-skeleton" style={{ width: '100%', height: '54px', borderRadius: '8px' }}></div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Véhicule & Immat</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Catégorie</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Hub Aéroport</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Tarif / jour</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Caution CMI</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(fleetVehiclesList && fleetVehiclesList.length > 0 ? fleetVehiclesList : [
                        { id: 8921, model_name: 'Dacia Duster 4x4 (11245-A-26)', category: 'SUV Tout-Terrain', airport_hub: 'Marrakech RAK', daily_rate: '450 MAD', cmi_deposit: '10 000 MAD', status: 'Actif', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Gérer' },
                        { id: 8922, model_name: 'Mercedes Classe S (88902-B-6)', category: 'Berline Luxe Prestige', airport_hub: 'Casablanca CMN', daily_rate: '2 200 MAD', cmi_deposit: '30 000 MAD', status: 'En location', statusBg: '#eff6ff', statusColor: '#2563eb', action: 'Suivi' },
                        { id: 8923, model_name: 'Toyota Land Cruiser (45678-A-26)', category: 'Grand 4x4 7 Places', airport_hub: 'Marrakech RAK', daily_rate: '1 800 MAD', cmi_deposit: '25 000 MAD', status: 'Actif', statusBg: '#ecfdf5', statusColor: '#059669', action: 'Gérer' },
                        { id: 8924, model_name: 'Renault Clio 5 (73412-A-26)', category: 'Citadine Compacte', airport_hub: 'Marrakech RAK', daily_rate: '320 MAD', cmi_deposit: '6 000 MAD', status: 'En location', statusBg: '#eff6ff', statusColor: '#2563eb', action: 'Suivi' },
                        { id: 8925, model_name: 'Range Rover Sport (39102-B-6)', category: 'SUV Premium Hybride', airport_hub: 'Casablanca CMN', daily_rate: '2 500 MAD', cmi_deposit: '35 000 MAD', status: 'En révision', statusBg: '#fff7ed', statusColor: '#ea580c', action: 'Entretien' },
                      ]).map((v, idx) => {
                        const act = v.action || (v.status === 'En location' ? 'Suivi' : v.status === 'En révision' ? 'Entretien' : 'Gérer');
                        return (
                          <tr key={v.id || idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                            <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{v.model_name || v.model}</strong></td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{v.category || v.cat}</td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{v.airport_hub || v.hub}</td>
                            <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{v.daily_rate || v.price}</strong></td>
                            <td style={{ padding: '16px 14px', color: '#475569' }}>{v.cmi_deposit || v.deposit}</td>
                            <td style={{ padding: '16px 14px' }}>
                              <span style={{
                                background: v.statusBg || (v.status === 'En location' ? '#eff6ff' : v.status === 'En révision' ? '#fff7ed' : '#ecfdf5'),
                                color: v.statusColor || (v.status === 'En location' ? '#2563eb' : v.status === 'En révision' ? '#ea580c' : '#059669'),
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '3px 10px',
                                borderRadius: '12px',
                                display: 'inline-block'
                              }}>
                                {v.status}
                              </span>
                            </td>
                            <td style={{ padding: '16px 14px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (act === 'Suivi') {
                                    handleOpenTracking(v);
                                  } else if (act === 'Entretien') {
                                    handleOpenMaintenance(v);
                                  } else {
                                    handleOpenManageVehicle(v);
                                  }
                                }}
                                style={{
                                  padding: '4px 16px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '20px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: v.status === 'En location' ? '#2563eb' : v.status === 'En révision' ? '#ea580c' : '#0f172a',
                                  background: '#ffffff',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {act}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                )}

                {/* MODAL 1 : "Gérer" - Paramètres du véhicule */}
                {manageModalVehicle && (
                  <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                  }}>
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      maxWidth: '520px',
                      width: '100%',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      padding: '24px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                            Gérer le Véhicule
                          </h3>
                          <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                            {manageModalVehicle.model_name || manageModalVehicle.model} · Réf #{manageModalVehicle.id}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setManageModalVehicle(null)}
                          style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94a3b8', cursor: 'pointer' }}
                        >
                          &times;
                        </button>
                      </div>

                      <form onSubmit={handleSaveManageVehicle}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Tarif journalier (MAD)
                            </label>
                            <input
                              type="number"
                              min="100"
                              value={manageFormData.daily_rate}
                              onChange={(e) => setManageFormData({ ...manageFormData, daily_rate: parseFloat(e.target.value) || 0 })}
                              required
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Caution CMI Séquestre (MAD)
                            </label>
                            <input
                              type="number"
                              min="1000"
                              value={manageFormData.cmi_deposit}
                              onChange={(e) => setManageFormData({ ...manageFormData, cmi_deposit: parseFloat(e.target.value) || 0 })}
                              required
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                            />
                          </div>
                        </div>

                        <div style={{ marginBottom: '14px' }}>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                            Hub Aéroport d'affectation
                          </label>
                          <select
                            value={manageFormData.airport_hub}
                            onChange={(e) => setManageFormData({ ...manageFormData, airport_hub: e.target.value })}
                            style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}
                          >
                            <option value="Marrakech RAK">Aéroport Marrakech-Ménara (RAK)</option>
                            <option value="Casablanca CMN">Aéroport Casablanca Mohammed V (CMN)</option>
                            <option value="Agadir AGA">Aéroport Agadir Al Massira (AGA)</option>
                            <option value="Tanger TNG">Aéroport Tanger Ibn Battouta (TNG)</option>
                          </select>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Catégorie
                            </label>
                            <input
                              type="text"
                              value={manageFormData.category}
                              onChange={(e) => setManageFormData({ ...manageFormData, category: e.target.value })}
                              required
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                              Statut
                            </label>
                            <select
                              value={manageFormData.status}
                              onChange={(e) => setManageFormData({ ...manageFormData, status: e.target.value })}
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}
                            >
                              <option value="Actif">Actif (Disponible)</option>
                              <option value="En location">En location</option>
                              <option value="En révision">En révision (Entretien)</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                          <button
                            type="button"
                            onClick={() => setManageModalVehicle(null)}
                            style={{ padding: '10px 16px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#475569', cursor: 'pointer' }}
                          >
                            Annuler
                          </button>
                          <button
                            type="submit"
                            disabled={savingVehicle}
                            style={{ padding: '10px 20px', background: '#0284c7', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#ffffff', cursor: savingVehicle ? 'not-allowed' : 'pointer', opacity: savingVehicle ? 0.7 : 1 }}
                          >
                            {savingVehicle ? 'Enregistrement...' : 'Enregistrer'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 2 : "Suivi" - Dossier de location active */}
                {trackingModalVehicle && (
                  <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                  }}>
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      maxWidth: '600px',
                      width: '100%',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      padding: '24px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                              Suivi Location Active
                            </h3>
                            <span style={{ background: '#eff6ff', color: '#2563eb', fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: '10px' }}>
                              En cours
                            </span>
                          </div>
                          <p style={{ margin: '3px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                            {trackingModalVehicle.model_name || trackingModalVehicle.model}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTrackingModalVehicle(null)}
                          style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94a3b8', cursor: 'pointer' }}
                        >
                          &times;
                        </button>
                      </div>

                      {loadingTracking ? (
                        <div style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>
                          Chargement des données de télémétrie & séquestre CMI...
                        </div>
                      ) : (
                        <div>
                          {/* Carte Séquestre CMI */}
                          <div style={{ background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: '12px', padding: '16px', marginBottom: '18px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase' }}>
                                Caution Séquestrée CMI Tiki Guard
                              </span>
                              <span style={{ fontSize: '1.15rem', fontWeight: 900, color: '#15803d' }}>
                                {trackingData?.cmi_escrow?.deposit_amount || trackingModalVehicle.cmi_deposit}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#166534', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                              <div>Code Auth : <strong>{trackingData?.cmi_escrow?.cmi_auth_code || 'CMI-AUTH-98214'}</strong></div>
                              <div>Banque : <strong>{trackingData?.cmi_escrow?.bank_name || 'Attijariwafa Bank'}</strong></div>
                              <div>Carte : <strong>{trackingData?.cmi_escrow?.cmi_card_masked || '•••• 4129'}</strong></div>
                              <div>Restitution : <strong>Sous 48h après retour</strong></div>
                            </div>
                          </div>

                          {/* Infos Contrat & Conducteur */}
                          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', marginBottom: '18px' }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                              Détails du Contrat {trackingData?.contract?.contract_ref || 'TK-AUTO-8922'}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem', color: '#475569' }}>
                              <div>Conducteur : <strong>{trackingData?.contract?.driver_name || 'Marc Lefevre'}</strong></div>
                              <div>Téléphone : <strong>{trackingData?.contract?.driver_phone || '+33 6 12 34 56 78'}</strong></div>
                              <div>Départ : <strong>{trackingData?.contract?.pickup_date || 'Hier 10:30'}</strong></div>
                              <div>Retour prévu : <strong>{trackingData?.contract?.return_date || 'Dans 4 jours'}</strong></div>
                              <div>Lieu : <strong>{trackingData?.vehicle?.hub || 'Casablanca Aéroport CMN VIP'}</strong></div>
                              <div>Niveau carburant : <strong>{trackingData?.contract?.fuel_level || '100%'}</strong></div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => setTrackingModalVehicle(null)}
                              style={{ padding: '8px 18px', background: '#0f172a', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Fermer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* MODAL 3 : "Entretien" - Révision technique */}
                {maintenanceModalVehicle && (
                  <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '16px'
                  }}>
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      maxWidth: '520px',
                      width: '100%',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      padding: '24px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                            Entretien & Révision Technique
                          </h3>
                          <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                            {maintenanceModalVehicle.model_name || maintenanceModalVehicle.model}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMaintenanceModalVehicle(null)}
                          style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: '#94a3b8', cursor: 'pointer' }}
                        >
                          &times;
                        </button>
                      </div>

                      <div style={{ background: '#fff7ed', border: '1.5px solid #fed7aa', borderRadius: '12px', padding: '16px', marginBottom: '18px' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#c2410c', marginBottom: '4px' }}>
                          STATUT ACTUEL : {maintenanceModalVehicle.status}
                        </div>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: '#9a3412', lineHeight: 1.4 }}>
                          {maintenanceModalVehicle.status === 'En révision'
                            ? 'Ce véhicule est actuellement immobilisé pour contrôle technique périodique (plaquettes de freins, vidange et pneumatiques).'
                            : 'Ce véhicule est opérationnel. Vous pouvez planifier une révision technique pour l\'immobiliser temporairement.'}
                        </p>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setMaintenanceModalVehicle(null)}
                          style={{ padding: '10px 16px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#475569', cursor: 'pointer' }}
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          disabled={savingMaintenance}
                          onClick={handleToggleMaintenance}
                          style={{
                            padding: '10px 20px',
                            background: maintenanceModalVehicle.status === 'En révision' ? '#059669' : '#ea580c',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: '#ffffff',
                            cursor: savingMaintenance ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {savingMaintenance
                            ? 'Traitement...'
                            : maintenanceModalVehicle.status === 'En révision'
                            ? 'Clôturer la révision (Remettre Actif)'
                            : 'Placer en révision technique'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= ONGLET 4 : MES VOYAGES (CLIENT) ================= */}
            {activeTab === 'travels' && (
              <div className="dash-tab-pane active" id="mixed-pane-travels">
                {/* En-tête avec titre, sous-titre et actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '14px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                      Mes Séjours & Locations Personnels (Voyageur)
                      <span style={{ fontSize: '0.72rem', background: '#ecfdf5', color: '#059669', padding: '3px 10px', borderRadius: '16px', fontWeight: 700, border: '1px solid #a7f3d0' }}>
                        {clientTripsSummary?.badge || 'Espace Voyageur'}
                      </span>
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      {clientTripsSummary?.subtitle || 'Réservations passées et à venir en tant que client sur Tiki.ma · Séquestre CMI & Assistance 24/7 inclus'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleExportClientTrips('pdf')}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '8px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                      title="Télécharger le relevé consolidé de vos voyages en PDF officiel"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      Rapport Global PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportClientTrips('csv')}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '8px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                      title="Exporter l'historique complet de vos voyages au format CSV Excel"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Export CSV
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowNewTripModal(true)}
                      style={{
                        background: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '8px 18px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 6px rgba(5,150,105,0.25)',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      Réserver un Nouveau Séjour
                    </button>
                  </div>
                </div>

                {/* 4 KPIs de synthèse voyageur */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '20px' }}>
                  <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Total Réservations
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                      {clientTripsSummary?.trips_count || `${(clientTripsList.length > 0 ? clientTripsList : travels).length} Séjours & Locations`}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600, marginTop: '2px' }}>
                      Hébergements & Véhicules
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Statut Actif / Confirmé
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
                      {clientTripsSummary?.active_count || 'Confirmés'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                      En cours ou à venir
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Dépenses Cumulées
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                      {clientTripsSummary?.total_spent || '112 663 MAD'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: 600, marginTop: '2px' }}>
                      100% Transactions CMI
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Économies Club Tiki
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ea580c', marginTop: '4px' }}>
                      {clientTripsSummary?.savings_tiki || '7 886 MAD'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                      Tarifs membres & remises
                    </div>
                  </div>
                </div>

                {/* Tableau principal des réservations */}
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#f8fafc', color: '#64748b', fontSize: '0.78rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 700 }}>Réf. Voyage</th>
                        <th style={{ padding: '12px 14px', fontWeight: 700 }}>Destination / Prestation</th>
                        <th style={{ padding: '12px 14px', fontWeight: 700 }}>Type</th>
                        <th style={{ padding: '12px 14px', fontWeight: 700 }}>Dates du séjour</th>
                        <th style={{ padding: '12px 14px', fontWeight: 700 }}>Montant payé</th>
                        <th style={{ padding: '12px 14px', fontWeight: 700 }}>Statut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const tripRows = clientTripsList.length > 0 ? clientTripsList : (Array.isArray(travels) ? travels : []);
                        if (tripRows.length === 0) {
                          return (
                            <tr>
                              <td colSpan={7} style={{ padding: '24px 14px', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
                                Aucun séjour ou location enregistré pour le moment.
                              </td>
                            </tr>
                          );
                        }
                        return tripRows.map((t, idx) => {
                        const ref = t.reference || t.ref || `BK-TRIP-${idx + 1}`;
                        const dest = t.destination_or_asset || t.dest || t.destination;
                        const cat = t.category_type || t.type || 'Hébergement Riad/Villa';
                        const isCar = t.is_car || cat.includes('Auto') || (t.type && t.type.includes('Auto'));
                        const dates = t.date_range || t.dates;
                        const amount = t.amount_paid || t.amount;
                        const status = t.status || 'Confirmé';
                        const statusBg = t.statusBg || (status === 'Confirmé' ? '#ecfdf5' : '#f1f5f9');
                        const statusColor = t.statusColor || (status === 'Confirmé' ? '#059669' : '#475569');
                        const actionLabel = t.action_type || t.action || (isCar ? 'Voir Contrat Auto' : 'Voir Bon de Séjour');

                        return (
                          <tr key={t.id || idx} style={{ borderBottom: '1px solid #f8fafc', transition: 'background 0.15s ease' }}>
                            <td style={{ padding: '14px 14px', color: '#0f172a' }}>
                              <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.82rem', background: '#f1f5f9', padding: '2px 6px', borderRadius: '6px' }}>
                                {ref}
                              </span>
                            </td>
                            <td style={{ padding: '14px 14px', color: '#0f172a' }}>
                              <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{dest}</div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                📍 {t.pickup_location || (isCar ? 'Aéroport Marrakech RAK' : 'Médina Marrakech')}
                              </div>
                            </td>
                            <td style={{ padding: '14px 14px' }}>
                              <span style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: isCar ? '#0284c7' : '#1451f1',
                                background: isCar ? '#e0f2fe' : '#eff6ff',
                                padding: '3px 8px',
                                borderRadius: '8px'
                              }}>
                                {cat}
                              </span>
                            </td>
                            <td style={{ padding: '14px 14px', color: '#475569', fontSize: '0.82rem' }}>
                              {dates}
                            </td>
                            <td style={{ padding: '14px 14px', color: '#0f172a' }}>
                              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{amount}</div>
                              <div style={{ fontSize: '0.68rem', color: '#059669', fontWeight: 600 }}>Payé (CMI Escrow)</div>
                            </td>
                            <td style={{ padding: '14px 14px' }}>
                              <span style={{
                                background: statusBg,
                                color: statusColor,
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '3px 10px',
                                borderRadius: '12px',
                                display: 'inline-block'
                              }}>
                                {status}
                              </span>
                            </td>
                            <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDocument(t)}
                                  style={{
                                    padding: '5px 12px',
                                    border: isCar ? '1.5px solid #bae6fd' : '1.5px solid #bbf7d0',
                                    borderRadius: '8px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    color: isCar ? '#0284c7' : '#059669',
                                    background: isCar ? '#f0f9ff' : '#f0fdf4',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                    whiteSpace: 'nowrap',
                                  }}
                                  title={`Consulter ${actionLabel}`}
                                >
                                  {actionLabel}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (t.id) {
                                      window.open(dashboardApi.getClientTripDocumentUrl(t.id, isCar ? 'contract' : 'voucher'), '_blank');
                                    } else {
                                      showToast(`${actionLabel} : ${ref}`);
                                    }
                                  }}
                                  style={{
                                    padding: '5px 8px',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '8px',
                                    background: '#ffffff',
                                    color: '#64748b',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem',
                                  }}
                                  title="Ouvrir la version imprimable officielle dans un nouvel onglet"
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                    <polyline points="15 3 21 3 21 9" />
                                    <line x1="10" y1="14" x2="21" y2="3" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* ================= MODAL 1 : APERÇU DOCUMENT OFFICIEL (VOUCHER OU CONTRAT AUTO) ================= */}
                {viewDocTrip && (
                  <div
                    style={{
                      position: 'fixed',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'rgba(15, 23, 42, 0.65)',
                      zIndex: 1000,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '20px',
                    }}
                    onClick={() => setViewDocTrip(null)}
                  >
                    <div
                      style={{
                        background: '#ffffff',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '680px',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: '28px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '18px' }}>
                        <div>
                          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: (viewDocTrip.is_car || viewDocTrip.category_type?.includes('Auto')) ? '#0284c7' : '#059669', fontWeight: 800 }}>
                            {(viewDocTrip.is_car || viewDocTrip.category_type?.includes('Auto')) ? 'Contrat de Location Auto A4 Certifié CMI' : 'Bon de Séjour Hébergement Conforme CNDP'}
                          </div>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0 0' }}>
                            Réf. {viewDocTrip.reference || viewDocTrip.ref}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewDocTrip(null)}
                          style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '14px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          ✕
                        </button>
                      </div>

                      {loadingDoc ? (
                        <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Chargement sécurisé du document officiel...</div>
                        </div>
                      ) : docModalData ? (
                        <div>
                          {/* Contenu Voucher Immo */}
                          {docModalData.voucher_number && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '14px' }}>
                                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>Hébergement Réservé</div>
                                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{docModalData.property_name}</div>
                                <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px' }}>📍 {docModalData.property_address}</div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Arrivée (Check-in)</div>
                                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{docModalData.checkin_date}</div>
                                </div>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Départ (Check-out)</div>
                                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{docModalData.checkout_date}</div>
                                </div>
                              </div>

                              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '12px', fontSize: '0.8rem' }}>
                                <div style={{ fontWeight: 700, color: '#1e40af', marginBottom: '4px' }}>🔑 Instructions d'accès & Clés</div>
                                <div>• <strong>Boîte à clés :</strong> {docModalData.keybox_code}</div>
                                <div>• <strong>WiFi :</strong> {docModalData.wifi_code}</div>
                                <div style={{ marginTop: '4px', color: '#1e3a8a' }}>{docModalData.special_notes}</div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.8rem' }}>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Hôte Référent</div>
                                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{docModalData.host_name}</div>
                                  <div style={{ color: '#475569' }}>📞 {docModalData.host_phone}</div>
                                </div>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Règlement & CMI</div>
                                  <div style={{ fontWeight: 800, color: '#059669', fontSize: '0.95rem' }}>{docModalData.total_amount}</div>
                                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{docModalData.cmi_transaction_id}</div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Contenu Contrat Auto */}
                          {docModalData.contract_number && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '14px' }}>
                                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1', textTransform: 'uppercase' }}>Véhicule & Immatriculation</div>
                                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                                  {docModalData.vehicle_name} — <span style={{ color: '#0284c7' }}>{docModalData.plate_number}</span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px' }}>
                                  Catégorie : <strong>{docModalData.category}</strong> · {docModalData.km_included}
                                </div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Prise en charge Hub</div>
                                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{docModalData.pickup_datetime}</div>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>📍 {docModalData.pickup_location}</div>
                                </div>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Restitution Prévue</div>
                                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{docModalData.return_datetime}</div>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>📍 {docModalData.return_location}</div>
                                </div>
                              </div>

                              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '12px', fontSize: '0.8rem', color: '#92400e' }}>
                                <div style={{ fontWeight: 700, marginBottom: '2px' }}>⚖️ Clause Radar NARSA & Caution CMI</div>
                                <div>• <strong>Caution Empreinte CMI :</strong> {docModalData.cmi_deposit_held} ({docModalData.cmi_escrow_status})</div>
                                <div style={{ marginTop: '4px', fontSize: '0.75rem' }}>{docModalData.narsa_clause}</div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.8rem' }}>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Agence Loueur Agréée</div>
                                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{docModalData.agency_name}</div>
                                  <div style={{ color: '#475569' }}>📞 {docModalData.agency_phone}</div>
                                </div>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>Total Location Payé</div>
                                  <div style={{ fontWeight: 800, color: '#0284c7', fontSize: '0.95rem' }}>{docModalData.total_rental_mad}</div>
                                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{docModalData.insurance}</div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Boutons d'action du modal */}
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #e2e8f0' }}>
                            <button
                              type="button"
                              onClick={() => setViewDocTrip(null)}
                              style={{ padding: '9px 16px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#475569', cursor: 'pointer' }}
                            >
                              Fermer
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const isCar = viewDocTrip.is_car || viewDocTrip.category_type?.includes('Auto');
                                window.open(dashboardApi.getClientTripDocumentUrl(viewDocTrip.id, isCar ? 'contract' : 'voucher'), '_blank');
                              }}
                              style={{
                                padding: '9px 18px',
                                background: (viewDocTrip.is_car || viewDocTrip.category_type?.includes('Auto')) ? '#0284c7' : '#059669',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="6 9 6 2 18 2 18 9" />
                                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                                <rect x="6" y="14" width="12" height="8" />
                              </svg>
                              Imprimer / Télécharger Officiel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ textAlign: 'center', padding: '30px 0', color: '#ea580c' }}>
                          Impossible d'extraire les données du document.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ================= MODAL 2 : RÉSERVER UN NOUVEAU SÉJOUR ================= */}
                {showNewTripModal && (
                  <div
                    style={{
                      position: 'fixed',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'rgba(15, 23, 42, 0.65)',
                      zIndex: 1000,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '20px',
                    }}
                    onClick={() => setShowNewTripModal(false)}
                  >
                    <div
                      style={{
                        background: '#ffffff',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '560px',
                        padding: '28px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '18px' }}>
                        <div>
                          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#059669', fontWeight: 800 }}>
                            Nouvelle Réservation Voyageur Tiki.ma
                          </div>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0 0' }}>
                            Réserver un Nouveau Séjour
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowNewTripModal(false)}
                          style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '14px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          ✕
                        </button>
                      </div>

                      <form onSubmit={handleCreateNewTrip}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                              Type de Prestation *
                            </label>
                            <select
                              value={newTripFormData.category_type}
                              onChange={(e) => setNewTripFormData({ ...newTripFormData, category_type: e.target.value })}
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                            >
                              <option value="Hébergement Riad/Villa">Hébergement Riad / Villa / Penthouse</option>
                              <option value="Location Auto">Location Auto / SUV / Berline</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                              Destination ou Nom du Véhicule *
                            </label>
                            <input
                              type="text"
                              value={newTripFormData.destination_or_asset}
                              onChange={(e) => setNewTripFormData({ ...newTripFormData, destination_or_asset: e.target.value })}
                              placeholder="ex. Riad Kasbah Oasis — Palmeraie Ouarzazate ou Toyota Land Cruiser Prado"
                              required
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                            />
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                              Lieu de Prise en Charge / Hub *
                            </label>
                            <input
                              type="text"
                              value={newTripFormData.pickup_location}
                              onChange={(e) => setNewTripFormData({ ...newTripFormData, pickup_location: e.target.value })}
                              placeholder="ex. Aéroport Marrakech Menara (RAK) ou Médina Bab Doukkala"
                              required
                              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                            />
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                                Date d'Arrivée / Début *
                              </label>
                              <input
                                type="date"
                                value={newTripFormData.arrival_date}
                                onChange={(e) => setNewTripFormData({ ...newTripFormData, arrival_date: e.target.value })}
                                required
                                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                                Date de Départ / Restitution *
                              </label>
                              <input
                                type="date"
                                value={newTripFormData.departure_date}
                                onChange={(e) => setNewTripFormData({ ...newTripFormData, departure_date: e.target.value })}
                                required
                                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                              />
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                                Montant Total (MAD) *
                              </label>
                              <input
                                type="number"
                                min="100"
                                step="50"
                                value={newTripFormData.total_price}
                                onChange={(e) => setNewTripFormData({ ...newTripFormData, total_price: parseFloat(e.target.value) || 0 })}
                                required
                                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                                Voyageurs / Passagers
                              </label>
                              <input
                                type="number"
                                min="1"
                                max="15"
                                value={newTripFormData.guests_count}
                                onChange={(e) => setNewTripFormData({ ...newTripFormData, guests_count: parseInt(e.target.value, 10) || 1 })}
                                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                              />
                            </div>
                          </div>
                        </div>

                        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '10px 14px', fontSize: '0.75rem', color: '#065f46', marginBottom: '16px' }}>
                          🛡️ <strong>Garantie Séquestre CMI & F5 Persist :</strong> Votre réservation est enregistrée directement dans MySQL tiki_ma et synchronisée avec le séquestre bancaire Tiki Guard.
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                          <button
                            type="button"
                            onClick={() => setShowNewTripModal(false)}
                            style={{ padding: '10px 16px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#475569', cursor: 'pointer' }}
                          >
                            Annuler
                          </button>
                          <button
                            type="submit"
                            disabled={submittingTrip}
                            style={{
                              padding: '10px 22px',
                              background: '#059669',
                              border: 'none',
                              borderRadius: '8px',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              color: '#ffffff',
                              cursor: submittingTrip ? 'not-allowed' : 'pointer'
                            }}
                          >
                            {submittingTrip ? 'Validation en cours...' : 'Confirmer la Réservation (Garantie CMI)'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= ONGLET 5 : CALENDRIER MAÎTRE ================= */}
            {activeTab === 'calendar' && (
              <div className="dash-tab-pane active" id="mixed-pane-calendar">
                {/* En-tête avec titre, sous-titre, sélecteur de flux et boutons d'export */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '14px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                      Calendrier Maître Unifié Multi-Flux
                      <span style={{ fontSize: '0.72rem', background: '#eff6ff', color: '#1451f1', padding: '3px 10px', borderRadius: '16px', fontWeight: 700, border: '1px solid #bfdbfe' }}>
                        Synchronisation 4-en-1
                      </span>
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      {calendarData?.summary?.subtitle || 'Vue synchronisée de vos hébergements, de votre flotte de véhicules et de vos vacances personnelles'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {/* Sélecteur dynamique de flux */}
                    <select
                      className="tiki-custom-select"
                      value={calendarStream}
                      onChange={(e) => handleStreamChange(e.target.value)}
                      style={{
                        padding: '8px 14px',
                        border: '1.5px solid #cbd5e1',
                        borderRadius: '10px',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        background: '#ffffff',
                        color: '#0f172a',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="all">Tous les flux (Immo + Auto + Voyages + Maintenance)</option>
                      <option value="immo">Hébergements uniquement (Immo)</option>
                      <option value="auto">Flotte automobile uniquement (Auto)</option>
                      <option value="trips">Mes séjours personnels (Voyages)</option>
                      <option value="maintenance">Maintenances & Révisions</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleExportCalendarReport('pdf')}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '8px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                      title="Télécharger le planning mensuel unifié en PDF officiel"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      Rapport Global PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportCalendarReport('csv')}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '8px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                      title="Exporter le planning en fichier CSV Excel"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Export CSV
                    </button>
                  </div>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  {/* Barre de navigation mois et légende 4 flux */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        ← Mois Précédent
                      </button>

                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 8px' }}>
                        {calendarData?.month_label || 'Novembre 2026'}
                      </h3>

                      <button
                        type="button"
                        onClick={handleNextMonth}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        Mois Suivant →
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', fontWeight: 600, color: '#475569', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#1451f1' }}></span>
                        Immo Loué ({calendarData?.summary?.immo_count ?? 10})
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#0284c7' }}></span>
                        Auto Louée ({calendarData?.summary?.auto_count ?? 3})
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#059669' }}></span>
                        Mes Voyages ({calendarData?.summary?.trips_count ?? 8})
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#ea580c' }}></span>
                        Maintenance ({calendarData?.summary?.maintenance_count ?? 2})
                      </span>
                    </div>
                  </div>

                  {/* En-tête des jours de la semaine */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '8px', textAlign: 'center' }}>
                    {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((dname, idx) => (
                      <div key={idx} style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {dname}
                      </div>
                    ))}
                  </div>

                  {/* Grille dynamique du Calendrier Maître (7 colonnes) */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
                    {(calendarData?.days || [
                      { day: 1, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 2, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 3, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 4, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 5, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 6, items: [{ text: 'Mercedes (David C.)', bg: '#0284c7' }] },
                      { day: 7, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }] },
                      { day: 8, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }] },
                      { day: 9, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }] },
                      { day: 10, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }] },
                      { day: 11, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }] },
                      { day: 12, items: [{ text: 'Riad Anour (Sophie M.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: '+ 1 autre(s)', isExtra: true }] },
                      { day: 13, items: [{ text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }] },
                      { day: 14, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: '+ 2 autre(s)', isExtra: true }] },
                      { day: 15, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Clio 5 (Sarah B.)', bg: '#0284c7' }, { text: '+ 2 autre(s)', isExtra: true }] },
                      { day: 16, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }, { text: '+ 2 autre(s)', isExtra: true }] },
                      { day: 17, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }, { text: '+ 1 autre(s)', isExtra: true }] },
                      { day: 18, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }, { text: '+ 1 autre(s)', isExtra: true }] },
                      { day: 19, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }, { text: 'Land Cruiser (Marc L.)', bg: '#0284c7' }] },
                      { day: 20, items: [{ text: 'Villa Palm. (Ahmed B.)', bg: '#1451f1' }] },
                      { day: 21, available: true },
                      { day: 22, items: [{ text: 'Révision Range Rover', bg: '#ea580c' }] },
                      { day: 23, items: [{ text: 'Révision Range Rover', bg: '#ea580c' }] },
                      { day: 24, items: [{ text: 'Révision Range Rover', bg: '#ea580c' }] },
                      { day: 25, available: true },
                      { day: 26, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }] },
                      { day: 27, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }] },
                      { day: 28, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }, { text: 'Mon Séjour Chefchaouen', bg: '#059669' }] },
                      { day: 29, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }, { text: 'Mon Séjour Chefchaouen', bg: '#059669' }] },
                      { day: 30, items: [{ text: 'Penthouse (Maria F.)', bg: '#1451f1' }, { text: 'Mon Séjour Chefchaouen', bg: '#059669' }] },
                    ]).map((d) => (
                      <div
                        key={d.day}
                        onClick={() => handleOpenDayDetails(d)}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          padding: '8px',
                          minHeight: '80px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-start',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.01)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#1451f1'; e.currentTarget.style.boxShadow = '0 3px 8px rgba(20,81,241,0.08)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.01)'; }}
                        title="Cliquer pour afficher tous les événements de cette journée"
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>{d.day}</span>
                          <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: d.available ? '#16a34a' : '#1451f1' }}></span>
                        </div>
                        {d.available ? (
                          <div style={{ fontSize: '0.70rem', color: '#16a34a', fontWeight: 600, marginTop: '4px' }}>
                            Disponible
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            {d.items && d.items.map((item, iIdx) => (
                              <div
                                key={iIdx}
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 700,
                                  color: item.isExtra ? '#1451f1' : '#ffffff',
                                  background: item.isExtra ? '#eff6ff' : item.bg,
                                  border: item.isExtra ? '1px dashed #bfdbfe' : 'none',
                                  borderRadius: '3px',
                                  padding: item.isExtra ? '1px 4px' : '2px 5px',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  textAlign: item.isExtra ? 'center' : 'left',
                                }}
                              >
                                {item.text}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* ================= MODAL : DÉTAIL D'UNE JOURNÉE (ÉVÉNEMENTS REGROUPÉS) ================= */}
                {dayModalDate && (
                  <div
                    style={{
                      position: 'fixed',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'rgba(15, 23, 42, 0.65)',
                      zIndex: 1000,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '20px',
                    }}
                    onClick={() => setDayModalDate(null)}
                  >
                    <div
                      style={{
                        background: '#ffffff',
                        borderRadius: '16px',
                        width: '100%',
                        maxWidth: '640px',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: '26px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '18px' }}>
                        <div>
                          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#1451f1', fontWeight: 800 }}>
                            Calendrier Maître Unifié
                          </div>
                          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0 0' }}>
                            Détail de la journée — {dayModalDate}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDayModalDate(null)}
                          style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '14px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          ✕
                        </button>
                      </div>

                      {loadingDayDetails ? (
                        <div style={{ textAlign: 'center', padding: '30px 0', color: '#64748b', fontSize: '0.85rem' }}>
                          Chargement des événements du jour...
                        </div>
                      ) : dayModalEvents && dayModalEvents.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {dayModalEvents.map((ev, idx) => (
                            <div
                              key={ev.id || idx}
                              style={{
                                border: `1px solid ${ev.border_color || '#e2e8f0'}`,
                                background: ev.bg_color || '#f8fafc',
                                borderRadius: '10px',
                                padding: '14px 16px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '10px',
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{
                                    fontSize: '0.70rem',
                                    fontWeight: 700,
                                    color: '#ffffff',
                                    background: ev.color || '#1451f1',
                                    padding: '2px 8px',
                                    borderRadius: '10px'
                                  }}>
                                    {ev.stream_label || ev.stream_type}
                                  </span>
                                  <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 700, color: '#64748b' }}>
                                    {ev.reference}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                                  {ev.label}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px' }}>
                                  📍 <strong>{ev.asset_name}</strong> {ev.client_name ? `· Client : ${ev.client_name}` : ''}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                  📅 Période : du {ev.start_date} au {ev.end_date}
                                </div>
                              </div>

                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                                  {ev.amount_mad || `${ev.amount} MAD`}
                                </div>
                                <span style={{
                                  fontSize: '0.70rem',
                                  fontWeight: 700,
                                  color: '#059669',
                                  background: '#ecfdf5',
                                  padding: '2px 8px',
                                  borderRadius: '10px',
                                  display: 'inline-block',
                                  marginTop: '3px'
                                }}>
                                  {ev.status || 'Confirmé'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ textAlign: 'center', padding: '30px 0', color: '#16a34a', fontWeight: 600 }}>
                          Aucun blocage ou réservation ce jour. L'ensemble des biens et véhicules sont disponibles !
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #e2e8f0' }}>
                        <button
                          type="button"
                          onClick={() => setDayModalDate(null)}
                          style={{ padding: '8px 18px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 700, color: '#475569', cursor: 'pointer' }}
                        >
                          Fermer
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= ONGLET 6 : FINANCES UNIFIÉES ================= */}
            {activeTab === 'finances' && (
              <div className="dash-tab-pane active" id="mixed-pane-finances">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Finances Consolidées & Virements Bancaires
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Chiffre d'affaires agrégé, commissions de plateforme et versements nets sur compte unique
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleExportFinancesReport('csv')}
                      style={{
                        background: '#ffffff',
                        color: '#475569',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportFinancesReport('pdf')}
                      style={{
                        background: '#ffffff',
                        color: '#475569',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      Rapport Global PDF
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAttestationPdf}
                      style={{
                        background: '#1451f1',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '7px 14px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 1px 3px rgba(20,81,241,0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                      Télécharger Attestation Comptable (PDF)
                    </button>
                  </div>
                </div>

                {/* 3 Cartes Récapitulatives Finances */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                      Chiffre d'Affaires Brut Cumulé
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
                      {financesData?.kpis?.gross_revenue_total || '104 200 MAD'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                      {financesData?.kpis?.gross_sub || 'Immo : 65 300 MAD | Auto : 38 900 MAD'}
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                      Commissions Plateforme Tiki (8% / 12%)
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#dc2626', lineHeight: 1.1 }}>
                      {financesData?.kpis?.platform_commissions || '- 9 840 MAD'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                      {financesData?.kpis?.commissions_sub || 'TVA incluse & garantie Tiki Guard'}
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>
                      Net à Percevoir Consolidé
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', lineHeight: 1.1 }}>
                      {financesData?.kpis?.net_receivable || '94 360 MAD'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '6px' }}>
                      {financesData?.kpis?.next_payout_sub || 'Prochain virement : Lundi 16 nov.'}
                    </div>
                  </div>
                </div>

                {/* Table Finances */}
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #f1f5f9', color: '#64748b', fontSize: '0.8rem' }}>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Mois</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Chiffre d'Affaires Immo</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Chiffre d'Affaires Auto</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Total Brut</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Commissions Tiki</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Net Versé (MAD)</th>
                        <th style={{ padding: '12px 14px', fontWeight: 600 }}>Statut Virement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(financesData?.history || [
                        { month: 'Novembre 2026 (En cours)', immo: '58 530 MAD', auto: '32 450 MAD', total: '90 980 MAD', comm: '- 7 880 MAD', net: '83 100 MAD', status: 'En cours (Lundi 16)', statusBg: '#fef3c7', statusColor: '#d97706', isNetGreen: true },
                        { month: 'Octobre 2026', immo: '48 200 MAD', auto: '26 300 MAD', total: '74 500 MAD', comm: '- 6 450 MAD', net: '68 050 MAD', status: 'Virement Exécuté', statusBg: '#ecfdf5', statusColor: '#059669' },
                        { month: 'Septembre 2026', immo: '45 100 MAD', auto: '23 800 MAD', total: '68 900 MAD', comm: '- 5 960 MAD', net: '62 940 MAD', status: 'Virement Exécuté', statusBg: '#ecfdf5', statusColor: '#059669' },
                      ]).map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{row.month}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{row.immo}</td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{row.auto}</td>
                          <td style={{ padding: '16px 14px', color: '#0f172a' }}><strong>{row.total}</strong></td>
                          <td style={{ padding: '16px 14px', color: '#475569' }}>{row.comm}</td>
                          <td style={{ padding: '16px 14px', color: row.isNetGreen ? '#059669' : '#0f172a' }}>
                            <strong>{row.net}</strong>
                          </td>
                          <td style={{ padding: '16px 14px' }}>
                            <span style={{
                              background: row.statusBg,
                              color: row.statusColor,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '12px',
                              display: 'inline-block'
                            }}>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= ONGLET 7 : MESSAGES MULTI-FLUX ================= */}
            {activeTab === 'messages' && (
              <div className="dash-tab-pane active" id="mixed-pane-messages">
                <div style={{ marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Boîte de Réception Multi-Flux
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                    Tous vos échanges en un seul endroit : voyageurs de vos logements, locataires de vos voitures et réservations personnelles
                  </p>
                </div>

                {(() => {
                  const activeConvo = conversationsList.find(c => Number(c.id) === Number(selectedConvoId)) || conversationsList[0];
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', minHeight: '480px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                      {/* Volet Gauche : Liste des Conversations */}
                      <div style={{ borderRight: '1px solid #e2e8f0', padding: '16px', background: '#ffffff', overflowY: 'auto', maxHeight: '520px' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '14px' }}>
                          FLUX ACTIFS
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {conversationsList.length === 0 ? (
                            <div style={{ padding: '24px 12px', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                              Aucune conversation active
                            </div>
                          ) : (
                            conversationsList.map((c) => {
                              const isSel = Number(selectedConvoId) === Number(c.id);
                              const contactName = c.participant_name || c.client_name || (c.interlocutor && c.interlocutor.name) || c.name || 'Contact';
                              const roleBadge = c.role_badge || c.category || 'Voyageur';
                              const isSupport = roleBadge === 'Support 24/7' || c.stream_type === 'support';
                              const isVip = roleBadge === 'VIP Pro';
                              const isAuto = roleBadge === 'Locataire Auto' || c.stream_type === 'auto' || roleBadge === 'Auto';

                              const badgeBg = isSupport ? '#f3e8ff' : isVip ? '#ecfdf5' : isAuto ? '#e0f2fe' : '#eff6ff';
                              const badgeColor = isSupport ? '#7e22ce' : isVip ? '#059669' : isAuto ? '#0369a1' : '#1451f1';
                              const lastText = c.last_message?.body || c.last_message?.text || c.last_message?.content || 'Nouvel échange';

                              return (
                                <div
                                  key={c.id}
                                  onClick={() => setSelectedConvoId(c.id)}
                                  style={{
                                    padding: '12px',
                                    background: '#ffffff',
                                    border: isSel ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                    <strong style={{ fontSize: '0.85rem', color: isSel ? '#1451f1' : '#0f172a' }}>{contactName}</strong>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', background: badgeBg, color: badgeColor, borderRadius: '10px' }}>
                                      {roleBadge}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {(c.property || c.subject || 'Séjour Tiki')} : {lastText}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                      {/* Volet Droit : Conversation Actuelle */}
                      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#ffffff', height: '520px' }}>
                        {activeConvo ? (
                          <>
                            <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '14px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                                  {activeConvo.client_name || (activeConvo.interlocutor && activeConvo.interlocutor.name) || activeConvo.name}
                                </h4>
                                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                  {activeConvo.property || activeConvo.subject || 'Séjour Tiki'}
                                </span>
                              </div>
                              <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#059669' }}></span>
                                En ligne
                              </span>
                            </div>

                            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px', paddingRight: '6px', maxHeight: '340px', marginBottom: '16px' }} id="mixedChatThread">
                              {loadingMessages && convoMessages.length === 0 ? (
                                <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem', marginTop: '40px' }}>
                                  Chargement des échanges...
                                </div>
                              ) : convoMessages.length === 0 ? (
                                <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem', marginTop: '40px' }}>
                                  Aucun message pour le moment. Répondez ci-dessous.
                                </div>
                              ) : (
                                convoMessages.map((msg, idx) => {
                                  const isMe = msg.is_me || (user?.id && Number(msg.sender_id) === Number(user.id));
                                  const text = msg.body || msg.text || msg.content || '';
                                  const timeStr = msg.time || (msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

                                  return (
                                    <div
                                      key={msg.id || idx}
                                      style={{
                                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                                        background: isMe ? '#1451f1' : '#f1f5f9',
                                        color: isMe ? '#ffffff' : '#0f172a',
                                        padding: '12px 16px',
                                        borderRadius: '16px',
                                        maxWidth: '78%',
                                        fontSize: '0.85rem',
                                        lineHeight: 1.4
                                      }}
                                    >
                                      {text}
                                      <div style={{ fontSize: '0.7rem', color: isMe ? '#bfdbfe' : '#64748b', marginTop: '4px', textAlign: 'right' }}>
                                        {timeStr}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>

                            {/* Zone de saisie */}
                            <form
                              onSubmit={handleSendMixteMessage}
                              style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
                            >
                              <input
                                type="text"
                                placeholder="Écrivez votre message..."
                                value={newMsgText}
                                onChange={(e) => setNewMsgText(e.target.value)}
                                style={{
                                  flex: 1,
                                  padding: '10px 16px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '8px',
                                  fontSize: '0.85rem',
                                  outline: 'none',
                                }}
                              />
                              <button
                                type="submit"
                                style={{
                                  background: '#1451f1',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '10px 20px',
                                  fontWeight: 700,
                                  fontSize: '0.85rem',
                                  cursor: 'pointer',
                                }}
                              >
                                Envoyer
                              </button>
                            </form>
                          </>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '0.9rem' }}>
                            Sélectionnez une discussion à gauche pour afficher les messages.
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

              </div>
            )}

            {/* ================= ONGLET 8 : RÔLES & PARAMÈTRES ================= */}
            {activeTab === 'account' && (
              <div className="dash-tab-pane active" id="mixed-pane-account">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Configuration du Compte & Droits Cumulés
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0 0' }}>
                      Gérez les privilèges associés à votre compte unique Tiki.ma (Dahir n° 09-08 CNDP)
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => handleExportAccountReport('csv')}
                      style={{
                        background: '#ffffff',
                        color: '#475569',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportAccountReport('pdf')}
                      style={{
                        background: '#ffffff',
                        color: '#475569',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                        <polyline points="10 9 9 9 8 9" />
                      </svg>
                      Rapport Global PDF
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  {/* Colonne Gauche : Droits et Accréditations */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: '0 0 16px 0' }}>
                      Rôles & Droits Rattachés au Compte
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* Rôle 1 : Client / Voyageur */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>
                            {accountSettings?.roles?.traveler?.title || 'Client / Voyageur'}
                          </strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {accountSettings?.roles?.traveler?.description || 'Droit de réserver des logements, louer des véhicules et payer via CMI'}
                          </span>
                        </div>
                        <span style={{ background: '#ecfdf5', color: '#059669', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '10px' }}>
                          {accountSettings?.roles?.traveler?.status_badge || 'Actif'}
                        </span>
                      </div>

                      {/* Rôle 2 : Hôte Immobilier Professionnel */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>
                            {accountSettings?.roles?.immo?.title || 'Hôte Immobilier Professionnel'}
                          </strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {accountSettings?.roles?.immo?.description || 'Publication d\'annonces de riads/villas, gestion des tarifs et encaissements'}
                          </span>
                          {accountSettings?.roles?.immo?.reference && (
                            <div style={{ fontSize: '0.68rem', color: '#1451f1', marginTop: '3px', fontWeight: 600 }}>
                              Réf : {accountSettings.roles.immo.reference} · Valide jusqu'au {accountSettings.roles.immo.valid_until}
                            </div>
                          )}
                        </div>
                        <span style={{ background: '#eff6ff', color: '#1451f1', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '10px' }}>
                          {accountSettings?.roles?.immo?.status_badge || 'Profil actif'}
                        </span>
                      </div>

                      {/* Rôle 3 : Loueur Automobile Agréé */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>
                            {accountSettings?.roles?.auto?.title || 'Loueur Automobile Agréé'}
                          </strong>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {accountSettings?.roles?.auto?.description || 'Flotte de location, contrats dématérialisés et caution CMI pré-autorisée'}
                          </span>
                          {accountSettings?.roles?.auto?.reference && (
                            <div style={{ fontSize: '0.68rem', color: '#0369a1', marginTop: '3px', fontWeight: 600 }}>
                              Réf : {accountSettings.roles.auto.reference} · Valide jusqu'au {accountSettings.roles.auto.valid_until}
                            </div>
                          )}
                        </div>
                        <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '10px' }}>
                          {accountSettings?.roles?.auto?.status_badge || 'Profil actif'}
                        </span>
                      </div>
                    </div>

                    <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
                      <button
                        type="button"
                        onClick={handleVerifyAccreditations}
                        disabled={verifyingAccreditations}
                        style={{
                          background: '#ffffff',
                          color: '#0f172a',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '8px 16px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: verifyingAccreditations ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        {verifyingAccreditations ? (
                          'Vérification en cours...'
                        ) : (
                          <>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                              <polyline points="22 4 12 14.01 9 11.01" />
                            </svg>
                            Vérifier Validité des Accréditations
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Colonne Droite : Compte Bancaire & Sécurité */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: '0 0 16px 0' }}>
                      Compte Bancaire Centralisé de Virement
                    </h3>

                    <form onSubmit={handleSaveAccountSettings}>
                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
                          Banque Domiciliataire :
                        </label>
                        <input
                          type="text"
                          value={bankFormData.bank_name}
                          onChange={(e) => setBankFormData({ ...bankFormData, bank_name: e.target.value })}
                          placeholder="Ex: Attijariwafa Bank Maroc"
                          style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
                          required
                        />
                      </div>

                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
                          Relevé d'Identité Bancaire (RIB - 24 chiffres) :
                        </label>
                        <input
                          type="text"
                          value={bankFormData.rib}
                          onChange={(e) => setBankFormData({ ...bankFormData, rib: e.target.value })}
                          placeholder="007  640  0001234567890123  45"
                          style={{ width: '100%', padding: '10px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                          required
                        />
                        <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
                          Norme Bank Al-Maghrib : 24 chiffres continus (les espaces sont nettoyés automatiquement).
                        </span>
                      </div>

                      <div style={{ marginBottom: '18px' }}>
                        <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
                          Authentification Forte (Double Facteur 2FA) :
                        </label>
                        <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#059669' }}></span>
                          {accountSettings?.security?.label || 'Activé par SMS & App Authenticator'}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={savingAccount}
                        style={{
                          width: '100%',
                          background: savingAccount ? '#94a3b8' : '#1451f1',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '11px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: savingAccount ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {savingAccount ? 'Enregistrement en cours...' : 'Sauvegarder les Paramètres du Compte'}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            </main>

        </div>

      </div>
    </div>
  );
};
