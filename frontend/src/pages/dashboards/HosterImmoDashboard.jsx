import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';
import { dashboardApi } from '../../services/api';


export const HosterImmoDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview, properties, calendar, pricing, bookings, photos, finances, interventions, messages, settings, crm
  const [propertySearch, setPropertySearch] = useState('');
  const [bookingFilterStatus, setBookingFilterStatus] = useState('all');
  const [pricingProp, setPricingProp] = useState('Riad Anour Médina');
  const [pricingBasePrice, setPricingBasePrice] = useState(1200);
  const [pricingWeekend, setPricingWeekend] = useState(15);
  const [pricingCleaning, setPricingCleaning] = useState(350);
  const [selectedCalProp, setSelectedCalProp] = useState('Riad Anour Médina');
  const [calMonth, setCalMonth] = useState('Novembre 2026');
  const [calDays, setCalDays] = useState([
    { day: 1, status: 'open', label: 'Libre', price: 1200 },
    { day: 2, status: 'open', label: 'Libre', price: 1200 },
    { day: 3, status: 'open', label: 'Libre', price: 1200 },
    { day: 4, status: 'open', label: 'Libre', price: 1200 },
    { day: 5, status: 'open', label: 'Libre', price: 1200 },
    { day: 6, status: 'booked', label: 'Sophie Martin', price: 1200 },
    { day: 7, status: 'booked', label: 'Sophie Martin', price: 1200 },
    { day: 8, status: 'booked', label: 'Sophie Martin', price: 1200 },
    { day: 9, status: 'booked', label: 'Sophie Martin', price: 1200 },
    { day: 10, status: 'booked', label: 'Sophie Martin', price: 1200 },
    { day: 11, status: 'booked', label: 'Sophie Martin', price: 1200 },
    { day: 12, status: 'open', label: 'Libre', price: 1200 },
    { day: 13, status: 'open', label: 'Libre', price: 1200 },
    { day: 14, status: 'open', label: 'Libre', price: 1200 },
    { day: 15, status: 'open', label: 'Libre', price: 1200 },
    { day: 16, status: 'open', label: 'Libre', price: 1200 },
    { day: 17, status: 'open', label: 'Libre', price: 1200 },
    { day: 18, status: 'open', label: 'Libre', price: 1200 },
    { day: 19, status: 'open', label: 'Libre', price: 1200 },
    { day: 20, status: 'blocked', label: 'Travaux entretien', price: 1200 },
    { day: 21, status: 'blocked', label: 'Travaux entretien', price: 1200 },
    { day: 22, status: 'open', label: 'Libre', price: 1200 },
    { day: 23, status: 'open', label: 'Libre', price: 1200 },
    { day: 24, status: 'open', label: 'Libre', price: 1200 },
    { day: 25, status: 'open', label: 'Libre', price: 1200 },
    { day: 26, status: 'booked', label: 'Maria Fernandez', price: 1200 },
    { day: 27, status: 'booked', label: 'Maria Fernandez', price: 1200 },
    { day: 28, status: 'booked', label: 'Maria Fernandez', price: 1200 },
    { day: 29, status: 'booked', label: 'Maria Fernandez', price: 1200 },
    { day: 30, status: 'booked', label: 'Maria Fernandez', price: 1200 },
  ]);
  const [photosProp, setPhotosProp] = useState('Riad Anour Médina');
  const [interventionsFilter, setInterventionsFilter] = useState('all');
  const [selectedConvo, setSelectedConvo] = useState('maria');
  const [newMsgText, setNewMsgText] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { sender: 'Maria Fernandez', time: '10:42', text: 'Bonjour Karim ! Notre vol arrive à 14h à Marrakech Menara, seras-tu présent pour le check-in ?', isHost: false },
    { sender: 'Moi (Karim)', time: '10:48', text: 'Bonjour Maria ! Absolument, je vous accueillerai en personne au patio avec le thé de bienvenue traditionnel. Bon vol !', isHost: true }
  ]);
  const [dbStats, setDbStats] = useState(null);
  const [interventionsList, setInterventionsList] = useState([]);
  const [crmClientsList, setCrmClientsList] = useState([]);
  const [payoutsList, setPayoutsList] = useState([]);
  const [calendarBlocks, setCalendarBlocks] = useState([]);
  const [priceRules, setPriceRules] = useState([]);


  const [propertyStatusFilter, setPropertyStatusFilter] = useState('all');
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);
  const [newPropTitle, setNewPropTitle] = useState('');
  const [newPropType, setNewPropType] = useState('Riad');
  const [newPropCity, setNewPropCity] = useState('Marrakech');
  const [newPropSector, setNewPropSector] = useState('');
  const [newPropStreet, setNewPropStreet] = useState('');
  const [newPropPrice, setNewPropPrice] = useState('');
  const [newPropCapacity, setNewPropCapacity] = useState('6');
  const [newPropDesc, setNewPropDesc] = useState('');
  const [newPropGpsCoords, setNewPropGpsCoords] = useState(null);
  const [newPropPhotoFiles, setNewPropPhotoFiles] = useState([]);
  const [newPropAmenities, setNewPropAmenities] = useState(['Piscine', 'Wifi haut débit', 'Climatisation']);

  const toggleAmenity = (amenity) => {
    setNewPropAmenities(prev =>
      prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]
    );
  };

  const handlePickGps = () => {
    setNewPropGpsCoords('31.6295° N, 7.9811° W (Médina)');
    showToast('Position GPS capturée : 31.6295° N, 7.9811° W');
  };

  const handleAddPropertySubmit = async (e) => {
    e.preventDefault();
    if (!newPropTitle.trim()) {
      showToast("Veuillez renseigner le nom de l'hébergement");
      return;
    }

    try {
      await dashboardApi.createHostProperty({
        title: newPropTitle,
        city: newPropCity,
        type: newPropType,
        price: Number(newPropPrice) || 1400,
        capacity: Number(newPropCapacity) || 6,
        description: newPropDesc,
      });
      showToast('Annonce créée avec succès et enregistrée en base MySQL !');
      await loadAllHostData();
    } catch (err) {
      console.error('[handleCreateProperty] Error:', err);
      showToast("Erreur lors de la création de l'annonce", 'error');
    }

    setIsAddPropertyModalOpen(false);
    setNewPropTitle('');
    setNewPropSector('');
    setNewPropStreet('');
    setNewPropPrice('');
    setNewPropDesc('');
    setNewPropPhotoFiles([]);
  };

  const handleEditProperty = async (p) => {
    const newTitle = window.prompt(`Modifier le titre du logement :`, p.title);
    if (newTitle === null) return;
    const newPrice = window.prompt(`Modifier le tarif par nuit pour "${newTitle || p.title}" (MAD) :`, p.price);
    if (newPrice === null || isNaN(newPrice)) return;

    try {
      await dashboardApi.updateHostProperty(p.id, {
        title: newTitle || p.title,
        price: Number(newPrice)
      });
      showToast(`Annonce "${newTitle || p.title}" mise à jour en base MySQL !`);
      await loadAllHostData();
    } catch (err) {
      console.error('[handleEditProperty] Error:', err);
      showToast("Erreur lors de la mise à jour de l'annonce", 'error');
    }
  };

  const handleDeleteProperty = async (p) => {
    if (window.confirm(`Supprimer définitivement l'annonce "${p.title}" de la base de données ?`)) {
      try {
        await dashboardApi.deleteHostProperty(p.id);
        showToast(`Annonce "${p.title}" supprimée de la base MySQL.`);
        await loadAllHostData();
      } catch (err) {
        console.error('[handleDeleteProperty] Error:', err);
        showToast("Erreur lors de la suppression de l'annonce", 'error');
      }
    }
  };

  const handleTogglePropertyStatus = async (id, currentStatus) => {
    try {
      await dashboardApi.togglePropertyStatus(id);
      showToast(`Statut de l'annonce mis à jour en base MySQL !`);
      await loadAllHostData();
    } catch (e) {
      console.error('[handleTogglePropertyStatus] Error:', e);
      showToast("Erreur lors de la mise à jour du statut", "error");
    }
  };

  const handleDayClick = async (d) => {
    if (d.status === 'booked') {
      showToast(`Date ${d.day} Novembre déjà réservée par ${d.label}`);
      return;
    }
    const nextStatus = d.status === 'open' ? 'blocked' : 'open';
    const dayStr = String(d.day).padStart(2, '0');
    const dateStr = `2026-11-${dayStr}`;
    try {
      await dashboardApi.saveImmoCalendar({
        property_id: properties[0]?.id || 1,
        property_name: selectedCalProp,
        start_date: dateStr,
        end_date: dateStr,
        status: nextStatus,
        reason: nextStatus === 'blocked' ? "Bloqué manuellement par l'hôte" : "Disponible"
      });
      showToast(nextStatus === 'blocked' ? `Date ${d.day} Novembre bloquée en base MySQL` : `Date ${d.day} Novembre libérée en base MySQL`);
      await loadAllHostData();
    } catch (err) {
      console.error('API error block date', err);
      showToast("Erreur lors de la mise à jour du calendrier", "error");
    }
  };

  const handleBlockPeriod = async () => {
    const dates = window.prompt("Période à bloquer (ex: 2026-11-20 au 2026-11-22) :", "2026-11-20 au 2026-11-22");
    if (!dates) return;
    const reason = window.prompt("Motif du blocage :", "Maintenance & Travaux");
    try {
      await dashboardApi.saveImmoCalendar({
        property_id: properties[0]?.id || 1,
        property_name: selectedCalProp,
        start_date: '2026-11-20',
        end_date: '2026-11-22',
        status: 'blocked',
        reason: reason || 'Travaux de rénovation'
      });
      showToast(`Période bloquée avec succès en base MySQL : ${reason || 'Travaux'}`);
      await loadAllHostData();
    } catch (err) {
      showToast("Erreur lors du blocage de la période", "error");
    }
  };

  const handleSavePricing = async () => {
    try {
      await dashboardApi.savePriceRules({
        property_id: properties[0]?.id || 1,
        property_name: pricingProp,
        base_price: Number(pricingBasePrice) || 1200,
        weekend_increase_pct: Number(pricingWeekend) || 15,
        cleaning_fee: Number(pricingCleaning) || 350,
        min_stay_days: 2,
      });
      showToast(`Grille tarifaire de "${pricingProp}" enregistrée en base MySQL !`);
      await loadAllHostData();
    } catch (err) {
      console.error('[handleSavePricing] Error:', err);
      showToast("Erreur lors de l'enregistrement des tarifs", 'error');
    }
  };

  const handleAddIntervention = async () => {
    const title = window.prompt("Titre de l'intervention (ex: Grand Ménage de sortie, Entretien piscine) :", "Ménage approfondi & Linge");
    if (!title) return;
    const assigned = window.prompt("Prestataire assigné :", "Équipe Conciergerie Marrakech");
    try {
      await dashboardApi.saveIntervention({
        property_id: properties[0]?.id || 1,
        title: title,
        assigned_to: assigned || 'Équipe Tiki Entretien',
        scheduled_date: '2026-11-20',
        scheduled_time: '11:00',
        cost: 350
      });
      showToast(`Intervention "${title}" planifiée et enregistrée en base MySQL !`);
      await loadAllHostData();
    } catch (err) {
      console.error('API Error save intervention', err);
      showToast("Erreur lors de l'enregistrement de l'intervention", 'error');
    }
  };

  const handleToggleIntervention = async (item) => {
    try {
      await dashboardApi.toggleInterventionStatus(item.id);
      showToast(`Statut de l'intervention mis à jour en base MySQL !`);
      await loadAllHostData();
    } catch (e) {
      console.error('API Error toggle intervention', e);
      showToast("Erreur lors de la mise à jour du statut", "error");
    }
  };

  const handleAddCrmClient = async () => {
    const name = window.prompt("Nom complet du voyageur :", "Thomas Laurent");
    if (!name) return;
    const cin = window.prompt("N° Passeport ou CIN :", "FB992144");
    try {
      await dashboardApi.saveImmoCrm({
        client_name: name,
        cin_passport: cin || 'AA123456',
        nationality: 'Française',
        client_email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        client_phone: '+33 6 12 34 56 78',
        vip: false,
        dgsn_status: 'conforme',
        total_spent: 6000
      });
      showToast(`Fiche DGSN de ${name} enregistrée en base MySQL !`);
      await loadAllHostData();
    } catch (err) {
      console.error('API Error save crm', err);
      showToast("Erreur lors de l'enregistrement de la fiche client", 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      await dashboardApi.updateHostProfile({
        name: hostSettingsName,
        email: hostSettingsEmail,
        phone: hostSettingsPhone,
        company_name: properties[0]?.title || 'Riad Anour Médina',
        bank_name: hostBankName,
        rib_holder: hostRibHolder,
        rib: hostRibNumber
      });
      showToast("Profil hôte et RIB enregistrés en base MySQL !");
      await loadAllHostData();
    } catch (err) {
      console.error('API Error save profile', err);
      showToast("Erreur lors de l'enregistrement du profil", 'error');
    }
  };
  const [hostSettingsName, setHostSettingsName] = useState('Karim El Mansouri');
  const [hostSettingsEmail, setHostSettingsEmail] = useState('karim.elmansouri@tiki-host.ma');
  const [hostSettingsPhone, setHostSettingsPhone] = useState('+212 661 234 567');
  const [hostBankName, setHostBankName] = useState('Attijariwafa Bank');
  const [hostRibHolder, setHostRibHolder] = useState('Karim El Mansouri');
  const [hostRibNumber, setHostRibNumber] = useState('007 780 0001234567890123 45');
  const [crmSearch, setCrmSearch] = useState('');
  const [crmSegmentFilter, setCrmSegmentFilter] = useState('all');
  // Annonces Immobilières (chargées depuis MySQL via /api/host/immo/dashboard)
  const [properties, setProperties] = useState([]);

  // Réservations V1.1 (chargées depuis MySQL via /api/host/immo/dashboard)
  const [bookings, setBookings] = useState([]);

  // Connexion API Réelle Hôte Immobilier Backend Laravel & MySQL
  const loadAllHostData = async () => {
    try {
      const [immoRes, calRes, intervRes, crmRes, finRes, profRes] = await Promise.allSettled([
        dashboardApi.getHostImmoDashboard(),
        dashboardApi.getImmoCalendar(),
        dashboardApi.getInterventions(),
        dashboardApi.getImmoCrm(),
        dashboardApi.getHostFinances(),
        dashboardApi.getHostProfile()
      ]);

      if (immoRes.status === 'fulfilled' && immoRes.value) {
        const res = immoRes.value;
        if (Array.isArray(res.properties)) setProperties(res.properties);
        if (Array.isArray(res.bookings)) setBookings(res.bookings);
        if (res.stats) setDbStats(res.stats);
        if (res.host) {
          if (res.host.name) setHostSettingsName(res.host.name);
          if (res.host.email) setHostSettingsEmail(res.host.email);
          if (res.host.phone) setHostSettingsPhone(res.host.phone);
        }
      }
      if (calRes.status === 'fulfilled' && calRes.value) {
        if (calRes.value.blocks) {
          setCalendarBlocks(calRes.value.blocks);
          const blockedDays = [];
          calRes.value.blocks.forEach(b => {
            if (b.status === 'blocked') {
              const s = new Date(b.start_date).getDate();
              const e = new Date(b.end_date || b.start_date).getDate();
              for (let day = s; day <= e; day++) {
                if (!blockedDays.includes(day)) blockedDays.push(day);
              }
            }
          });
          setCalDays(prev => prev.map(day => {
            if (day.status === 'booked') return day;
            if (blockedDays.includes(day.day)) {
              return { ...day, status: 'blocked', label: 'Bloqué hôte' };
            } else {
              return { ...day, status: 'open', label: 'Libre' };
            }
          }));
        }
        if (calRes.value.price_rules) {
          setPriceRules(calRes.value.price_rules);
          if (calRes.value.price_rules.base_price) setPricingBasePrice(Number(calRes.value.price_rules.base_price));
          if (calRes.value.price_rules.weekend_increase_pct) setPricingWeekend(Number(calRes.value.price_rules.weekend_increase_pct));
          if (calRes.value.price_rules.cleaning_fee) setPricingCleaning(Number(calRes.value.price_rules.cleaning_fee));
        }
      }
      if (intervRes.status === 'fulfilled' && intervRes.value?.interventions) {
        setInterventionsList(intervRes.value.interventions);
      }
      if (crmRes.status === 'fulfilled' && crmRes.value?.clients) {
        setCrmClientsList(crmRes.value.clients);
      }
      if (finRes.status === 'fulfilled' && finRes.value) {
        if (finRes.value.payouts) setPayoutsList(finRes.value.payouts);
      }
      if (profRes.status === 'fulfilled' && profRes.value?.profile) {
        const p = profRes.value.profile;
        if (p.name) setHostSettingsName(p.name);
        if (p.email) setHostSettingsEmail(p.email);
        if (p.phone) setHostSettingsPhone(p.phone);
        if (p.bank_name) setHostBankName(p.bank_name);
        if (p.rib_holder) setHostRibHolder(p.rib_holder);
        if (p.rib) setHostRibNumber(p.rib);
      }
    } catch (err) {
      console.warn('API Host Immo: mode aperçu local', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllHostData();
  }, []);

  const fetchDashboardData = loadAllHostData;

  const handleAcceptBooking = async (bookingOrId, guestName) => {
    const bookingId = typeof bookingOrId === 'object' && bookingOrId !== null
      ? (bookingOrId.id || bookingOrId.raw_id || bookingOrId.reference)
      : bookingOrId;
    const name = typeof bookingOrId === 'object' && bookingOrId !== null
      ? (bookingOrId.traveler || bookingOrId.guestName || guestName || 'Voyageur')
      : (guestName || 'Voyageur');

    try {
      const res = await dashboardApi.acceptHostBooking(bookingId);
      const msg = res?.data?.message || res?.message || `Demande de séjour pour ${name} acceptée avec succès !`;
      showToast(msg);
      await fetchDashboardData();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || "Erreur lors de l'acceptation de la réservation";
      showToast(`Échec acceptation : ${errMsg}`, 'error');
      console.error('[handleAcceptBooking] API Error:', err);
    }
  };

  const handleRejectBooking = async (bookingOrId, guestName) => {
    const bookingId = typeof bookingOrId === 'object' && bookingOrId !== null
      ? (bookingOrId.id || bookingOrId.raw_id || bookingOrId.reference)
      : bookingOrId;
    const name = typeof bookingOrId === 'object' && bookingOrId !== null
      ? (bookingOrId.traveler || bookingOrId.guestName || guestName || 'Voyageur')
      : (guestName || 'Voyageur');

    const reason = window.prompt(`Motif du refus pour ${name} (les dates seront immédiatement libérées) :`, 'Dates non disponibles');
    if (!reason) return;

    try {
      const res = await dashboardApi.rejectHostBooking(bookingId, reason);
      const msg = res?.data?.message || res?.message || `Réservation pour ${name} refusée.`;
      showToast(msg);
      await fetchDashboardData();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || "Erreur lors du refus de la réservation";
      showToast(`Échec refus : ${errMsg}`, 'error');
      console.error('[handleRejectBooking] API Error:', err);
    }
  };

  const pendingBookings = bookings.filter((b) => b.status === 'pending_host');

  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedBookingDetails, setSelectedBookingDetails] = useState(null);
  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [newBookingData, setNewBookingData] = useState({
    property_id: '',
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    country: 'Maroc',
    start_date: '',
    end_date: '',
    guests_count: 2,
    total_amount: '',
    status: 'confirmed',
  });

  const handleCancelBooking = async (b) => {
    const bookingId = b.id || b.raw_id || b.reference;
    const name = b.traveler || b.guestName || 'Voyageur';
    const reason = window.prompt(`Motif d'annulation de la réservation pour ${name} :`, 'Demande d’annulation convenue avec le voyageur');
    if (reason === null) return;
    try {
      const res = await dashboardApi.cancelHostBooking(bookingId, reason);
      const msg = res?.data?.message || res?.message || `Réservation ${b.reference || bookingId} annulée avec succès.`;
      showToast(msg);
      await fetchDashboardData();
    } catch (err) {
      console.error('[handleCancelBooking] Error:', err);
      const errMsg = err.response?.data?.message || err.message || "Erreur lors de l'annulation";
      showToast(`Échec annulation : ${errMsg}`, 'error');
    }
  };

  const handleContactTraveler = (b) => {
    const guestName = b.guestName || b.traveler || 'Voyageur';
    const propertyTitle = b.propertyTitle || b.property || b.property_name || 'Riad Anour';
    window.dispatchEvent(
      new CustomEvent('tiki:open-chat', {
        detail: {
          guestName,
          propertyTitle,
          bookingId: b.reference || b.id,
        },
      })
    );
    showToast(`Discussion ouverte avec ${guestName}`);
  };

  const handleOpenBookingDetails = (b) => {
    setSelectedBookingDetails(b);
  };

  const handleDownloadContract = (b) => {
    const refOrId = b.reference || b.id;
    const contractUrl = b.contract_url || `http://localhost:8000/api/bookings/${refOrId}/contract`;
    window.open(contractUrl, '_blank');
  };

  const handleExportBookingsCSV = () => {
    const rows = filteredBookings.map((b) => ({
      Reference: b.reference || b.id,
      Logement: b.propertyTitle || b.property || b.property_name || '',
      Voyageur: b.guestName || b.traveler || '',
      Email: b.email || '',
      Telephone: b.phone || '',
      Pays: b.country || '',
      Arrivee: b.start || b.dates?.split('—')[0]?.trim() || '',
      Depart: b.end || b.dates?.split('—')[1]?.split('(')[0]?.trim() || '',
      Nuits: b.nights || 1,
      Voyageurs: b.guests || 2,
      Montant_MAD: b.gross || b.gross_amount || 0,
      Acompte_MAD: b.deposit_amount || 0,
      Solde_MAD: b.balance_due || 0,
      Statut: b.status || '',
    }));

    if (rows.length === 0) {
      showToast('Aucune réservation à exporter.', 'error');
      return;
    }

    const headers = Object.keys(rows[0]).join(';');
    const csvContent = [
      headers,
      ...rows.map((r) => Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')),
    ].join('\r\n');

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `reservations-tiki-immo-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Export CSV téléchargé avec succès !');
  };

  const handleCreateManualBooking = async (e) => {
    e.preventDefault();
    if (!newBookingData.guest_name.trim()) {
      showToast('Veuillez renseigner le nom du voyageur.', 'error');
      return;
    }
    if (!newBookingData.start_date || !newBookingData.end_date) {
      showToast('Veuillez sélectionner les dates d’arrivée et de départ.', 'error');
      return;
    }
    try {
      const selectedProp = properties.find((p) => String(p.id) === String(newBookingData.property_id)) || properties[0];
      const payload = {
        property_id: selectedProp?.id || 1,
        guest_name: newBookingData.guest_name,
        guest_email: newBookingData.guest_email || `${newBookingData.guest_name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        guest_phone: newBookingData.guest_phone || '+212 600 000000',
        country: newBookingData.country || 'Maroc',
        start_date: newBookingData.start_date,
        end_date: newBookingData.end_date,
        guests_count: Number(newBookingData.guests_count) || 2,
        total_amount: Number(newBookingData.total_amount) || 0,
        status: newBookingData.status || 'confirmed',
      };
      const res = await dashboardApi.createHostBooking(payload);
      showToast(res?.message || 'Nouvelle réservation enregistrée avec succès en base MySQL !');
      setIsNewBookingModalOpen(false);
      setNewBookingData({
        property_id: '',
        guest_name: '',
        guest_email: '',
        guest_phone: '',
        country: 'Maroc',
        start_date: '',
        end_date: '',
        guests_count: 2,
        total_amount: '',
        status: 'confirmed',
      });
      await fetchDashboardData();
    } catch (err) {
      console.error('[handleCreateManualBooking] Error:', err);
      showToast(err.response?.data?.message || err.message || "Erreur lors de l'enregistrement de la réservation", 'error');
    }
  };

  const filteredProperties = properties.filter((p) => {
    if (propertyStatusFilter !== 'all' && p.status !== propertyStatusFilter) return false;
    if (!propertySearch.trim()) return true;
    const q = propertySearch.toLowerCase();
    const title = (p.title || p.name || '').toLowerCase();
    const city = (p.city || '').toLowerCase();
    const type = (p.type || '').toLowerCase();
    return title.includes(q) || city.includes(q) || type.includes(q);
  });

  const currentNetRevenue = dbStats?.net_payout
    ? String(dbStats.net_payout).replace(/\s*MAD/i, '').trim()
    : '172 965';

  const recentOverviewBookings = bookings || [];

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilterStatus !== 'all') {
      const bStatus = (b.status || '').toLowerCase();
      if (bookingFilterStatus === 'attente' && bStatus !== 'pending_host' && bStatus !== 'pending' && bStatus !== 'attente') return false;
      if (bookingFilterStatus === 'confirme' && bStatus !== 'confirmed' && bStatus !== 'confirme') return false;
      if (bookingFilterStatus === 'termine' && bStatus !== 'completed' && bStatus !== 'termine') return false;
      if (bookingFilterStatus === 'annule' && bStatus !== 'cancelled' && bStatus !== 'annule' && bStatus !== 'rejected') return false;
    }
    if (bookingSearch.trim()) {
      const q = bookingSearch.toLowerCase();
      const ref = (b.reference || String(b.id) || '').toLowerCase();
      const prop = (b.propertyTitle || b.property || b.property_name || '').toLowerCase();
      const guest = (b.guestName || b.traveler || '').toLowerCase();
      const email = (b.email || '').toLowerCase();
      const phone = (b.phone || '').toLowerCase();
      if (!ref.includes(q) && !prop.includes(q) && !guest.includes(q) && !email.includes(q) && !phone.includes(q)) {
        return false;
      }
    }
    return true;
  });


  return (
    <div className="page-view active min-h-screen bg-[#f8fafc] w-full pb-16" id="view-host-dashboard" style={{ paddingBottom: "80px" }}>
      <div className="w-full dash-page-container pb-16" style={{ paddingLeft: '32px', paddingRight: '32px', paddingTop: '36px', paddingBottom: '80px' }}>
        
        <div className="dash-split-layout" style={{ paddingTop: '16px' }}>
        
        {/* Colonne Gauche : Sidebar Navigation Hôte Immobilier */}
        <aside className="dash-sidebar">
          <nav className="dash-sidebar-nav">
            <button
              type="button"
              className={`dash-side-link ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
                <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              </svg>
              <span>Vue d'ensemble</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'properties' ? 'active' : ''}`}
              onClick={() => setActiveTab('properties')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
              <span>Mes annonces</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'calendar' ? 'active' : ''}`}
              onClick={() => setActiveTab('calendar')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span>Calendriers & Dispos</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'pricing' ? 'active' : ''}`}
              onClick={() => setActiveTab('pricing')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
              <span>Tarifs & Saison</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'bookings' ? 'active' : ''}`}
              onClick={() => setActiveTab('bookings')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="8.5" cy="7" r="4"></circle>
                <polyline points="17 11 19 13 23 9"></polyline>
              </svg>
              <span>Réservations</span>
              {pendingBookings && pendingBookings.length > 0 && (
                <span className="badge-count-pill" style={{ marginLeft: 'auto', background: '#f59e0b', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '10px' }}>
                  {pendingBookings.length}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'photos' ? 'active' : ''}`}
              onClick={() => setActiveTab('photos')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <span>Photos & Galerie</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'finances' ? 'active' : ''}`}
              onClick={() => setActiveTab('finances')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                <path d="M4 6v12c0 1.1.9 2 2 2h14v-4"></path>
                <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"></path>
              </svg>
              <span>Revenus & Versements</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'interventions' ? 'active' : ''}`}
              onClick={() => setActiveTab('interventions')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="4"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
              </svg>
              <span>Ménage & Services</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'messages' ? 'active' : ''}`}
              onClick={() => setActiveTab('messages')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              <span>Messages</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span>Paramètres</span>
            </button>

            <button
              type="button"
              className={`dash-side-link ${activeTab === 'crm' ? 'active' : ''}`}
              onClick={() => setActiveTab('crm')}
            >
              <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              <span>Mini CRM Clients</span>
            </button>
          </nav>
        </aside>

        {/* Colonne Droite : Contenu Principal des Onglets */}
        <div className="dash-main-content w-full min-w-0 flex-1 overflow-x-hidden">
          
          {/* En-tête Hôte Immobilier */}
          <div className="dash-main-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#1451f1', fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', border: '1px solid #bfdbfe' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Hôte Immobilier Certifié
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Marrakech & Villes du Maroc · Note 4.95 ★</span>
              </div>
              <h1 className="dash-greeting-title" id="hostGreetingTitle">
                {activeTab === 'properties' ? 'Mes annonces de logements' :
                 activeTab === 'calendar' ? 'Calendriers & Disponibilités' :
                 activeTab === 'pricing' ? 'Tarifs & Saisonnalité' :
                 activeTab === 'bookings' ? 'Réservations de logements' :
                 activeTab === 'photos' ? 'Photos & Galerie du bien' :
                 activeTab === 'finances' ? 'Revenus & Versements' :
                 activeTab === 'interventions' ? 'Interventions & Ménage' :
                 activeTab === 'messages' ? 'Messagerie Voyageurs' :
                 activeTab === 'settings' ? 'Paramètres Hôte' :
                 activeTab === 'crm' ? 'Mini CRM Voyageurs & Fiches DGSN' :
                 `Bonjour, ${user?.name || 'Hôte'}`}
              </h1>
              <p className="dash-greeting-sub" id="hostGreetingSub">
                Créer et gérer des annonces de logements, calendriers, tarifs, réservations, disponibilités, photos et revenus.
              </p>
            </div>
          </div>

          {/* ================= ONGLET 1 : VUE D'ENSEMBLE ================= */}
          {activeTab === 'overview' && (
            <div className="dash-tab-pane active" id="host-pane-overview">
              
              {/* 4 Cartes KPIs Hôte Immobilier */}
              <div className="dash-kpi-row-4">
                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                      <path d="M4 6v12c0 1.1.9 2 2 2h14v-4"></path>
                      <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiRevenue">{dbStats?.net_payout || dbStats?.gross_revenue || "161 465 MAD"}</div>
                  <div className="dash-card-lbl">Revenus nets ce mois (+12.4%)</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                      <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiOccupancy">{dbStats?.occupancy_rate || "88%"}</div>
                  <div className="dash-card-lbl">Taux d'occupation (+4.2%)</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiBookings">{dbStats?.active_bookings || bookings.length} séjours</div>
                  <div className="dash-card-lbl">Réservations ({dbStats?.pending_requests ?? pendingBookings.length} en attente)</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiProperties">{properties.length} logements</div>
                  <div className="dash-card-lbl">Annonces actives en ligne</div>
                </div>
              </div>

              {/* Grille Inférieure : Graphique + Activité récente */}
              <div className="dash-overview-grid-bottom">
                
                {/* Carte Graphique : Revenus des 6 derniers mois */}
                <div className="dash-chart-box">
                  <h3 className="dash-box-title">Revenus des 6 derniers mois (MAD)</h3>
                  
                  <div className="dash-barchart-container">
                    <div className="barchart-bars-row">
                      <div className="barchart-col">
                        <div className="barchart-bar-track">
                          <div className="barchart-bar-pill base" style={{ height: '48px' }} title="Juin: 18 500 MAD"></div>
                        </div>
                        <span className="barchart-month-lbl">juin</span>
                      </div>

                      <div className="barchart-col">
                        <div className="barchart-bar-track">
                          <div className="barchart-bar-pill base" style={{ height: '58px' }} title="Juillet: 21 200 MAD"></div>
                        </div>
                        <span className="barchart-month-lbl">juil.</span>
                      </div>

                      <div className="barchart-col">
                        <div className="barchart-bar-track">
                          <div className="barchart-bar-pill base" style={{ height: '82px' }} title="Août: 29 800 MAD"></div>
                        </div>
                        <span className="barchart-month-lbl">août</span>
                      </div>

                      <div className="barchart-col">
                        <span className="barchart-top-val whitespace-nowrap text-[11px]" style={{ whiteSpace: 'nowrap', fontSize: '11px' }}>164 100</span>
                        <div className="barchart-bar-track">
                          <div className="barchart-bar-pill tall" style={{ height: '115px' }} title="Septembre: 164 100 MAD"></div>
                        </div>
                        <span className="barchart-month-lbl">sept.</span>
                      </div>

                      <div className="barchart-col">
                        <div className="barchart-bar-track">
                          <div className="barchart-bar-pill base" style={{ height: '78px' }} title="Octobre: 28 900 MAD"></div>
                        </div>
                        <span className="barchart-month-lbl">oct.</span>
                      </div>

                      <div className="barchart-col">
                        <span className="barchart-top-val whitespace-nowrap text-[11px]" style={{ color: '#1451f1', fontWeight: 800, whiteSpace: 'nowrap', fontSize: '11px' }}>
                          {currentNetRevenue}
                        </span>
                        <div className="barchart-bar-track">
                          <div className="barchart-bar-pill tall" style={{ height: '125px', background: '#1451f1' }} title={`Novembre: ${dbStats?.net_payout || '172 965 MAD'}`}></div>
                        </div>
                        <span className="barchart-month-lbl" style={{ fontWeight: 700, color: '#1451f1' }}>nov.</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Carte Activité récente */}
                <div className="dash-table-card dash-activity-box">
                  <div className="dash-box-header-row">
                    <h3 className="dash-box-title">Activité récente & Réservations</h3>
                    <button type="button" className="btn-dash-see-all" onClick={() => setActiveTab('bookings')}>
                      Voir tout
                    </button>
                  </div>

                  <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                    <table className="dash-recent-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "980px", borderCollapse: "collapse" }}>
                      <thead>
                        <tr>
                          <th>Logement</th>
                          <th>Ville</th>
                          <th>Arrivée</th>
                          <th>Départ</th>
                          <th>Montant (MAD)</th>
                          <th>Statut</th>
                          <th style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          [1, 2, 3].map((n) => (
                            <tr key={`skel-ov-bk-${n}`} className="animate-pulse">
                              <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '150px' }} /></td>
                              <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '80px' }} /></td>
                              <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '70px' }} /></td>
                              <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '70px' }} /></td>
                              <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '65px' }} /></td>
                              <td style={{ padding: '16px 12px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '80px' }} /></td>
                              <td style={{ padding: '16px 12px', textAlign: 'right' }}><div style={{ height: '26px', background: '#e2e8f0', borderRadius: '6px', width: '85px', marginLeft: 'auto' }} /></td>
                            </tr>
                          ))
                        ) : recentOverviewBookings.length > 0 ? (
                          recentOverviewBookings.slice(0, 4).map((b, idx) => {
                            const isPending = b.status === 'pending_host' || b.status === 'attente' || b.status === 'En attente';
                            const isConfirmed = b.status === 'confirmed' || b.status === 'confirme' || b.status === 'Confirmé';
                            const isRejected = b.status === 'rejected' || b.status === 'refuse' || b.status === 'Refusé';
                            const propName = b.property || b.property_name || b.propertyTitle || b.title || 'Hébergement';
                            const propCity = b.city || 'Maroc';
                            const startDate = b.start || (b.dates ? b.dates.split('—')[0]?.trim() : '—');
                            const endDate = b.end || (b.dates ? b.dates.split('—')[1]?.split('(')[0]?.trim() : '—');
                            const amountStr = b.gross || b.gross_amount ? String(b.gross || b.gross_amount).replace(/\s*MAD/i, '').trim() : '—';
                            const travelerName = b.traveler || b.guestName || 'Voyageur';

                            return (
                              <tr key={b.id || idx}>
                                <td className="font-bold">{propName}</td>
                                <td>{propCity}</td>
                                <td>{startDate}</td>
                                <td>{endDate}</td>
                                <td className="font-bold">{amountStr}</td>
                                <td>
                                  {isPending ? (
                                    <span className="badge-status-pill orange">En attente</span>
                                  ) : isConfirmed ? (
                                    <span className="badge-status-pill green">Confirmé</span>
                                  ) : isRejected ? (
                                    <span className="badge-status-pill red">Refusé</span>
                                  ) : (
                                    <span className="badge-status-pill blue">Terminé</span>
                                  )}
                                </td>
                                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                  {isPending ? (
                                    <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleAcceptBooking(b, travelerName)}
                                        style={{
                                          background: '#ecfdf5',
                                          color: '#059669',
                                          border: '1px solid #a7f3d0',
                                          borderRadius: '8px',
                                          padding: '4px 10px',
                                          fontSize: '0.8rem',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          whiteSpace: 'nowrap',
                                          transition: 'all 0.15s ease'
                                        }}
                                        onMouseEnter={(e) => { e.currentTarget.style.background = '#d1fae5'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.background = '#ecfdf5'; }}
                                        title="Accepter la réservation"
                                      >
                                        ✓ Accepter
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRejectBooking(b, travelerName)}
                                        style={{
                                          background: '#fef2f2',
                                          color: '#ef4444',
                                          border: '1px solid #fecaca',
                                          borderRadius: '8px',
                                          padding: '4px 10px',
                                          fontSize: '0.8rem',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          whiteSpace: 'nowrap',
                                          transition: 'all 0.15s ease'
                                        }}
                                        onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.background = '#fef2f2'; }}
                                        title="Refuser la réservation"
                                      >
                                        ✕ Refuser
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setActiveTab('bookings')}
                                      style={{
                                        border: '1px solid #cbd5e1',
                                        background: '#ffffff',
                                        color: '#0f172a',
                                        borderRadius: '10px',
                                        padding: '5px 16px',
                                        fontSize: '0.82rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
                                        whiteSpace: 'nowrap'
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#f8fafc';
                                        e.currentTarget.style.borderColor = '#94a3b8';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.background = '#ffffff';
                                        e.currentTarget.style.borderColor = '#cbd5e1';
                                      }}
                                      title="Gérer la réservation"
                                    >
                                      Gérer
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                              Aucune réservation récente trouvée en base MySQL.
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

          {/* ================= ONGLET 2 : MES ANNONCES ================= */}
          {activeTab === 'properties' && (
            <div className="dash-tab-pane active" id="host-pane-properties">
              {/* Barre d'outils supérieure */}
              <div className="dash-toolbar-row">
                <div className="dash-toolbar-left">
                  <input
                    type="text"
                    className="dash-search-input"
                    id="hostSearchProperties"
                    placeholder="Rechercher une annonce, ville..."
                    value={propertySearch}
                    onChange={(e) => setPropertySearch(e.target.value)}
                  />
                  <select
                    className="dash-status-select"
                    id="hostStatusFilterProperties"
                    value={propertyStatusFilter}
                    onChange={(e) => setPropertyStatusFilter(e.target.value)}
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="actif">Actif (en ligne)</option>
                    <option value="attente">En attente Admin</option>
                    <option value="pause">En pause</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
                <div className="dash-toolbar-right">
                  <button type="button" className="btn-dash-export" id="btnHostExportProperties" onClick={() => showToast('Exportation CSV des annonces générée')}>
                    Exporter CSV
                  </button>
                  <button type="button" className="btn-dash-add-primary" onClick={() => setIsAddPropertyModalOpen(true)}>
                    + Créer une annonce
                  </button>
                </div>
              </div>

              {/* Tableau Mes Biens */}
              <div className="dash-table-card overflow-hidden">
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostProperties" style={{ width: "100%", minWidth: "1080px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Logement</th>
                        <th>Ville</th>
                        <th>Type</th>
                        <th>Tarif / nuit (MAD)</th>
                        <th>Galerie photos</th>
                        <th>Disponibilité</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        [1, 2, 3].map((n) => (
                          <tr key={`skel-host-prop-${n}`} className="animate-pulse">
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '38px', background: '#e2e8f0', borderRadius: '8px', width: '220px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '80px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '60px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '70px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '24px', background: '#e2e8f0', borderRadius: '6px', width: '90px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '65px' }} /></td>
                            <td style={{ padding: '16px 12px', textAlign: 'right' }}><div style={{ height: '28px', background: '#e2e8f0', borderRadius: '6px', width: '180px', marginLeft: 'auto' }} /></td>
                          </tr>
                        ))
                      ) : filteredProperties.length > 0 ? (
                        filteredProperties.map((p) => (
                          <tr key={p.id}>
                            <td className="font-bold">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <img
                                  src={p.image || 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=120&q=80'}
                                  alt={p.title || p.name}
                                  style={{ width: '48px', height: '38px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #e2e8f0' }}
                                />
                                <div>
                                  <div>{p.title || p.name}</div>
                                  <small style={{ color: '#64748b', fontWeight: 'normal' }}>{p.subtitle || `${p.city || 'Marrakech'} · ${p.type || 'Hébergement'}`}</small>
                                </div>
                              </div>
                            </td>
                            <td>{p.city}</td>
                            <td>{p.type}</td>
                            <td className="font-bold">{p.price}</td>
                            <td>
                              <button
                                type="button"
                                className="btn-table-cancel"
                                onClick={() => {
                                  setPhotosProp(p.title || p.name);
                                  setActiveTab('photos');
                                }}
                                style={{ color: '#1451f1', borderColor: '#bfdbfe', background: '#eff6ff' }}
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '3px' }}>
                                  <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                  <polyline points="21 15 16 10 5 21"></polyline>
                                </svg>
                                {p.photosCount || 6} photos
                              </button>
                            </td>
                            <td>
                              <span className={`badge-status-pill ${p.status === 'actif' ? 'green' : p.status === 'maintenance' ? 'orange' : 'blue'}`}>
                                {p.statusLabel || (p.status === 'actif' ? 'Actif' : p.status)}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => setActiveTab('calendar')}
                                  title="Voir le calendrier"
                                >
                                  Calendrier
                                </button>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => {
                                    setPricingProp(p.title || p.name);
                                    setActiveTab('pricing');
                                  }}
                                  title="Gérer les tarifs"
                                >
                                  Tarifs
                                </button>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleTogglePropertyStatus(p.id, p.status === 'actif' ? 'En ligne' : 'En pause')}
                                  title={p.status === 'actif' ? 'Mettre en pause' : 'Mettre en ligne'}
                                  style={{
                                    color: p.status === 'actif' ? '#d97706' : '#059669',
                                    borderColor: p.status === 'actif' ? '#fde68a' : '#a7f3d0',
                                    background: p.status === 'actif' ? '#fffbeb' : '#ecfdf5',
                                    fontWeight: 600
                                  }}
                                >
                                  {p.status === 'actif' ? '⏸ En pause' : '▶ En ligne'}
                                </button>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleEditProperty(p)} title="Modifier le titre et le tarif en base MySQL"
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleDeleteProperty(p)} title="Supprimer de la base MySQL"
                                  style={{ color: '#ef4444' }}
                                >
                                  Supprimer
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                            Aucun hébergement trouvé en base MySQL.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= ONGLET 3 : CALENDRIERS & DISPOS ================= */}
          {activeTab === 'calendar' && (
            <div className="dash-tab-pane active" id="host-pane-calendar">
              {/* Sélecteur de bien et légende */}
              <div className="dash-toolbar-row" style={{ marginBottom: '16px' }}>
                <div className="dash-toolbar-left" style={{ gap: '14px', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px' }}>
                      Sélectionnez le logement :
                    </label>
                    <select
                      className="dash-status-select"
                      id="hostCalPropertySelect"
                      value={selectedCalProp}
                      onChange={(e) => {
                        setSelectedCalProp(e.target.value);
                        showToast(`Calendrier chargé pour : ${e.target.value}`);
                      }}
                      style={{ minWidth: '240px', fontWeight: 700 }}
                    >
                      <option value="Riad Anour Médina">Riad Anour Médina (Marrakech)</option>
                      <option value="Villa Palmeraie & Piscine">Villa Palmeraie & Piscine (Agadir)</option>
                      <option value="Penthouse Lusail Gauthier">Penthouse Lusail Gauthier (Casablanca)</option>
                      <option value="Maison Bleue Fès">Maison Bleue Fès (Fès)</option>
                      <option value="Riad Mogador Essaouira">Riad Mogador Essaouira (Essaouira)</option>
                    </select>
                  </div>

                  {/* Légende des couleurs */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '20px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#334155' }}>
                      <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#bbf7d0', border: '1px solid #22c55e' }}></span>
                      Disponible (cliquez pour bloquer)
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#334155' }}>
                      <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#bfdbfe', border: '1px solid #1451f1' }}></span>
                      Réservé par voyageur
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#334155' }}>
                      <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#f1f5f9', border: '1px solid #cbd5e1' }}></span>
                      Bloqué par l'hôte
                    </span>
                  </div>
                </div>

                <div className="dash-toolbar-right" style={{ gap: '8px' }}>
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={handleBlockPeriod}
                  >
                    Bloquer une période
                  </button>
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={() => {
                      navigator.clipboard?.writeText("https://tiki.ma/api/ical/sync/host-4921-riad-anour.ics");
                      showToast("Lien iCal copié dans le presse-papiers !");
                    }}
                  >
                    Lien iCal
                  </button>
                </div>
              </div>

              {/* Conteneur Calendrier Mensuel Interactif */}
              <div className="host-calendar-wrapper">
                <div className="host-cal-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button
                      type="button"
                      className="btn-table-cancel"
                      onClick={() => setCalMonth('Octobre 2026')}
                    >
                      &lt; Mois précédent
                    </button>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }} id="hostCalMonthTitle">
                      {calMonth}
                    </h3>
                    <button
                      type="button"
                      className="btn-table-cancel"
                      onClick={() => setCalMonth('Décembre 2026')}
                    >
                      Mois suivant &gt;
                    </button>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }} id="hostCalStatsText">
                    18 nuits disponibles · 10 nuits réservées · 2 nuits bloquées
                  </div>
                </div>

                {/* Jours de la semaine */}
                <div className="host-cal-weekdays">
                  <div>LUN</div>
                  <div>MAR</div>
                  <div>MER</div>
                  <div>JEU</div>
                  <div>VEN</div>
                  <div>SAM</div>
                  <div>DIM</div>
                </div>

                {/* Grille des Jours (30 Jours de Novembre 2026) */}
                <div className="host-cal-grid" id="hostCalGridDays">
                  {calDays.map((d) => (
                    <div
                      key={d.day}
                      className={`host-cal-day ${d.status}`}
                      onClick={() => handleDayClick(d)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span className="host-cal-day-num">{d.day < 10 ? `0${d.day}` : d.day}</span>
                        <span className="host-cal-day-status-pill">{d.label}</span>
                      </div>
                      <div className="host-cal-day-price">{d.price} MAD</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Panneau inférieur de configuration des disponibilités */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginTop: '24px' }}>
                <div className="dash-table-card overflow-hidden">
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', color: '#0f172a' }}>
                    Gestion rapide des disponibilités
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '14px' }}>
                    Bloquez instantanément des dates pour des travaux de rafraîchissement ou un usage personnel.
                  </p>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Date d'arrivée
                      </label>
                      <input
                        type="date"
                        id="blockDateStart"
                        defaultValue="2026-11-20"
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.85rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Date de départ
                      </label>
                      <input
                        type="date"
                        id="blockDateEnd"
                        defaultValue="2026-11-24"
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.85rem' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Motif du blocage
                    </label>
                    <input
                      type="text"
                      id="blockReason"
                      placeholder="Ex: Rénovation peinture patio"
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.85rem', marginBottom: '12px' }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-dash-primary"
                    onClick={() => showToast('Blocage des dates confirmé avec succès !')}
                    style={{ padding: '10px', fontSize: '0.85rem', fontWeight: 700, width: '100%' }}
                  >
                    Confirmer le blocage de ces dates
                  </button>
                </div>

                <div className="dash-table-card overflow-hidden">
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', color: '#0f172a' }}>
                    Synchronisation des calendriers externes (iCal)
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '14px' }}>
                    Évitez les doubles réservations en reliant votre calendrier Tiki à vos autres canaux (Airbnb, Booking.com, VRBO).
                  </p>
                  
                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Lien d'exportation iCal Tiki pour ce logement
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        readOnly
                        value="https://tiki.ma/api/ical/sync/host-4921-riad-anour.ics"
                        id="inputIcalLink"
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.82rem', background: '#f8fafc', color: '#475569' }}
                      />
                      <button
                        type="button"
                        className="btn-table-cancel"
                        onClick={() => {
                          navigator.clipboard?.writeText("https://tiki.ma/api/ical/sync/host-4921-riad-anour.ics");
                          showToast("Lien iCal copié !");
                        }}
                        style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                      >
                        Copier
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Importer un calendrier externe (.ics)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="url"
                        placeholder="https://airbnb.com/calendar/ical/..."
                        id="inputImportIcal"
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.82rem' }}
                      />
                      <button
                        type="button"
                        className="btn-dash-primary"
                        onClick={() => showToast("Synchronisation iCal externe réussie !")}
                        style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                      >
                        Importer
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= ONGLET : TARIFS & SAISON ================= */}
          {activeTab === 'pricing' && (
            <div className="dash-tab-pane active" id="host-pane-pricing">
              <div className="dash-toolbar-row" style={{ marginBottom: '16px' }}>
                <div className="dash-toolbar-left" style={{ gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px' }}>
                      Sélectionnez le logement :
                    </label>
                    <select
                      className="dash-status-select"
                      id="hostPricingPropertySelect"
                      value={pricingProp}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPricingProp(val);
                        if (val.includes('Villa')) {
                          setPricingBasePrice(2800);
                          setPricingCleaning(500);
                        } else if (val.includes('Penthouse')) {
                          setPricingBasePrice(950);
                          setPricingCleaning(300);
                        } else if (val.includes('Fès')) {
                          setPricingBasePrice(880);
                          setPricingCleaning(250);
                        } else if (val.includes('Essaouira')) {
                          setPricingBasePrice(980);
                          setPricingCleaning(300);
                        } else {
                          setPricingBasePrice(1200);
                          setPricingCleaning(350);
                        }
                        showToast(`Tarifs chargés pour : ${val}`);
                      }}
                      style={{ minWidth: '240px', fontWeight: 700 }}
                    >
                      <option value="Riad Anour Médina">Riad Anour Médina (Marrakech)</option>
                      <option value="Villa Palmeraie & Piscine">Villa Palmeraie & Piscine (Agadir)</option>
                      <option value="Penthouse Lusail Gauthier">Penthouse Lusail Gauthier (Casablanca)</option>
                      <option value="Maison Bleue Fès">Maison Bleue Fès (Fès)</option>
                      <option value="Riad Mogador Essaouira">Riad Mogador Essaouira (Essaouira)</option>
                    </select>
                  </div>
                </div>
                <div className="dash-toolbar-right">
                  <button
                    type="button"
                    className="btn-dash-add-primary"
                    onClick={handleSavePricing}
                  >
                    Enregistrer les tarifs
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                
                {/* Carte 1 : Tarif de Base Standard */}
                <div className="dash-table-card overflow-hidden">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                      Tarification de base par nuit
                    </h4>
                    <span className="badge-status-pill green">Standard</span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '16px' }}>
                    Tarif appliqué par défaut pour toute nuit réservée du Dimanche au Jeudi.
                  </p>
                  
                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Prix par nuit (MAD)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="number"
                        id="pricingBasePrice"
                        value={pricingBasePrice}
                        min="200"
                        onChange={(e) => setPricingBasePrice(Number(e.target.value))}
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '1.1rem', fontWeight: 800, color: '#1451f1' }}
                      />
                      <span style={{ fontWeight: 700, color: '#64748b' }}>MAD</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Majoration Week-end (Vendredi & Samedi)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="number"
                        id="pricingWeekendSurcharge"
                        value={pricingWeekend}
                        min="0"
                        max="100"
                        onChange={(e) => setPricingWeekend(Number(e.target.value))}
                        style={{ width: '90px', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px', fontSize: '0.95rem', fontWeight: 700 }}
                      />
                      <span style={{ fontWeight: 700, color: '#334155' }}>% en plus</span>
                      <span style={{ fontSize: '0.85rem', color: '#64748b', marginLeft: 'auto' }}>
                        = <strong>{Math.round(pricingBasePrice * (1 + pricingWeekend / 100))} MAD</strong> / nuit
                      </span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Frais fixes de ménage et préparation
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="number"
                        id="pricingCleaningFee"
                        value={pricingCleaning}
                        min="0"
                        onChange={(e) => setPricingCleaning(Number(e.target.value))}
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px', fontSize: '0.95rem', fontWeight: 700 }}
                      />
                      <span style={{ fontWeight: 700, color: '#64748b' }}>MAD / séjour</span>
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '12px', fontSize: '0.8rem', color: '#475569', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="16" x2="12" y2="12"></line>
                      <line x1="12" y1="8" x2="12.01" y2="8"></line>
                    </svg>
                    <span>Règle Tiki Maroc : L'acompte voyageur de 30% est calculé automatiquement sur le montant total exigible.</span>
                  </div>
                </div>

                {/* Carte 2 : Règles Saisonnières */}
                <div className="dash-table-card overflow-hidden">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                      Tarifs haute saison & Fêtes
                    </h4>
                    <button
                      type="button"
                      className="btn-table-cancel"
                      onClick={() => showToast('Ajout règle saisonnière')}
                      style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                    >
                      + Ajouter une règle
                    </button>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '16px' }}>
                    Ajustez vos prix selon les pics touristiques (Fin d'année, Vacances, Ramadan, Été).
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} id="listSeasonRules">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#fff' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Vacances de Fin d'Année</div>
                        <small style={{ color: '#64748b' }}>20 déc. — 05 janv. · +30%</small>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, color: '#1451f1', fontSize: '0.95rem' }}>1560 MAD</span>
                        <span className="badge-status-pill green">Actif</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#fff' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Printemps & Pâques</div>
                        <small style={{ color: '#64748b' }}>01 avr. — 30 avr. · +15%</small>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, color: '#1451f1', fontSize: '0.95rem' }}>1380 MAD</span>
                        <span className="badge-status-pill green">Actif</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#fff' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Saison Estivale</div>
                        <small style={{ color: '#64748b' }}>01 juil. — 31 août · +25%</small>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, color: '#1451f1', fontSize: '0.95rem' }}>1500 MAD</span>
                        <span className="badge-status-pill green">Actif</span>
                      </div>
                    </div>
                  </div>

                  {/* Réductions séjours longs */}
                  <h5 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', margin: '18px 0 8px' }}>
                    Réductions séjours longue durée
                  </h5>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div style={{ padding: '10px', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'center', background: '#fff' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Séjour 7 nuits +</span>
                      <strong style={{ color: '#10b981', fontSize: '1rem' }}>-10 %</strong>
                    </div>
                    <div style={{ padding: '10px', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'center', background: '#fff' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Séjour 28 nuits +</span>
                      <strong style={{ color: '#10b981', fontSize: '1rem' }}>-25 %</strong>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          

          {/* ================= ONGLET 4 : RÉSERVATIONS ================= */}
          {activeTab === 'bookings' && (
            <div className="dash-tab-pane active" id="host-pane-bookings">
              {/* Barre d'outils supérieure */}
              <div className="dash-toolbar-row">
                <div className="dash-toolbar-left">
                  <input
                    type="text"
                    className="dash-search-input"
                    id="hostSearchBookings"
                    placeholder="Rechercher voyageur, logement, réf..."
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                  />
                  <select
                    className="dash-status-select"
                    id="hostStatusFilterBookings"
                    value={bookingFilterStatus}
                    onChange={(e) => setBookingFilterStatus(e.target.value)}
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="attente">En attente (à valider)</option>
                    <option value="confirme">Confirmé</option>
                    <option value="termine">Terminé</option>
                    <option value="annule">Annulé</option>
                  </select>
                </div>
                <div className="dash-toolbar-right">
                  <button type="button" className="btn-dash-export" onClick={handleExportBookingsCSV}>
                    Exporter CSV
                  </button>
                  <button type="button" className="btn-dash-add-primary" onClick={() => setIsNewBookingModalOpen(true)}>
                    + Nouvelle réservation
                  </button>
                </div>
              </div>

              {/* Tableau Réservations */}
              <div className="dash-table-card overflow-hidden">
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostBookings" style={{ width: "100%", minWidth: "1080px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Réf.</th>
                        <th>Bien</th>
                        <th>Voyageur</th>
                        <th>Arrivée</th>
                        <th>Départ</th>
                        <th>Nuits</th>
                        <th>Montant (MAD)</th>
                        <th>Statut</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        [1, 2, 3].map((n) => (
                          <tr key={`skel-bk-tab-${n}`} className="animate-pulse">
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '70px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '150px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '120px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '80px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '80px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '50px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '75px' }} /></td>
                            <td style={{ padding: '16px 12px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '80px' }} /></td>
                            <td style={{ padding: '16px 12px', textAlign: 'right' }}><div style={{ height: '26px', background: '#e2e8f0', borderRadius: '6px', width: '120px', marginLeft: 'auto' }} /></td>
                          </tr>
                        ))
                      ) : filteredBookings && filteredBookings.length > 0 ? (
                        filteredBookings.map((b) => {
                          const isPending = b.status === 'pending_host' || b.status === 'pending' || b.status === 'attente';
                          const isConfirmed = b.status === 'confirmed' || b.status === 'confirme';
                          const isCompleted = b.status === 'completed' || b.status === 'termine';

                          return (
                            <tr key={b.id} data-status={b.status}>
                              <td className="font-bold" style={{ color: '#1451f1' }}>{b.reference || `#TK-${b.id}`}</td>
                              <td className="font-bold">{b.propertyTitle || b.property || b.property_name || 'Hébergement'}</td>
                              <td>
                                <div className="font-bold">{b.guestName || b.traveler || 'Voyageur Tiki'}</div>
                                <small style={{ color: '#64748b' }}>{b.guests || 2} personnes {b.country ? `· ${b.country}` : ''}</small>
                              </td>
                              <td>{b.start || b.dates?.split('—')[0]?.trim() || '—'}</td>
                              <td>{b.end || b.dates?.split('—')[1]?.split('(')[0]?.trim() || '—'}</td>
                              <td>{b.nights || 1} {b.nights > 1 ? 'nuits' : 'nuit'}</td>
                              <td className="font-bold">{b.gross || b.gross_amount ? String(b.gross || b.gross_amount).replace(/\s*MAD/i, '').trim() : '0'} MAD</td>
                              <td>
                                <span className={`badge-status-pill ${isPending ? 'orange' : isConfirmed ? 'green' : isCompleted ? 'blue' : 'red'}`}>
                                  {isPending ? 'En attente' : isConfirmed ? 'Confirmé' : isCompleted ? 'Terminé' : 'Annulé'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                {isPending ? (
                                  <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleAcceptBooking(b, b.traveler || b.guestName)}
                                      style={{ background: '#22c55e', color: '#fff', borderColor: '#22c55e', fontWeight: 700 }}
                                      title="Valider la réservation"
                                    >
                                      ✓ Accepter
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleRejectBooking(b, b.traveler || b.guestName)}
                                      style={{ color: '#ef4444', borderColor: '#fca5a5' }}
                                      title="Refuser la réservation"
                                    >
                                      ✕ Refuser
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleOpenBookingDetails(b)}
                                      style={{ color: '#0f172a', borderColor: '#cbd5e1' }}
                                      title="Voir les détails"
                                    >
                                      Détails
                                    </button>
                                  </div>
                                ) : isConfirmed ? (
                                  <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleDownloadContract(b)}
                                      style={{ color: '#1451f1', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 600 }}
                                      title="Télécharger / Imprimer le Contrat A4"
                                    >
                                      Reçu PDF
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleOpenBookingDetails(b)}
                                      style={{ color: '#0f172a', borderColor: '#cbd5e1' }}
                                      title="Voir les détails"
                                    >
                                      Détails
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleContactTraveler(b)}
                                      style={{ color: '#0f172a', borderColor: '#cbd5e1' }}
                                      title="Messagerie en direct"
                                    >
                                      Contacter
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleCancelBooking(b)}
                                      style={{ color: '#ef4444', borderColor: '#fca5a5', background: '#fef2f2' }}
                                      title="Annuler cette réservation"
                                    >
                                      Annuler
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleDownloadContract(b)}
                                      style={{ color: '#1451f1', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 600 }}
                                      title="Télécharger / Imprimer le Contrat A4"
                                    >
                                      Reçu PDF
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleOpenBookingDetails(b)}
                                      style={{ color: '#0f172a', borderColor: '#cbd5e1' }}
                                      title="Voir les détails"
                                    >
                                      Détails
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleContactTraveler(b)}
                                      style={{ color: '#0f172a', borderColor: '#cbd5e1' }}
                                      title="Messagerie en direct"
                                    >
                                      Contacter
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '32px 16px', color: '#64748b' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#0f172a', marginBottom: '4px' }}>Aucune réservation trouvée</div>
                            <div style={{ fontSize: '0.82rem' }}>Aucune réservation ne correspond à vos critères de recherche actuels.</div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= ONGLET : PHOTOS & GALERIE ================= */}
          {activeTab === 'photos' && (
            <div className="dash-tab-pane active" id="host-pane-photos">
              <div className="dash-toolbar-row" style={{ marginBottom: '16px' }}>
                <div className="dash-toolbar-left" style={{ gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px' }}>
                      Sélectionnez le logement :
                    </label>
                    <select
                      className="dash-status-select"
                      id="hostPhotoPropertySelect"
                      value={photosProp}
                      onChange={(e) => {
                        setPhotosProp(e.target.value);
                        showToast(`Galerie photos chargée pour : ${e.target.value}`);
                      }}
                      style={{ minWidth: '240px', fontWeight: 700 }}
                    >
                      <option value="Riad Anour Médina">Riad Anour Médina (Marrakech)</option>
                      <option value="Villa Palmeraie & Piscine">Villa Palmeraie & Piscine (Agadir)</option>
                      <option value="Penthouse Lusail Gauthier">Penthouse Lusail Gauthier (Casablanca)</option>
                      <option value="Maison Bleue Fès">Maison Bleue Fès (Fès)</option>
                      <option value="Riad Mogador Essaouira">Riad Mogador Essaouira (Essaouira)</option>
                    </select>
                  </div>
                </div>
                <div className="dash-toolbar-right">
                  <button type="button" className="btn-dash-add-primary" onClick={() => showToast('Ouverture sélecteur de photos')}>
                    + Ajouter une photo
                  </button>
                </div>
              </div>

              {/* Bannière de conseil Pro */}
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '0.85rem', color: '#1e40af' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <span><strong>Conseil Pro Hôte Tiki :</strong> Les annonces avec au moins 5 photos haute résolution (patio, chambres, salon, sanitaires et vue extérieure) enregistrent 3.5x plus de réservations confirmées.</span>
              </div>

              {/* Grille des photos du bien */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '18px' }} id="hostPhotosGalleryGrid">
                {/* Photo 1 */}
                <div className="dash-table-card overflow-hidden" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '14px', background: '#fff' }}>
                  <div style={{ position: 'relative', height: '145px', overflow: 'hidden' }}>
                    <img src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80" alt="Patio & Fontaine Médina" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: '8px', left: '8px', background: 'rgba(15,23,42,0.85)', color: '#fff', fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px' }}>
                      Couverture principale
                    </span>
                  </div>
                  <div style={{ padding: '12px' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block', marginBottom: '8px' }}>Patio & Fontaine Médina</strong>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#10b981', fontSize: '0.78rem', fontWeight: 700 }}>★ En couverture</span>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Photo supprimée')} style={{ color: '#ef4444', padding: '3px 8px', fontSize: '0.75rem' }}>Supprimer</button>
                    </div>
                  </div>
                </div>

                {/* Photo 2 */}
                <div className="dash-table-card overflow-hidden" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '14px', background: '#fff' }}>
                  <div style={{ position: 'relative', height: '145px', overflow: 'hidden' }}>
                    <img src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80" alt="Suite Royale Lit King" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '12px' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block', marginBottom: '8px' }}>Suite Royale Lit King</strong>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Définie comme couverture')} style={{ padding: '3px 8px', fontSize: '0.75rem' }}>Mettre en couverture</button>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Photo supprimée')} style={{ color: '#ef4444', padding: '3px 8px', fontSize: '0.75rem' }}>Supprimer</button>
                    </div>
                  </div>
                </div>

                {/* Photo 3 */}
                <div className="dash-table-card overflow-hidden" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '14px', background: '#fff' }}>
                  <div style={{ position: 'relative', height: '145px', overflow: 'hidden' }}>
                    <img src="https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=600&q=80" alt="Grand Salon Marocain" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '12px' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block', marginBottom: '8px' }}>Grand Salon Marocain</strong>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Définie comme couverture')} style={{ padding: '3px 8px', fontSize: '0.75rem' }}>Mettre en couverture</button>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Photo supprimée')} style={{ color: '#ef4444', padding: '3px 8px', fontSize: '0.75rem' }}>Supprimer</button>
                    </div>
                  </div>
                </div>

                {/* Photo 4 */}
                <div className="dash-table-card overflow-hidden" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '14px', background: '#fff' }}>
                  <div style={{ position: 'relative', height: '145px', overflow: 'hidden' }}>
                    <img src="https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80" alt="Salle de bain en Tadelakt" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '12px' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block', marginBottom: '8px' }}>Salle de bain en Tadelakt</strong>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Définie comme couverture')} style={{ padding: '3px 8px', fontSize: '0.75rem' }}>Mettre en couverture</button>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Photo supprimée')} style={{ color: '#ef4444', padding: '3px 8px', fontSize: '0.75rem' }}>Supprimer</button>
                    </div>
                  </div>
                </div>

                {/* Photo 5 */}
                <div className="dash-table-card overflow-hidden" style={{ padding: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: '14px', background: '#fff' }}>
                  <div style={{ position: 'relative', height: '145px', overflow: 'hidden' }}>
                    <img src="https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=600&q=80" alt="Rooftop Vue Koutoubia" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '12px' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block', marginBottom: '8px' }}>Rooftop Vue Koutoubia</strong>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Définie comme couverture')} style={{ padding: '3px 8px', fontSize: '0.75rem' }}>Mettre en couverture</button>
                      <button type="button" className="btn-table-cancel" onClick={() => showToast('Photo supprimée')} style={{ color: '#ef4444', padding: '3px 8px', fontSize: '0.75rem' }}>Supprimer</button>
                    </div>
                  </div>
                </div>

                {/* Carte Upload Nouvelle Photo */}
                <div
                  className="dash-table-card overflow-hidden"
                  style={{ border: '2px dashed #cbd5e1', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '220px', cursor: 'pointer', borderRadius: '14px' }}
                  onClick={() => showToast('Sélecteur de fichiers ouvert')}
                >
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2" style={{ marginBottom: '8px' }}>
                    <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                    <line x1="12" y1="12" x2="12" y2="18"></line>
                    <line x1="9" y1="15" x2="15" y2="15"></line>
                  </svg>
                  <strong style={{ fontSize: '0.9rem', color: '#1451f1' }}>+ Importer des photos locales</strong>
                  <small style={{ color: '#64748b', marginTop: '4px' }}>JPG, PNG, WEBP depuis votre appareil</small>
                </div>
              </div>
            </div>
          )}

          {/* ================= ONGLET 5 : REVENUS & VERSEMENTS ================= */}
          {activeTab === 'finances' && (
            <div className="dash-tab-pane active" id="host-pane-finances">
              {/* 3 Cartes KPIs Finances */}
              <div className="dash-kpi-row-3" style={{ marginBottom: '24px' }}>
                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                      <path d="M4 6v12c0 1.1.9 2 2 2h14v-4"></path>
                      <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">{dbStats?.gross_revenue || "179 405 MAD"}</div>
                  <div className="dash-card-lbl">Chiffre d'affaires brut généré</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                  </div>
                  <div className="dash-card-val">-{dbStats?.tiki_commission_8pct || "17 941 MAD"}</div>
                  <div className="dash-card-lbl">Commissions plateforme Tiki (8%)</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                  </div>
                  <div className="dash-card-val" style={{ color: '#22c55e' }}>{dbStats?.net_payout || "161 465 MAD"}</div>
                  <div className="dash-card-lbl">Revenus nets perçus / à virer</div>
                </div>
              </div>

              {/* Carte Prochain Versement Bancaire Automatique */}
              <div style={{ background: '#ffffff', border: '1px solid #bfdbfe', borderRadius: '16px', padding: '20px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(20,81,241,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="badge-status-pill green">Prochain virement programmé</span>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>15 Décembre 2026</span>
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1451f1', margin: '6px 0' }}>32 450 MAD</div>
                  <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                    Vers : <strong>Attijariwafa Bank</strong> — Karim El Mansouri (RIB: <code>007 780 0001234567890123 45</code>)
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn-dash-export" onClick={() => showToast('Téléchargement du relevé PDF')}>
                    Télécharger le relevé PDF
                  </button>
                  <button type="button" className="btn-dash-export" onClick={() => { setActiveTab('settings'); showToast('Mise à jour RIB'); }}>
                    Modifier le RIB
                  </button>
                </div>
              </div>

              {/* Tableau Historique des Versements */}
              <div className="dash-table-card overflow-hidden">
                <h3 className="dash-box-title" style={{ marginBottom: '16px' }}>Historique des virements bancaires</h3>
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostFinances" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Date &amp; Référence</th>
                        <th>Bénéficiaire / Dossier</th>
                        <th>Logement</th>
                        <th>Montant Brut</th>
                        <th>Frais Tiki (8%)</th>
                        <th>Net Versé (MAD)</th>
                        <th>Statut</th>
                        <th style={{ textAlign: 'right' }}>Justificatif</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payoutsList && payoutsList.length > 0 ? (
                        payoutsList.map((p, idx) => (
                          <tr key={p.id || idx}>
                            <td className="font-bold">
                              <div>{p.executed_at ? String(p.executed_at).split(' ')[0] : '16/11/2026'}</div>
                              <small style={{ color: '#1451f1', fontFamily: 'monospace' }}>{p.reference || 'VIR-MAR-44970'}</small>
                            </td>
                            <td>
                              <div className="font-bold">{p.beneficiary_name || 'Karim El Mansouri'}</div>
                              <small style={{ color: '#64748b' }}>Dossier {p.dossier || '#TK-7821'}</small>
                            </td>
                            <td>{p.listing || 'Riad Anour Médina'}</td>
                            <td>{Number(p.gross_amount || 6000).toLocaleString()} MAD</td>
                            <td>-{Number(p.commission || 480).toLocaleString()} MAD</td>
                            <td className="font-bold" style={{ color: '#059669' }}>
                              {Number(p.amount || 5100).toLocaleString()} MAD
                            </td>
                            <td>
                              <span className="badge-status-pill green">
                                {p.status === 'executed' ? 'Virement Exécuté' : 'Payé'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn-table-cancel"
                                onClick={() => showToast(`Bordereau bancaire ${p.reference || 'VIR-MAR'} téléchargé`)}
                              >
                                Bordereau PDF
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        bookings.slice(0, 5).map((b, idx) => {
                          const gross = Number(b.gross || 6000);
                          const comm = Math.round(gross * 0.08);
                          const net = gross - comm;
                          return (
                            <tr key={b.id || idx}>
                              <td className="font-bold">
                                <div>16/11/2026</div>
                                <small style={{ color: '#1451f1', fontFamily: 'monospace' }}>VIR-MAR-44970</small>
                              </td>
                              <td>
                                <div className="font-bold">Karim El Mansouri</div>
                                <small style={{ color: '#64748b' }}>Dossier #{b.reference || b.id}</small>
                              </td>
                              <td>{b.propertyTitle || 'Riad Anour Médina'}</td>
                              <td>{gross.toLocaleString()} MAD</td>
                              <td>-{comm.toLocaleString()} MAD</td>
                              <td className="font-bold" style={{ color: '#059669' }}>{net.toLocaleString()} MAD</td>
                              <td>
                                <span className="badge-status-pill green">Virement Exécuté</span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => showToast(`Bordereau bancaire VIR-MAR téléchargé`)}
                                >
                                  Bordereau PDF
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
          )}

          {/* ================= ONGLET : MÉNAGE & SERVICES ================= */}
          {activeTab === 'interventions' && (
            <div className="dash-tab-pane active" id="host-pane-interventions">
              <div className="dash-toolbar-row">
                <div className="dash-toolbar-left">
                  <input
                    type="text"
                    className="dash-search-input"
                    id="hostSearchInterventions"
                    placeholder="Rechercher intervention, bien, prestataire..."
                  />
                  <select className="dash-status-select" id="hostStatusFilterInterventions" value={interventionsFilter} onChange={(e) => setInterventionsFilter(e.target.value)}>
                    <option value="all">Tous les statuts</option>
                    <option value="afaire">À faire</option>
                    <option value="encours">En cours</option>
                    <option value="termine">Terminé</option>
                  </select>
                </div>
                <div className="dash-toolbar-right">
                  <button type="button" className="btn-dash-export" onClick={() => showToast('Export CSV interventions')}>Exporter CSV</button>
                  <button type="button" className="btn-dash-add-primary" onClick={handleAddIntervention}>+ Planifier une intervention</button>
                </div>
              </div>

              <div className="dash-table-card overflow-hidden">
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostInterventions" style={{ width: "100%", minWidth: "1020px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Intervention</th>
                        <th>Bien</th>
                        <th>Date</th>
                        <th>Responsable</th>
                        <th>Statut</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interventionsList && interventionsList.length > 0 ? (
                        interventionsList
                          .filter(item => {
                            if (interventionsFilter === "all") return true;
                            if (interventionsFilter === "afaire") return item.status === "planifie" || item.status === "afaire";
                            if (interventionsFilter === "encours") return item.status === "en_cours" || item.status === "encours";
                            if (interventionsFilter === "termine") return item.status === "termine";
                            return true;
                          })
                          .map((item) => (
                            <tr key={item.id}>
                              <td className="font-bold">{item.title}</td>
                              <td>{item.property_title || (properties[0]?.title) || "Riad Anour Médina"}</td>
                              <td>{item.scheduled_date} {item.scheduled_time ? `· ${item.scheduled_time}` : ""}</td>
                              <td>{item.assigned_to || "Prestataire Tiki"}</td>
                              <td>
                                <span className={`badge-status-pill ${item.status === "termine" ? "green" : (item.status === "en_cours" ? "blue" : "orange")}`}>
                                  {item.status === "termine" ? "Terminé" : (item.status === "en_cours" ? "En cours" : "À faire")}
                                </span>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleToggleIntervention(item)}
                                  style={{ marginRight: "4px" }}
                                >
                                  {item.status === "termine" ? "Rouvrir" : "Terminer"}
                                </button>
                              </td>
                            </tr>
                          ))
                      ) : (
                        <tr>
                          <td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                            Aucune tâche d’intervention enregistrée.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= ONGLET : MESSAGES ================= */}
          {activeTab === 'messages' && (
            <div className="dash-tab-pane active" id="host-pane-messages">
              <div style={{ marginBottom: '20px' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>Messagerie Voyageurs</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Communiquez en direct avec vos hôtes et organisez les check-ins en toute sérénité.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px', minHeight: '480px' }}>
                <div className="dash-table-card overflow-hidden" style={{ padding: '12px', overflowY: 'auto' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#64748b', marginBottom: '8px', textTransform: 'uppercase' }}>Discussions récentes</div>
                  
                  <div
                    className={`convo-item ${selectedConvo === 'maria' ? 'active' : ''}`}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      background: selectedConvo === 'maria' ? '#eff6ff' : '#fff',
                      border: selectedConvo === 'maria' ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
                      marginBottom: '8px',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSelectedConvo('maria')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '0.88rem', color: selectedConvo === 'maria' ? '#1451f1' : '#0f172a' }}>Maria Fernandez</strong>
                      <small style={{ color: '#64748b' }}>10:42</small>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px' }}>Riad Anour : À quelle heure est le check-in ?</div>
                  </div>

                  <div
                    className={`convo-item ${selectedConvo === 'ahmed' ? 'active' : ''}`}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      background: selectedConvo === 'ahmed' ? '#eff6ff' : '#fff',
                      border: selectedConvo === 'ahmed' ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
                      marginBottom: '8px',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSelectedConvo('ahmed')}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '0.88rem', color: selectedConvo === 'ahmed' ? '#1451f1' : '#0f172a' }}>Ahmed Berrada</strong>
                      <small style={{ color: '#64748b' }}>Hier</small>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>Villa Palmeraie : Pouvez-vous chauffer la piscine ?</div>
                  </div>
                </div>

                <div className="dash-table-card overflow-hidden" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '480px' }}>
                  <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                        {selectedConvo === 'maria' ? 'Maria Fernandez' : 'Ahmed Berrada'}
                      </h3>
                      <small style={{ color: '#64748b' }}>
                        {selectedConvo === 'maria' ? 'Riad Anour Médina · Séjour 26 nov. - 01 déc.' : 'Villa Palmeraie & Piscine · Séjour 14 nov. - 20 nov.'}
                      </small>
                    </div>
                    <span className="badge-status-pill green">En ligne</span>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 0' }} id="hostChatThread">
                    {selectedConvo === 'maria' ? (
                      <>
                        <div style={{ alignSelf: 'flex-start', background: '#f1f5f9', padding: '10px 14px', borderRadius: '12px', maxWidth: '75%', fontSize: '0.88rem', color: '#0f172a' }}>
                          Bonjour Karim ! Nous arrivons à l'aéroport de Marrakech à 14h30. Est-il possible d'organiser un transfert vers le Riad ?
                          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px', textAlign: 'right' }}>10:35</div>
                        </div>
                        <div style={{ alignSelf: 'flex-end', background: '#1451f1', color: '#fff', padding: '10px 14px', borderRadius: '12px', maxWidth: '75%', fontSize: '0.88rem' }}>
                          Bonjour Maria ! Avec grand plaisir. Notre chauffeur privé viendra vous récupérer directement à la sortie du terminal. À très bientôt !
                          <div style={{ fontSize: '0.7rem', color: '#bfdbfe', marginTop: '4px', textAlign: 'right' }}>10:42</div>
                        </div>
                      </>
                    ) : (
                      <div style={{ alignSelf: 'flex-start', background: '#f1f5f9', padding: '10px 14px', borderRadius: '12px', maxWidth: '75%', fontSize: '0.88rem', color: '#0f172a' }}>
                        Bonjour Karim ! Pouvez-vous préchauffer la piscine pour notre arrivée demain ? Merci beaucoup !
                        <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px', textAlign: 'right' }}>Hier 18:20</div>
                      </div>
                    )}
                  </div>

                  <form
                    style={{ display: 'flex', gap: '8px', marginTop: '12px' }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newMsgText.trim()) return;
                      showToast('Message envoyé !');
                      setNewMsgText('');
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Écrivez votre message..."
                      value={newMsgText}
                      onChange={(e) => setNewMsgText(e.target.value)}
                      style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.88rem' }}
                    />
                    <button
                      type="submit"
                      style={{ padding: '10px 18px', borderRadius: '10px', background: '#1451f1', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }}
                    >
                      Envoyer
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          

          {/* ================= ONGLET 6 : PARAMÈTRES ================= */}
          {activeTab === 'settings' && (
            <div className="dash-tab-pane active" id="host-pane-settings">
              <div style={{ marginBottom: '20px' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>Paramètres de l'espace Hôte Immobilier</h2>
                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Configurez vos préférences de versement bancaire et vos alertes instantanées.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                {/* Colonne 1 : Profil Hôte Vérifié */}
                <div className="dash-table-card overflow-hidden">
                  <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>Profil Hôte Vérifié</h3>
                  <form
                    id="formHostProfile"
                    onSubmit={(e) => {
                      e.preventDefault();
                      showToast('Profil hôte mis à jour avec succès !');
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Nom complet</label>
                        <input
                          type="text"
                          id="hostSettingsName"
                          value={hostSettingsName}
                          onChange={(e) => setHostSettingsName(e.target.value)}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Email de notification</label>
                        <input
                          type="email"
                          id="hostSettingsEmail"
                          value={hostSettingsEmail}
                          onChange={(e) => setHostSettingsEmail(e.target.value)}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Téléphone / WhatsApp</label>
                        <input
                          type="tel"
                          id="hostSettingsPhone"
                          value={hostSettingsPhone}
                          onChange={(e) => setHostSettingsPhone(e.target.value)}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn-confirm-booking"
                        style={{ padding: '12px', fontWeight: 700, marginTop: '6px', background: '#1451f1', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer' }}
                      >
                        Enregistrer le profil
                      </button>
                    </div>
                  </form>
                </div>

                {/* Colonne 2 : Coordonnées Bancaires (RIB) */}
                <div className="dash-table-card overflow-hidden">
                  <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>Coordonnées Bancaires (RIB)</h3>
                  <form
                    id="formHostRib"
                    onSubmit={handleSaveProfile}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Banque marocaine</label>
                        <select
                          id="hostBankName"
                          value={hostBankName}
                          onChange={(e) => setHostBankName(e.target.value)}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', background: '#fff' }}
                        >
                          <option value="Attijariwafa Bank">Attijariwafa Bank</option>
                          <option value="Banque Populaire (BCP)">Banque Populaire (BCP)</option>
                          <option value="Bank of Africa (BMCE)">Bank of Africa (BMCE)</option>
                          <option value="CIH Bank">CIH Bank</option>
                          <option value="Société Générale Maroc">Société Générale Maroc</option>
                          <option value="Crédit Agricole du Maroc">Crédit Agricole du Maroc</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Titulaire du compte</label>
                        <input
                          type="text"
                          id="hostRibHolder"
                          value={hostRibHolder}
                          onChange={(e) => setHostRibHolder(e.target.value)}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>RIB (24 chiffres)</label>
                        <input
                          type="text"
                          id="hostRibNumber"
                          value={hostRibNumber}
                          onChange={(e) => setHostRibNumber(e.target.value)}
                          maxLength={28}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn-confirm-booking"
                        style={{ padding: '12px', fontWeight: 700, marginTop: '6px', background: '#1451f1', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer' }}
                      >
                        Enregistrer le RIB
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* ================= ONGLET : MINI CRM CLIENTS ================= */}
          {activeTab === 'crm' && (
            <div className="dash-tab-pane active" id="host-pane-crm">
              {/* En-tête CRM Hôte */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="badge-status-pill blue" style={{ fontWeight: 800 }}>CRM Conciergerie Immobilière</span>
                    <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Conforme CNDP & Fiches de Police DGSN</span>
                  </div>
                  <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Répertoire Voyageurs, Fidélisation & Fiches DGSN
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '3px 0 0 0' }}>
                    Fichier clients centralisé, pipeline de réservations directes sans commission et registre légal des séjours.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <button type="button" className="btn-dash-export" onClick={() => showToast('Export CSV CRM généré')}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }}>
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>Exporter Fichier (.CSV)</span>
                  </button>
                  <button
                    type="button"
                    className="btn-dash-action primary-pay"
                    onClick={handleAddCrmClient}
                    style={{ background: '#1451f1', color: '#fff', padding: '10px 16px', borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer' }}
                  >
                    + Nouveau Voyageur / Lead
                  </button>
                </div>
              </div>

              {/* 4 KPIs CRM Hôte */}
              <div className="dash-kpi-row-4" style={{ marginBottom: '20px' }}>
                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#eff6ff', color: '#1451f1', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostCrmKpiTotal">42 Clients</div>
                  <div className="dash-card-lbl">Voyageurs qualifiés en base</div>
                  <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, marginTop: '-4px' }}>
                    18 clients récurrents (43% fidélité)
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#ecfdf5', color: '#059669', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                      <line x1="12" y1="1" x2="12" y2="23"></line>
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">186 400 MAD</div>
                  <div className="dash-card-lbl">Valeur Vie Client (LTV Cumulée)</div>
                  <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '-4px' }}>
                    Panier moyen : 4 430 MAD / séjour
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#fffbeb', color: '#d97706', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">3 Leads WhatsApp</div>
                  <div className="dash-card-lbl">Demandes directes en cours</div>
                  <div style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 700, marginTop: '-4px' }}>
                    Potentiel estimé : 32 000 MAD
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#f3e8ff', color: '#7c3aed', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">98.4% Fiabilité</div>
                  <div className="dash-card-lbl">Score confiance voyageurs</div>
                  <div style={{ fontSize: '0.75rem', color: '#7c3aed', fontWeight: 700, marginTop: '-4px' }}>
                    0 dégradation majeure signalée
                  </div>
                </div>
              </div>

              {/* Section 1 : Répertoire & Fiches Voyageurs 360° */}
              <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', marginTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Annuaire des Voyageurs & Historique des Séjours
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '2px 0 0 0' }}>
                      Recherche rapide, historique complet des nuits passées et contact direct WhatsApp
                    </p>
                  </div>

                  {/* Filtres CRM Hôte */}
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      id="hostCrmSearchInput"
                      placeholder="Rechercher nom, tél, CIN, ville..."
                      value={crmSearch}
                      onChange={(e) => setCrmSearch(e.target.value)}
                      style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', width: '220px' }}
                    />

                    <select
                      id="hostCrmSegmentFilter"
                      value={crmSegmentFilter}
                      onChange={(e) => setCrmSegmentFilter(e.target.value)}
                      style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}
                    >
                      <option value="all">Tous les segments</option>
                      <option value="vip">Clients VIP Or</option>
                      <option value="regular">Clients Réguliers</option>
                      <option value="prospect">Nouveaux / Prospects</option>
                      <option value="vigilance">Vigilance / Attention</option>
                    </select>
                  </div>
                </div>

                {/* Table des Voyageurs */}
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostCrm" style={{ width: "100%", minWidth: "1150px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Voyageur & Identité</th>
                        <th>Contact & WhatsApp</th>
                        <th>Pièce CNDP</th>
                        <th>Logement Préféré</th>
                        <th>Séjours & LTV</th>
                        <th>Score Confiance</th>
                        <th style={{ textAlign: 'right' }}>Actions Directes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crmClientsList && crmClientsList.length > 0 ? (
                        crmClientsList
                          .filter(c => {
                            if (!crmSearch) return true;
                            const q = crmSearch.toLowerCase();
                            return (c.client_name || "").toLowerCase().includes(q) || (c.client_email || "").toLowerCase().includes(q) || (c.notes || "").toLowerCase().includes(q);
                          })
                          .map((client) => {
                            const initials = (client.client_name || "CL").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                            return (
                              <tr key={client.id}>
                                <td>
                                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#eff6ff", color: "#1451f1", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.85rem" }}>
                                      {initials}
                                    </div>
                                    <div>
                                      <strong style={{ color: "#0f172a", display: "block" }}>{client.client_name}</strong>
                                      <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{client.nationality || "Maroc"}</span>
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                                    <a href={`https://wa.me/${(client.client_phone || "").replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" style={{ fontSize: "0.82rem", color: "#059669", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                      <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981", display: "inline-block" }}></span>
                                      {client.client_phone || "+212 600 000 000"}
                                    </a>
                                    <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{client.client_email || "contact@tiki.ma"}</span>
                                  </div>
                                </td>
                                <td><span style={{ fontSize: "0.8rem", fontFamily: "monospace", color: "#334155" }}>{client.cin_passport || "CIN Validée"}</span></td>
                                <td><strong style={{ color: "#1451f1", fontSize: "0.82rem" }}>{client.last_stay || (properties[0]?.title) || "Riad Anour Médina"}</strong></td>
                                <td>
                                  <strong style={{ color: "#0f172a", display: "block", fontSize: "0.85rem" }}>{Number(client.total_spent || 0).toLocaleString()} MAD</strong>
                                  <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Cumul LTV</span>
                                </td>
                                <td>
                                  <span className={`badge-status-pill ${client.vip ? "green" : "blue"}`}>
                                    {client.vip ? "VIP Confiance 99%" : "Conforme DGSN"}
                                  </span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <button
                                    type="button"
                                    className="btn-table-cancel"
                                    onClick={() => showToast(`Fiche de police DGSN pour ${client.client_name} générée (PDF)`)}
                                    style={{ marginRight: "4px" }}
                                  >
                                    Fiche DGSN
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                            Aucun voyageur répertorié dans le CRM.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 2 : Pipeline Opportunités & Réservations Directes (WhatsApp) */}
              <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', marginTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Pipeline Opportunités & Réservations Directes (WhatsApp)
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '2px 0 0 0' }}>
                      Passez les demandes reçues de la phase de contact jusqu'au versement de l'acompte direct (0% commission Tiki)
                    </p>
                  </div>
                  <button type="button" className="btn-dash-export" onClick={() => showToast('Création d\'un lead direct')}>+ Créer un Lead Direct</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                  {/* Col 1 : Demandes WhatsApp */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>1. Demandes WhatsApp</strong>
                      <span className="badge-status-pill orange" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>1 Lead</span>
                    </div>
                    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Fatima Benmoussa (Agadir)</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '3px 0' }}>Penthouse Lusail · 4 nuits demandées</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                        <strong style={{ fontSize: '0.85rem', color: '#1451f1' }}>14 000 MAD</strong>
                        <button type="button" className="btn-dash-export" style={{ fontSize: '0.7rem', padding: '2px 6px' }} onClick={() => showToast('Devis envoyé')}>Relancer Devis</button>
                      </div>
                    </div>
                  </div>

                  {/* Col 2 : Devis Envoyés */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>2. Devis Envoyés</strong>
                      <span className="badge-status-pill blue" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>1 Devis</span>
                    </div>
                    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Dr. Philippe Durand (Bruxelles)</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '3px 0' }}>Riad Anour · 5 nuits (Pâques)</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                        <strong style={{ fontSize: '0.85rem', color: '#1451f1' }}>9 200 MAD</strong>
                        <button type="button" className="btn-dash-export" style={{ fontSize: '0.7rem', padding: '2px 6px' }} onClick={() => showToast('Relance WhatsApp')}>Relancer</button>
                      </div>
                    </div>
                  </div>

                  {/* Col 3 : Accord & Attente Acompte */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>3. Accord & Attente Acompte</strong>
                      <span className="badge-status-pill orange" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>En attente</span>
                    </div>
                    <div style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Karim Alaoui (Tanger)</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '3px 0' }}>Penthouse Lusail · Acompte CMI en cours</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                        <strong style={{ fontSize: '0.85rem', color: '#059669' }}>3 800 MAD</strong>
                        <span style={{ fontSize: '0.7rem', color: '#d97706', fontWeight: 700 }}>Expire à 18h</span>
                      </div>
                    </div>
                  </div>

                  {/* Col 4 : Converti / Acompte Payé */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>4. Confirmé Direct</strong>
                      <span className="badge-status-pill green" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>Converti</span>
                    </div>
                    <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#065f46' }}>Sophie Martin (Paris)</div>
                      <div style={{ fontSize: '0.75rem', color: '#047857', margin: '3px 0' }}>Riad Anour · Séjour Février 2027 validé</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                        <strong style={{ fontSize: '0.85rem', color: '#047857' }}>9 600 MAD</strong>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#059669' }}>Acompte Reçu</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3 : Registre Légal Fiches de Police DGSN (Obligation Maroc) */}
              <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', marginTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      Registre Dématérialisé des Fiches de Police DGSN
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '2px 0 0 0' }}>
                      Génération automatique des déclarations de séjour pour la Sûreté Nationale et la Gendarmerie Royale
                    </p>
                  </div>
                  <button type="button" className="btn-dash-export" onClick={() => showToast('Export groupé du registre DGSN généré')}>
                    Télécharger Registre DGSN du Mois (.PDF)
                  </button>
                </div>

                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Date d'Arrivée</th>
                        <th>Nom & Prénom</th>
                        <th>Nationalité</th>
                        <th>N° Document Officiel</th>
                        <th>Bien Occupé</th>
                        <th>Date de Naissance</th>
                        <th style={{ textAlign: 'right' }}>Fiche Individuelle</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>07/11/2026</strong></td>
                        <td>Sophie Martin</td>
                        <td>Française</td>
                        <td>Passeport 21FC89104</td>
                        <td>Riad Anour Médina (Suite Majorelle)</td>
                        <td>14/08/1988 (Paris)</td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn-dash-export" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => showToast('Fiche DGSN Sophie Martin téléchargée')}>Télécharger Fiche PDF</button>
                        </td>
                      </tr>
                      <tr>
                        <td><strong>14/11/2026</strong></td>
                        <td>Ahmed Berrada</td>
                        <td>Marocaine</td>
                        <td>CIN BK489211</td>
                        <td>Villa Palmeraie (Agadir)</td>
                        <td>03/05/1979 (Fès)</td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn-dash-export" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => showToast('Fiche DGSN Ahmed Berrada téléchargée')}>Télécharger Fiche PDF</button>
                        </td>
                      </tr>
                      <tr>
                        <td><strong>26/11/2026</strong></td>
                        <td>Maria Fernandez</td>
                        <td>Espagnole</td>
                        <td>Passeport ESP441098</td>
                        <td>Penthouse Lusail Gauthier</td>
                        <td>22/11/1992 (Madrid)</td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn-dash-export" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => showToast('Fiche DGSN Maria Fernandez téléchargée')}>Télécharger Fiche PDF</button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ==========================================================================
           MODAL : CRÉER / PUBLIER UNE NOUVELLE ANNONCE (HÔTE IMMOBILIER)
           ========================================================================== */}
      {isAddPropertyModalOpen && (
        <div
          className="modal-overlay active"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddPropertyModalOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '680px' }}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsAddPropertyModalOpen(false)}
              aria-label="Fermer"
            >
              ✕
            </button>

            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill green" style={{ marginBottom: '6px', display: 'inline-block' }}>
                Nouvelle annonce
              </span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Publier un logement sur Tiki.ma
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>
                Renseignez les informations de votre bien, ses photos et ses disponibilités.
              </p>
            </div>

            <form onSubmit={handleAddPropertySubmit} style={{ padding: '24px 28px 28px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Nom de l'hébergement *
                  </label>
                  <input
                    type="text"
                    id="newPropTitle"
                    placeholder="Ex: Riad Majorelle — Patio d'Orient & Piscine"
                    value={newPropTitle}
                    onChange={(e) => setNewPropTitle(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Type d'hébergement *
                    </label>
                    <select
                      id="newPropType"
                      className="dash-form-select"
                      value={newPropType}
                      onChange={(e) => setNewPropType(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', background: '#fff' }}
                      required
                    >
                      <option value="Riad">Riad traditionnel (Médina)</option>
                      <option value="Villa">Villa avec piscine & jardin</option>
                      <option value="Appartement">Appartement de standing</option>
                      <option value="Studio">Studio moderne</option>
                      <option value="Maison">Maison d'hôtes</option>
                    </select>
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', marginBottom: '4px', gap: '6px' }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                        Ville *
                      </label>
                      <button
                        type="button"
                        onClick={handlePickGps}
                        className="btn-gps-map-inline"
                        title="Ouvrir la carte GPS pour choisir l'emplacement exact"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                          <circle cx="12" cy="10" r="3"></circle>
                        </svg>
                        <span>GPS Map</span>
                      </button>
                    </div>
                    <select
                      id="newPropCity"
                      className="dash-form-select"
                      value={newPropCity}
                      onChange={(e) => setNewPropCity(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', background: '#fff' }}
                      required
                    >
                      <option value="Marrakech">Marrakech</option>
                      <option value="Agadir">Agadir & Taghazout</option>
                      <option value="Casablanca">Casablanca</option>
                      <option value="Tanger">Tanger</option>
                      <option value="Rabat">Rabat</option>
                      <option value="Essaouira">Essaouira</option>
                      <option value="Fès">Fès</option>
                      <option value="Chefchaouen">Chefchaouen</option>
                    </select>
                  </div>
                </div>

                {/* Localisation GPS précise : Secteur / Quartier & Rue */}
                <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1451f1" strokeWidth="2.2">
                        <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
                      </svg>
                      <strong style={{ fontSize: '0.84rem', color: '#0f172a' }}>Localisation exacte (Secteur & Rue)</strong>
                      {newPropGpsCoords && (
                        <span style={{ fontSize: '0.71rem', color: '#059669', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: '999px', fontWeight: 700 }}>
                          ✓ {newPropGpsCoords}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handlePickGps}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', border: '1px solid #bfdbfe', borderRadius: '8px', background: '#eff6ff', color: '#1451f1', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      <span>Choisir sur la Carte GPS</span>
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Secteur / Quartier *
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Guéliz, Palmeraie, Médina..."
                        value={newPropSector}
                        onChange={(e) => setNewPropSector(e.target.value)}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem', background: '#fff' }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '3px' }}>
                        Rue / Avenue & N°
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Avenue Mohammed VI, N° 42"
                        value={newPropStreet}
                        onChange={(e) => setNewPropStreet(e.target.value)}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem', background: '#fff' }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Tarif par nuit (MAD) *
                    </label>
                    <input
                      type="number"
                      placeholder="Ex: 1400"
                      value={newPropPrice}
                      onChange={(e) => setNewPropPrice(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.88rem' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Capacité max. (voyageurs) *
                    </label>
                    <input
                      type="number"
                      placeholder="6"
                      value={newPropCapacity}
                      onChange={(e) => setNewPropCapacity(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.88rem' }}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', margin: 0 }}>
                      Photos du logement (Import local) *
                    </label>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                      JPG, PNG, WEBP · Multi-photos
                    </span>
                  </div>

                  <input
                    type="file"
                    id="newPropPhotoFilesInput"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      if (e.target.files) {
                        const files = Array.from(e.target.files);
                        setNewPropPhotoFiles(prev => [...prev, ...files]);
                        showToast(files.length + ' photo(s) sélectionnée(s) !');
                      }
                    }}
                  />

                  <div
                    className="car-photo-dropzone"
                    onClick={() => document.getElementById('newPropPhotoFilesInput')?.click()}
                  >
                    <div className="car-photo-dropzone-icon">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="17 8 12 3 7 8"></polyline>
                        <line x1="12" y1="3" x2="12" y2="15"></line>
                      </svg>
                    </div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                      Importer des photos depuis votre appareil
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      Glissez-déposez les photos du logement ou cliquez pour sélectionner plusieurs images
                    </div>
                    <span style={{ marginTop: '2px', padding: '5px 12px', borderRadius: '8px', background: '#ffffff', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 700, color: '#1451f1' }}>
                      Choisir des photos locales
                    </span>
                  </div>

                  {newPropPhotoFiles.length > 0 && (
                    <div style={{ marginTop: '8px', fontSize: '0.78rem', color: '#059669', fontWeight: 700 }}>
                      ✓ {newPropPhotoFiles.length} photo(s) prête(s) pour l'import
                    </div>
                  )}

                  <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => showToast("Entrez l'URL d'une photo hébergée")}
                      style={{ fontSize: '0.76rem', color: '#0284c7', fontWeight: 600, textDecoration: 'underline', padding: 0, background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      Ou ajouter par URL externe (optionnel)
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '6px' }}>
                    Équipements inclus :
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px' }}>
                    {['Piscine', 'Wifi haut débit', 'Climatisation', 'Rooftop / Terrasse', 'Cuisine équipée', 'Parking sécurisé'].map((amenity) => (
                      <label key={amenity} style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={newPropAmenities.includes(amenity)}
                          onChange={() => toggleAmenity(amenity)}
                        />
                        {amenity}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Description du logement
                  </label>
                  <textarea
                    id="newPropDesc"
                    rows="3"
                    placeholder="Décrivez l'ambiance, les chambres, l'emplacement et les atouts de votre hébergement..."
                    value={newPropDesc}
                    onChange={(e) => setNewPropDesc(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.85rem', fontFamily: 'inherit' }}
                  ></textarea>
                </div>

                <div className="notice-host-rule" style={{ marginTop: '4px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                  <span>
                    Contrôle qualité Tiki.ma : votre annonce sera vérifiée et validée par un <strong>Administrateur</strong> avant sa mise en ligne publique.
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn-confirm-booking"
                  style={{ padding: '13px', fontSize: '0.95rem', fontWeight: 700, marginTop: '4px', background: '#1451f1', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer' }}
                >
                  Soumettre pour validation Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale : Détails complets de la réservation */}
      {selectedBookingDetails && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
          onClick={() => setSelectedBookingDetails(null)}
        >
          <div
            className="modal-card"
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '620px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              padding: '28px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px', marginBottom: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Réservation {selectedBookingDetails.reference || `#TK-${selectedBookingDetails.id}`}
                  </h3>
                  <span className={`badge-status-pill ${
                    selectedBookingDetails.status === 'pending_host' || selectedBookingDetails.status === 'pending' || selectedBookingDetails.status === 'attente'
                      ? 'orange'
                      : selectedBookingDetails.status === 'confirmed' || selectedBookingDetails.status === 'confirme'
                      ? 'green'
                      : selectedBookingDetails.status === 'completed' || selectedBookingDetails.status === 'termine'
                      ? 'blue'
                      : 'red'
                  }`}>
                    {selectedBookingDetails.status === 'pending_host' ? 'En attente' : selectedBookingDetails.status === 'confirmed' ? 'Confirmé' : selectedBookingDetails.status === 'completed' ? 'Terminé' : 'Annulé'}
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px', margin: 0 }}>
                  Logement : <strong>{selectedBookingDetails.propertyTitle || selectedBookingDetails.property || selectedBookingDetails.property_name || 'Riad Anour'}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookingDetails(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b', fontSize: '1.1rem' }}
              >
                ✕
              </button>
            </div>

            {/* Grille d'informations */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>Voyageur</div>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}>{selectedBookingDetails.guestName || selectedBookingDetails.traveler || 'Voyageur Tiki'}</div>
                <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '2px' }}>{selectedBookingDetails.email || 'contact@client.com'}</div>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>{selectedBookingDetails.phone || '+212 600 000000'}</div>
                <div style={{ fontSize: '0.8rem', color: '#1451f1', fontWeight: 600, marginTop: '4px' }}>Nationalité : {selectedBookingDetails.country || 'Maroc'}</div>
              </div>

              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>Séjour & Dates</div>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>
                  {selectedBookingDetails.start || selectedBookingDetails.dates?.split('—')[0]?.trim()} → {selectedBookingDetails.end || selectedBookingDetails.dates?.split('—')[1]?.split('(')[0]?.trim()}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '4px' }}>
                  <strong>{selectedBookingDetails.nights || 1}</strong> {selectedBookingDetails.nights > 1 ? 'nuits' : 'nuit'} · <strong>{selectedBookingDetails.guests || 2}</strong> personnes
                </div>
                <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 600, marginTop: '4px' }}>
                  Check-in 15h00 · Check-out 11h00
                </div>
              </div>
            </div>

            {/* Récapitulatif financier */}
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>Décomposition financière (MAD)</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: '#475569' }}>
                <span>Montant total séjour</span>
                <strong style={{ color: '#0f172a' }}>{selectedBookingDetails.gross || selectedBookingDetails.gross_amount || 0} MAD</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: '#475569' }}>
                <span>Acompte perçu (Séquestre CMI Tiki)</span>
                <span style={{ fontWeight: 700, color: '#10b981' }}>
                  {selectedBookingDetails.deposit_amount || Math.round((Number(selectedBookingDetails.gross || selectedBookingDetails.gross_amount || 0)) * 0.3)} MAD
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: '#475569' }}>
                <span>Solde restant dû à l’arrivée</span>
                <span style={{ fontWeight: 700, color: '#f59e0b' }}>
                  {selectedBookingDetails.balance_due || Math.round((Number(selectedBookingDetails.gross || selectedBookingDetails.gross_amount || 0)) * 0.7)} MAD
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px', color: '#64748b' }}>
                <span>Commission Tiki (8%)</span>
                <span>-{Math.round((Number(selectedBookingDetails.gross || selectedBookingDetails.gross_amount || 0)) * 0.08)} MAD</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', fontWeight: 800, color: '#1451f1' }}>
                <span>Revenu net reversé à l’Hôte (92%)</span>
                <span>{Math.round((Number(selectedBookingDetails.gross || selectedBookingDetails.gross_amount || 0)) * 0.92)} MAD</span>
              </div>
            </div>

            {/* Boutons d'action dans la modale */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-table-cancel"
                onClick={() => {
                  handleContactTraveler(selectedBookingDetails);
                  setSelectedBookingDetails(null);
                }}
                style={{ padding: '8px 16px', fontWeight: 600 }}
              >
                💬 Contacter le voyageur
              </button>
              <button
                type="button"
                className="btn-table-cancel"
                onClick={() => handleDownloadContract(selectedBookingDetails)}
                style={{ padding: '8px 16px', fontWeight: 600, color: '#1451f1', borderColor: '#bfdbfe', background: '#eff6ff' }}
              >
                📄 Télécharger Reçu / Contrat
              </button>
              <button
                type="button"
                className="btn-dash-add-primary"
                onClick={() => setSelectedBookingDetails(null)}
                style={{ padding: '8px 20px' }}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale : Nouvelle réservation manuelle */}
      {isNewBookingModalOpen && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
          onClick={() => setIsNewBookingModalOpen(false)}
        >
          <div
            className="modal-card"
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              padding: '28px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  + Nouvelle réservation manuelle
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '4px', margin: 0 }}>
                  Enregistrez une réservation directe ou téléphonique avec persistance en base MySQL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewBookingModalOpen(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b', fontSize: '1.1rem' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManualBooking}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Logement concerné *
                  </label>
                  <select
                    value={newBookingData.property_id || (properties[0]?.id || '')}
                    onChange={(e) => setNewBookingData({ ...newBookingData, property_id: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', fontWeight: 600 }}
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>{p.title || p.name} ({p.city || 'Maroc'})</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Nom du voyageur *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Yasmine Tazi"
                      value={newBookingData.guest_name}
                      onChange={(e) => setNewBookingData({ ...newBookingData, guest_name: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Pays de provenance
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Maroc, France, Espagne"
                      value={newBookingData.country}
                      onChange={(e) => setNewBookingData({ ...newBookingData, country: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Email voyageur
                    </label>
                    <input
                      type="email"
                      placeholder="voyageur@example.com"
                      value={newBookingData.guest_email}
                      onChange={(e) => setNewBookingData({ ...newBookingData, guest_email: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      placeholder="+212 6..."
                      value={newBookingData.guest_phone}
                      onChange={(e) => setNewBookingData({ ...newBookingData, guest_phone: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Date d'arrivée *
                    </label>
                    <input
                      type="date"
                      required
                      value={newBookingData.start_date}
                      onChange={(e) => setNewBookingData({ ...newBookingData, start_date: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Date de départ *
                    </label>
                    <input
                      type="date"
                      required
                      value={newBookingData.end_date}
                      onChange={(e) => setNewBookingData({ ...newBookingData, end_date: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Voyageurs
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={newBookingData.guests_count}
                      onChange={(e) => setNewBookingData({ ...newBookingData, guests_count: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Montant total (MAD)
                    </label>
                    <input
                      type="number"
                      placeholder="Ex: 4800"
                      value={newBookingData.total_amount}
                      onChange={(e) => setNewBookingData({ ...newBookingData, total_amount: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.85rem', fontWeight: 700 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Statut
                    </label>
                    <select
                      value={newBookingData.status}
                      onChange={(e) => setNewBookingData({ ...newBookingData, status: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px', fontSize: '0.85rem' }}
                    >
                      <option value="confirmed">Confirmé</option>
                      <option value="pending_host">En attente</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-dash-add-primary"
                  style={{ width: '100%', padding: '12px', fontSize: '0.95rem', fontWeight: 700, marginTop: '8px' }}
                >
                  ✓ Enregistrer la réservation en base
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>
    </div>
  );
};
