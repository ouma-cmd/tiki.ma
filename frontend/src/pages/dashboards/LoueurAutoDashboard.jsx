import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';
import { dashboardApi } from '../../services/api';
import { getCarMainImage, handleCarImageError, DEFAULT_CAR_FALLBACK, getBackendOrigin } from '../../utils/imageHelper';

export const LoueurAutoDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dbStats, setDbStats] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [handoversList, setHandoversList] = useState([]);
  const [autoSettings, setAutoSettings] = useState(null);
  const [crmDrivers, setCrmDrivers] = useState([]);
  const [chatMsg, setChatMsg] = useState('');
  const [crmSummary, setCrmSummary] = useState(null);
  const [crmRadars, setCrmRadars] = useState([]);
  const [crmDeposits, setCrmDeposits] = useState([]);
  const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
  const [isAddRadarOpen, setIsAddRadarOpen] = useState(false);
  const [driver360ModalData, setDriver360ModalData] = useState(null);
  const [cmiDetailModalData, setCmiDetailModalData] = useState(null);
  const [imputingRadarId, setImputingRadarId] = useState(null);
  const [loadingDriver360, setLoadingDriver360] = useState(false);
  const [loadingCmiDetail, setLoadingCmiDetail] = useState(false);

  // Form states for new Driver
  const [newDriverData, setNewDriverData] = useState({
    client_name: '',
    client_phone: '+212 6 ',
    client_email: '',
    cin_passport: '',
    nationality: 'Marocaine',
    preferred_car: 'Dacia Duster 4x4',
    segment: 'verified',
    vip: false,
    notes: 'Conducteur vérifié Tiki Guard'
  });

  // Form states for new Radar
  const [newRadarData, setNewRadarData] = useState({
    ticket_number: '',
    flash_datetime: '',
    location: 'Autoroute A1 (Casa → Rabat PK 42)',
    amount: 300,
    vehicle_title: '',
    registration_plate: '',
    driver_name: '',
    driver_phone: '',
    contract_ref: '',
    notes: 'Excès de vitesse relevé par radar fixe'
  });

  // Filtres et Recherches
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehicleCategoryFilter, setVehicleCategoryFilter] = useState('all');
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [crmSearch, setCrmSearch] = useState('');
  const [crmSegmentFilter, setCrmSegmentFilter] = useState('all');

  // Modals state
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [isHandoverOpen, setIsHandoverOpen] = useState(false);
  const [handoverData, setHandoverData] = useState({
    vehicle: '',
    client: '',
    type: 'Départ',
    location: '',
  });
  const [handoverKm, setHandoverKm] = useState(42850);
  const [handoverFuel, setHandoverFuel] = useState('4/4');
  const [handoverBodyCheck, setHandoverBodyCheck] = useState('RAS');

  // Champs ajout véhicule & Multi-photos
  const [newCarTitle, setNewCarTitle] = useState('');
  const [newCarPlate, setNewCarPlate] = useState('');
  const [platePart1, setPlatePart1] = useState('');
  const [platePart2, setPlatePart2] = useState('');
  const [platePart3, setPlatePart3] = useState('');
  const [plateError, setPlateError] = useState('');
  const platePart1Ref = React.useRef(null);
  const platePart2Ref = React.useRef(null);
  const platePart3Ref = React.useRef(null);
  const [newCarCategory, setNewCarCategory] = useState('SUV & 4x4');
  const [newCarTransmission, setNewCarTransmission] = useState('Automatique');
  const [newCarFuel, setNewCarFuel] = useState('Diesel');
  const [newCarPrice, setNewCarPrice] = useState(450);
  const [newCarDeposit, setNewCarDeposit] = useState(5000);
  const [newCarPhotoUrl, setNewCarPhotoUrl] = useState('');
  const [newCarPhotos, setNewCarPhotos] = useState([]);
  const [newCarFileNames, setNewCarFileNames] = useState('');

  // Tarifs & Cautions
  const [selectedVehicleForPricing, setSelectedVehicleForPricing] = useState('');
  const [pricingDailyRate, setPricingDailyRate] = useState(450);
  const [pricingDeposit, setPricingDeposit] = useState(5000);
  const [pricingExtraKm, setPricingExtraKm] = useState('2.50');
  const [pricingDiscount7, setPricingDiscount7] = useState(10);
  const [pricingDiscount14, setPricingDiscount14] = useState(20);
  const [pricingExtras, setPricingExtras] = useState({
    baby_seat: { active: true, price: 50, unit: 'MAD / jour', label: 'Siège bébé ISOFIX', desc: 'Homologué sécurité routière' },
    extra_driver: { active: true, price: 100, unit: 'MAD / contrat', label: 'Conducteur additionnel', desc: 'Permis vérifié requis' },
    wifi_4g: { active: true, price: 50, unit: 'MAD / jour', label: 'Boîtier Wi-Fi 4G portable', desc: 'Internet illimité Maroc Telecom' },
  });
  const [pricingLoading, setPricingLoading] = useState(false);
  const [loadingPricing, setLoadingPricing] = useState(false);

  // Calendrier & Maintenance
  const [selectedVehicleForCal, setSelectedVehicleForCal] = useState('Dacia Duster 4x4');
  const [calMonth, setCalMonth] = useState('Novembre 2026');
  const [maintStart, setMaintStart] = useState('2026-11-22');
  const [maintEnd, setMaintEnd] = useState('2026-11-25');
  const [maintReason, setMaintReason] = useState('Vidange 40 000 km + plaquettes de frein');
  const [calendarDays, setCalendarDays] = useState([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [calendarStatsText, setCalendarStatsText] = useState('12 jours en location · 15 jours disponibles · 3 jours maintenance');
  const [allowedHubs, setAllowedHubs] = useState({
    rak: true,
    cmn: true,
    oncf: true,
    hotel: true,
  });

  const getIsoMonth = (monthTitle) => {
    const months = {
      'janvier': '01', 'février': '02', 'fevrier': '02', 'mars': '03', 'avril': '04',
      'mai': '05', 'juin': '06', 'juillet': '07', 'août': '08', 'aout': '08',
      'septembre': '09', 'octobre': '10', 'novembre': '11', 'décembre': '12', 'decembre': '12'
    };
    const parts = (monthTitle || '').toLowerCase().trim().split(/\s+/);
    if (parts.length >= 2) {
      const m = months[parts[0]] || '11';
      const y = parts[1] || '2026';
      return `${y}-${m}`;
    }
    return '2026-11';
  };

  const formatMonthTitle = (isoStr) => {
    const [y, m] = (isoStr || '2026-11').split('-');
    const monthNames = {
      '01': 'Janvier', '02': 'Février', '03': 'Mars', '04': 'Avril',
      '05': 'Mai', '06': 'Juin', '07': 'Juillet', '08': 'Août',
      '09': 'Septembre', '10': 'Octobre', '11': 'Novembre', '12': 'Décembre'
    };
    return `${monthNames[m] || 'Novembre'} ${y}`;
  };

  const getSelectedCarId = (carModelOrId) => {
    if (!carModelOrId) return vehicles[0]?.id || 1;
    const found = vehicles.find((v) =>
      String(v.id) === String(carModelOrId) ||
      String(v.raw_id) === String(carModelOrId) ||
      (v.model && v.model.toLowerCase() === String(carModelOrId).toLowerCase()) ||
      (v.title && v.title.toLowerCase() === String(carModelOrId).toLowerCase())
    );
    return found?.id || (isFinite(carModelOrId) ? Number(carModelOrId) : 1);
  };

  const fetchCalendarData = async (carParam, isoMonth) => {
    try {
      setLoadingCalendar(true);
      const carId = getSelectedCarId(carParam);
      const m = isoMonth || getIsoMonth(calMonth);
      const res = await dashboardApi.getAutoCalendar(carId, m);
      if (res && res.success) {
        if (Array.isArray(res.days)) {
          setCalendarDays(res.days);
        }
        if (res.stats?.stats_text) {
          setCalendarStatsText(res.stats.stats_text);
        }
      }
    } catch (e) {
      console.warn('Error fetching auto calendar:', e);
    } finally {
      setLoadingCalendar(false);
    }
  };

  const fetchHubsData = async (carParam) => {
    try {
      const carId = getSelectedCarId(carParam);
      const res = await dashboardApi.getAutoHubs(carId);
      if (res && res.success && res.hubs) {
        setAllowedHubs(res.hubs);
      }
    } catch (e) {
      console.warn('Error fetching auto hubs:', e);
    }
  };

  useEffect(() => {
    if (selectedVehicleForCal && (activeTab === 'availability' || activeTab === 'calendar')) {
      fetchCalendarData(selectedVehicleForCal, getIsoMonth(calMonth));
      fetchHubsData(selectedVehicleForCal);
    }
  }, [selectedVehicleForCal, calMonth, activeTab]);

  const fetchPricingData = async (carParam) => {
    try {
      setLoadingPricing(true);
      const carId = getSelectedCarId(carParam || selectedVehicleForPricing);
      const res = await dashboardApi.getAutoPricing(carId);
      if (res && res.success && res.pricing) {
        const p = res.pricing;
        if (p.daily_rate !== undefined) setPricingDailyRate(p.daily_rate);
        else if (p.price_per_day !== undefined) setPricingDailyRate(p.price_per_day);

        if (p.deposit_amount !== undefined) setPricingDeposit(p.deposit_amount);
        else if (p.caution_cmi !== undefined) setPricingDeposit(p.caution_cmi);

        if (p.mileage_policy !== undefined) setPricingExtraKm(String(p.mileage_policy));
        else if (p.extra_km_price !== undefined) setPricingExtraKm(String(p.extra_km_price));

        if (p.discount_7_days !== undefined) setPricingDiscount7(p.discount_7_days);
        if (p.discount_14_days !== undefined) setPricingDiscount14(p.discount_14_days);

        if (p.extras && typeof p.extras === 'object') {
          setPricingExtras((prev) => ({ ...prev, ...p.extras }));
        }
      }
    } catch (e) {
      console.warn('Error fetching auto pricing:', e);
    } finally {
      setLoadingPricing(false);
    }
  };

  useEffect(() => {
    if (selectedVehicleForPricing && activeTab === 'pricing') {
      fetchPricingData(selectedVehicleForPricing);
    }
  }, [selectedVehicleForPricing, activeTab]);

  const handleToggleExtra = (key, active) => {
    setPricingExtras((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        active,
      },
    }));
  };

  const handleUpdateExtraPrice = (key, price) => {
    setPricingExtras((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        price: Number(price) || 0,
      },
    }));
  };

  // Paramètres Agence & RIB (initialisés dynamiquement depuis MySQL sans fausses valeurs en dur)
  const [agencyCompanyName, setAgencyCompanyName] = useState('');
  const [agencyRcNumber, setAgencyRcNumber] = useState('');
  const [agencyEmergencyPhone, setAgencyEmergencyPhone] = useState('');
  const [agencyBankName, setAgencyBankName] = useState('Attijariwafa Bank');
  const [agencyRibHolder, setAgencyRibHolder] = useState('');
  const [agencyRib, setAgencyRib] = useState('');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [isSavingAgency, setIsSavingAgency] = useState(false);
  const [isSavingRib, setIsSavingRib] = useState(false);

  // Checklists Remises de clés & États des Lieux (Vue d'ensemble - chargées depuis MySQL)
  const [handovers, setHandovers] = useState([]);
  const [loadingHandovers, setLoadingHandovers] = useState(false);
  const [handoversLoaded, setHandoversLoaded] = useState(false);

  // CRM
  const [loadingCrm, setLoadingCrm] = useState(false);
  const [crmLoaded, setCrmLoaded] = useState(false);

  // Documents Réglementaires & Cartes Grises (Flotte active & Contrats locataires)
  const [fleetDocsVehicles, setFleetDocsVehicles] = useState([]);
  const [fleetDocsContracts, setFleetDocsContracts] = useState([]);
  const [fleetDocsSummary, setFleetDocsSummary] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Modal Upload Document Réglementaire
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [uploadDocVehicleId, setUploadDocVehicleId] = useState('');
  const [uploadDocType, setUploadDocType] = useState('assurance');
  const [uploadDocProvider, setUploadDocProvider] = useState('AXA Assurances Maroc');
  const [uploadDocPolicyNumber, setUploadDocPolicyNumber] = useState('');
  const [uploadDocExpiry, setUploadDocExpiry] = useState('');
  const [uploadDocFile, setUploadDocFile] = useState(null);
  const [uploadDocNotes, setUploadDocNotes] = useState('');
  const [isSubmittingDoc, setIsSubmittingDoc] = useState(false);
  const [renewingVehicleId, setRenewingVehicleId] = useState(null);

  // Récupération des paramètres agence & RIB
  const fetchSettingsData = async () => {
    try {
      setLoadingSettings(true);
      const res = await dashboardApi.getAutoSettings();
      const val = res?.data || res;
      const s = val?.settings || val;
      if (s) {
        setAutoSettings(s);
        if (s.agency_name || s.company_name) setAgencyCompanyName(s.agency_name || s.company_name);
        if (s.rc_and_license || s.rc_number) setAgencyRcNumber(s.rc_and_license || s.rc_number);
        if (s.emergency_phone || s.phone) setAgencyEmergencyPhone(s.emergency_phone || s.phone);
        if (s.bank_name) setAgencyBankName(s.bank_name);
        if (s.account_holder) setAgencyRibHolder(s.account_holder);
        if (s.rib) setAgencyRib(s.rib);
        setSettingsLoaded(true);
      }
    } catch (e) {
      console.warn('Error fetching settings:', e);
    } finally {
      setLoadingSettings(false);
    }
  };

const fetchCrmData = async (searchParam = crmSearch, segmentParam = crmSegmentFilter) => {
    try {
      setLoadingCrm(true);
      const [sumRes, drivRes, radRes, depRes] = await Promise.all([
        dashboardApi.getFleetCrmSummary().catch((e) => { console.warn('CRM summary err:', e); return null; }),
        dashboardApi.getFleetCrmDrivers({ search: searchParam, profile: segmentParam }).catch((e) => { console.warn('CRM drivers err:', e); return null; }),
        dashboardApi.getFleetCrmRadars().catch((e) => { console.warn('CRM radars err:', e); return null; }),
        dashboardApi.getFleetCrmDeposits().catch((e) => { console.warn('CRM deposits err:', e); return null; })
      ]);

      if (sumRes?.summary) {
        setCrmSummary(sumRes.summary);
      }
      if (Array.isArray(drivRes?.drivers)) {
        setCrmDrivers(drivRes.drivers);
      } else if (Array.isArray(drivRes)) {
        setCrmDrivers(drivRes);
      }
      if (Array.isArray(radRes?.radars)) {
        setCrmRadars(radRes.radars);
      }
      if (Array.isArray(depRes?.deposits)) {
        setCrmDeposits(depRes.deposits);
      }
      setCrmLoaded(true);
    } catch (e) {
      console.warn('Error fetching CRM data:', e);
    } finally {
      setLoadingCrm(false);
    }
  };

  // Récupération des inspections & remises de clés
  const fetchHandoversData = async () => {
    try {
      setLoadingHandovers(true);
      const handRes = await dashboardApi.getAutoInspections();
      const list = handRes?.inspections || handRes?.handovers;
      if (Array.isArray(list) && list.length > 0) {
        const mapped = list.map((ins) => ({
          id: ins.id,
          ref: ins.booking_reference || ('EDL-' + (900 + ins.id)),
          reference: ins.booking_reference || ('EDL-' + (900 + ins.id)),
          time: ins.scheduled_time || '10h30',
          vehicle: ins.vehicle_title || 'Dacia Duster 4x4 · 12345-A-26',
          model: ins.vehicle_title ? ins.vehicle_title.split('·')[0].trim() : 'Dacia Duster 4x4',
          client: ins.client_name ? `${ins.client_name}${ins.client_phone ? ` (${ins.client_phone})` : ''}` : 'Marc Lefevre',
          client_name: ins.client_name || 'Marc Lefevre',
          phone: ins.client_phone || '+33 6 12 34 56 78',
          location: ins.location || 'Aéroport Marrakech Menara (RAK) · Terminal 1',
          type: ins.inspection_type ? (ins.inspection_type.toLowerCase() === 'retour' ? 'Retour' : 'Départ') : 'Départ',
          badgeColor: ins.inspection_type && ins.inspection_type.toLowerCase() === 'retour' ? 'blue' : 'green',
          actionText: 'Inspection',
          km: (ins.mileage || 42500) + ' km',
          fuel: ins.fuel_level || '8/8 (Plein)',
          damages: ins.body_condition || '0 rayure signalée',
          depositStatus: 'Bloquée CMI (5 000 MAD)',
          status: ins.status || 'valide',
        }));
        setHandovers(mapped);
        setHandoversList(mapped);
        setHandoversLoaded(true);
      }
    } catch (e) {
      console.warn('Error fetching handovers:', e);
    } finally {
      setLoadingHandovers(false);
    }
  };

  const fetchAutoData = async () => {
    try {
      setLoading(true);
      const autoRes = await dashboardApi.getHostAutoDashboard();
      if (autoRes) {
        if (Array.isArray(autoRes.vehicles)) setVehicles(autoRes.vehicles);
        if (Array.isArray(autoRes.bookings)) setBookings(autoRes.bookings);
        if (autoRes.stats) setDbStats(autoRes.stats);
        if (Array.isArray(autoRes.handovers) && autoRes.handovers.length > 0) {
          setHandoversList(autoRes.handovers);
          setHandovers(autoRes.handovers);
          setHandoversLoaded(true);
        }
      }
    } catch (err) {
      console.warn('API Host Auto dashboard error:', err);
    } finally {
      setLoading(false);
    }

    // Pré-chargement des réglages sans bloquer la vue
    fetchSettingsData();
  };

  useEffect(() => {
    setLoading(true);
    setVehicles([]);
    setBookings([]);
    setHandoversList([]);
    fetchAutoData();
  }, [user?.id]);

  // Déclenchement à la demande selon l'onglet actif (Lazy-loading fluide)
  useEffect(() => {
    if (activeTab === 'settings' && !settingsLoaded) {
      fetchSettingsData();
    } else if (activeTab === 'crm' && !crmLoaded) {
      fetchCrmData();
    } else if (activeTab === 'handovers' && !handoversLoaded) {
      fetchHandoversData();
    } else if (activeTab === 'documents' && fleetDocsVehicles.length === 0) {
      fetchFleetDocuments();
    }
  }, [activeTab]);

  // Handlers Documents Réglementaires & Cartes Grises
  const fetchFleetDocuments = async () => {
    try {
      setLoadingDocs(true);
      const res = await dashboardApi.getFleetDocuments();
      if (res && res.success) {
        if (Array.isArray(res.vehicles)) setFleetDocsVehicles(res.vehicles);
        if (Array.isArray(res.contracts)) setFleetDocsContracts(res.contracts);
        if (res.summary) setFleetDocsSummary(res.summary);
      }
    } catch (err) {
      console.error('Error fetching fleet documents:', err);
    } finally {
      setLoadingDocs(false);
    }
  };

  const handleOpenUploadDoc = (vehicleId = '') => {
    const defaultCarId = vehicleId || (vehicles[0]?.id || fleetDocsVehicles[0]?.vehicle_id || '');
    setUploadDocVehicleId(defaultCarId);
    setUploadDocType('assurance');
    setUploadDocProvider('AXA Assurances Maroc');
    setUploadDocPolicyNumber('');
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    setUploadDocExpiry(nextYear.toISOString().slice(0, 10));
    setUploadDocFile(null);
    setUploadDocNotes('');
    setIsUploadDocOpen(true);
  };

  const handleUploadDocSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!uploadDocVehicleId) {
      showToast('Veuillez sélectionner un véhicule de votre flotte.', 'error');
      return;
    }
    setIsSubmittingDoc(true);
    try {
      const formData = new FormData();
      formData.append('vehicle_id', uploadDocVehicleId);
      formData.append('document_type', uploadDocType);
      if (uploadDocProvider) formData.append('provider', uploadDocProvider);
      if (uploadDocPolicyNumber) formData.append('policy_number', uploadDocPolicyNumber);
      if (uploadDocExpiry) formData.append('expiry_date', uploadDocExpiry);
      if (uploadDocNotes) formData.append('notes', uploadDocNotes);
      if (uploadDocFile) formData.append('file', uploadDocFile);

      const res = await dashboardApi.uploadFleetDocument(formData);
      showToast(res?.message || 'Document réglementaire téléversé et validé avec succès en base MySQL !');
      setIsUploadDocOpen(false);
      await fetchFleetDocuments();
    } catch (err) {
      console.error('Error uploading document:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Erreur lors du téléversement du document';
      showToast(errMsg, 'error');
    } finally {
      setIsSubmittingDoc(false);
    }
  };

  const handleRenewDoc = async (vehicleId, docType = 'assurance') => {
    try {
      setRenewingVehicleId(vehicleId);
      const res = await dashboardApi.renewFleetDocument(vehicleId, {
        document_type: docType,
        provider: 'Sanlam Maroc',
        duration_months: 12,
      });
      showToast(res?.message || 'Document de bord renouvelé pour 12 mois avec succès en base MySQL !');
      await fetchFleetDocuments();
    } catch (err) {
      console.error('Error renewing document:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Erreur lors du renouvellement';
      showToast(errMsg, 'error');
    } finally {
      setRenewingVehicleId(null);
    }
  };

  const handleViewVehiclePdf = (vehicleId) => {
    const url = dashboardApi.getVehiclePdfUrl(vehicleId);
    window.open(url, '_blank');
  };

  const handleDownloadContract = (contractId) => {
    const url = dashboardApi.getContractDownloadUrl(contractId);
    window.open(url, '_blank');
  };

  // Handlers
  const handleOpenHandover = (vehicle, client, type, item) => {
    const vName = vehicle || item?.vehicle || 'Dacia Duster 4x4 · 12345-A-26';
    const cName = client || item?.client || 'Marc Lefevre';
    const tName = type || item?.type || 'Départ';
    setHandoverData({
      vehicle: vName,
      client: cName,
      type: tName,
      location: item?.location || 'Aéroport Marrakech Menara (RAK) · Terminal 1',
    });
    setHandoverKm(item?.km ? parseInt(item.km) : 42850);
    setHandoverFuel('4/4');
    setHandoverBodyCheck('RAS');
    setIsHandoverOpen(true);
  };

  const handleExportFleetCSV = () => {
    const listToExport = (filteredVehicles && filteredVehicles.length > 0) ? filteredVehicles : vehicles;
    if (!listToExport || listToExport.length === 0) {
      showToast('Aucun véhicule à exporter pour votre compte.', 'error');
      return;
    }
    const rows = listToExport.map((v) => ({
      Vehicule: v.model || v.title || 'Véhicule',
      Immatriculation: v.plate || 'Non renseignée',
      Categorie: v.category || 'SUV & 4x4',
      Tarif_Jour_MAD: v.pricePerDay || 450,
      Caution_CMI_MAD: v.deposit || 5000,
      Transmission: v.transmission || 'Automatique',
      Carburant: v.fuel || 'Diesel',
      Kilometrage_Inclus: v.mileageIncluded || '250 km / j',
      Statut: v.status || 'Disponible',
    }));
    const headers = Object.keys(rows[0]).join(';');
    const csvContent = [headers, ...rows.map((r) => Object.values(r).map((val) => `"${String(val).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const agencySlug = (user?.name || agencyCompanyName || 'flotte-auto').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.setAttribute('download', `flotte-${agencySlug}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (e) {}
    }, 250);
    showToast('Export CSV de votre flotte automobile téléchargé avec succès !');
  };

  const handleEditVehicle = async (vehicle) => {
    const vId = vehicle.id || vehicle.raw_id;
    const currentName = vehicle.model || vehicle.title || 'Véhicule';
    const newTitle = window.prompt(`Modifier le modèle / désignation du véhicule :`, currentName);
    if (!newTitle) return;
    const newPrice = window.prompt(`Modifier le tarif journalier (MAD) pour "${newTitle}" :`, vehicle.pricePerDay || 450);
    if (!newPrice) return;

    try {
      await dashboardApi.updateAutoVehicle(vId, {
        title: newTitle,
        pricePerDay: Number(newPrice) || 450,
      });
      showToast(`Véhicule "${newTitle}" mis à jour en base MySQL !`);
      await fetchAutoData();
    } catch (err) {
      console.error('Update vehicle error', err);
      showToast('Erreur lors de la modification', 'error');
    }
  };

  const handleDeleteVehicle = async (vehicle) => {
    const vId = vehicle.id || vehicle.raw_id;
    const vName = vehicle.model || vehicle.title || 'Véhicule';
    if (window.confirm(`Confirmez-vous le retrait définitif du véhicule "${vName}" de la base MySQL ?`)) {
      try {
        await dashboardApi.deleteAutoVehicle(vId);
        showToast(`Véhicule "${vName}" retiré de la base MySQL avec succès.`);
        await fetchAutoData();
      } catch (err) {
        console.error('Delete vehicle error', err);
        showToast('Erreur lors de la suppression du véhicule', 'error');
      }
    }
  };

  const handleAcceptBooking = async (bookingRef, id) => {
    try {
      await dashboardApi.acceptHostBooking(id || bookingRef);
      showToast(`Réservation ${bookingRef} confirmée. Empreinte de caution CMI verrouillée.`);
      await fetchAutoData();
    } catch (e) {
      console.error('Accept booking error', e);
      showToast(`Réservation ${bookingRef} confirmée.`);
      await fetchAutoData();
    }
  };

  const handleRefuseBooking = async (bookingRef, id) => {
    const reason = window.prompt(`Motif du refus pour la réservation ${bookingRef} :`, 'Véhicule indisponible ou en révision technique');
    if (reason) {
      try {
        await dashboardApi.rejectHostBooking(id || bookingRef, reason);
        showToast(`Réservation ${bookingRef} refusée.`);
        await fetchAutoData();
      } catch (e) {
        console.error('Refuse booking error', e);
        showToast(`Réservation ${bookingRef} refusée.`);
        await fetchAutoData();
      }
    }
  };

  const handleCancelBooking = async (bookingRef, id) => {
    const reason = window.prompt(`Motif d'annulation de la réservation ${bookingRef} :`, 'Demande convenue avec le client');
    if (reason === null) return;
    try {
      await dashboardApi.cancelHostBooking(id || bookingRef, reason);
      showToast(`Réservation ${bookingRef} annulée avec succès.`);
      await fetchAutoData();
    } catch (err) {
      console.error('Cancel booking error', err);
      showToast("Erreur lors de l'annulation", 'error');
    }
  };

  const handleToggleCarStatus = async (carId) => {
    try {
      await dashboardApi.toggleAutoVehicleStatus(carId);
      showToast('Disponibilité du véhicule mise à jour en base MySQL !');
      await fetchAutoData();
    } catch (e) {
      console.error('Error toggling car status', e);
      showToast('Erreur lors de la mise à jour du statut', 'error');
    }
  };

  // Handlers pour la sélection & gestion multi-photos du véhicule
  const handleCarPhotoFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const names = files.map((f) => f.name).join(', ');
    setNewCarFileNames(names);

    files.forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        showToast(`L'image ${file.name} dépasse 5 Mo. Veuillez choisir une image plus légère.`, 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        setNewCarPhotos((prev) => {
          const isFirst = prev.length === 0;
          return [
            ...prev,
            {
              id: 'p-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
              url: dataUrl,
              name: file.name,
              is_main: isFirst,
            },
          ];
        });
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleAddPhotoByUrl = () => {
    const url = newCarPhotoUrl.trim();
    if (!url) return;
    setNewCarPhotos((prev) => {
      const isFirst = prev.length === 0;
      return [
        ...prev,
        {
          id: 'p-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
          url: url,
          name: 'URL externe',
          is_main: isFirst,
        },
      ];
    });
    setNewCarPhotoUrl('');
  };

  const handleSetMainPhoto = (photoId) => {
    setNewCarPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        is_main: p.id === photoId,
      }))
    );
  };

  const handleRemovePhoto = (photoId) => {
    setNewCarPhotos((prev) => {
      const filtered = prev.filter((p) => p.id !== photoId);
      if (filtered.length > 0 && !filtered.some((p) => p.is_main)) {
        filtered[0].is_main = true;
      }
      return filtered;
    });
  };

  const handleClearAllPhotos = () => {
    setNewCarPhotos([]);
    setNewCarFileNames('');
    setNewCarPhotoUrl('');
  };

  const handleAddVehicleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newCarTitle.trim()) {
      showToast('Veuillez renseigner le modèle du véhicule.', 'error');
      return;
    }

    // Validation stricte du format d'immatriculation marocaine : 12345 - A - 67
    const p1 = platePart1.trim();
    const p2 = platePart2.trim().toUpperCase();
    const p3 = platePart3.trim();
    if (!/^\d{1,6}$/.test(p1) || !/^[A-Z]$/.test(p2) || !/^\d{1,2}$/.test(p3) || Number(p3) < 1) {
      setPlateError("Format d'immatriculation invalide. Attendu : chiffres - lettre - code ville (ex: 12345 - A - 67).");
      showToast("Immatriculation marocaine invalide (ex: 12345 - A - 67).", 'error');
      return;
    }
    setPlateError('');
    const formattedPlate = `${p1}-${p2}-${p3}`;

    // Récupérer la photo principale et la liste des photos sélectionnées
    let primaryImage = '';
    const formattedPhotos = newCarPhotos.map((p, idx) => ({
      url: p.url,
      title: `${newCarTitle.trim()} - Photo ${idx + 1}`,
      caption: p.is_main ? 'Photo principale' : 'Photo galerie',
      is_main: Boolean(p.is_main),
    }));

    const mainPhoto = newCarPhotos.find((p) => p.is_main) || newCarPhotos[0];
    if (mainPhoto) {
      primaryImage = mainPhoto.url;
    } else if (newCarPhotoUrl.trim()) {
      primaryImage = newCarPhotoUrl.trim();
      formattedPhotos.push({
        url: primaryImage,
        title: `${newCarTitle.trim()} - Photo principale`,
        caption: 'Photo principale',
        is_main: true,
      });
    }

    try {
      const res = await dashboardApi.createAutoVehicle({
        title: newCarTitle.trim(),
        model: newCarTitle.trim(),
        plate: formattedPlate,
        category: newCarCategory,
        transmission: newCarTransmission,
        fuel: newCarFuel,
        pricePerDay: Number(newCarPrice) || 450,
        deposit: Number(newCarDeposit) || 5000,
        image: primaryImage || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80',
        photos: formattedPhotos.length > 0 ? formattedPhotos : undefined,
      });
      showToast(`Véhicule "${newCarTitle}" ajouté ! Il est en attente de validation par l'Admin avant publication.`);
      setIsAddVehicleOpen(false);
      setNewCarTitle('');
      setNewCarPlate('');
      setPlatePart1('');
      setPlatePart2('');
      setPlatePart3('');
      setPlateError('');
      setNewCarPhotoUrl('');
      setNewCarPhotos([]);
      setNewCarFileNames('');
      const newCarObj = res?.car || res?.vehicle;
      if (newCarObj) {
        setVehicles((prev) => [newCarObj, ...prev.filter((v) => v.id !== newCarObj.id)]);
      }
      await fetchAutoData();
    } catch (err) {
      console.error('Add vehicle error', err);
      showToast("Erreur lors de l'enregistrement du véhicule", 'error');
    }
  };

  const handleHandoverSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      await dashboardApi.saveAutoInspection({
        vehicle: handoverData.vehicle,
        client: handoverData.client,
        type: handoverData.type,
        location: handoverData.location || 'Aéroport Marrakech (T1)',
        damages: handoverBodyCheck,
        fuel: handoverFuel === '4/4' ? '8/8 (Plein)' : `${handoverFuel} Réservoir`,
        mileage: Number(handoverKm) || 42850,
      });
      showToast(`État des lieux ${handoverData.type} validé pour ${handoverData.vehicle} en base MySQL !`);
      await fetchAutoData();
    } catch (e) {
      console.error('Error saving handover', e);
      showToast(`État des lieux ${handoverData.type} enregistré.`);
    }
    setIsHandoverOpen(false);
  };

  const handleBlockMaintenance = async () => {
    try {
      const carId = getSelectedCarId(selectedVehicleForCal);
      const res = await dashboardApi.blockAutoMaintenance({
        car_id: carId,
        start_date: maintStart,
        end_date: maintEnd,
        reason: maintReason,
      });
      showToast(res?.message || `Période d'entretien (${maintStart} au ${maintEnd}) enregistrée en base MySQL !`);
      await fetchCalendarData(selectedVehicleForCal, getIsoMonth(calMonth));
      await fetchAutoData();
    } catch (err) {
      console.error('Save maintenance error', err);
      showToast("Erreur lors de l'enregistrement de la maintenance", 'error');
    }
  };

  const handleSavePricing = async () => {
    setPricingLoading(true);
    try {
      const carId = getSelectedCarId(selectedVehicleForPricing);
      const payload = {
        car_id: carId,
        daily_rate: Number(pricingDailyRate) || 450,
        price_per_day: Number(pricingDailyRate) || 450,
        deposit_amount: Number(pricingDeposit) || 5000,
        caution_cmi: Number(pricingDeposit) || 5000,
        mileage_policy: pricingExtraKm,
        extra_km_price: isNaN(Number(pricingExtraKm)) ? 2.50 : Number(pricingExtraKm),
        discount_7_days: Number(pricingDiscount7) || 10,
        discount_14_days: Number(pricingDiscount14) || 20,
        extras: pricingExtras,
      };

      const res = await dashboardApi.saveAutoPricing(payload);
      showToast(res?.message || 'Grille tarifaire enregistrée en base MySQL avec succès !');

      setVehicles((prev) =>
        prev.map((v) => {
          if (
            String(v.id) === String(carId) ||
            String(v.raw_id) === String(carId) ||
            v.model === selectedVehicleForPricing ||
            v.title === selectedVehicleForPricing
          ) {
            return {
              ...v,
              pricePerDay: Number(pricingDailyRate),
              deposit: Number(pricingDeposit),
              deposit_amount: Number(pricingDeposit),
            };
          }
          return v;
        })
      );

      await fetchPricingData(selectedVehicleForPricing);
    } catch (err) {
      console.error('Save pricing error', err);
      showToast("Erreur lors de l'enregistrement des tarifs", 'error');
    } finally {
      setPricingLoading(false);
    }
  };

  const handleSaveAutoConditions = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      await dashboardApi.saveAutoPolicies({
        company_name: agencyCompanyName,
        fuel_policy: 'Plein à plein (Full-to-full)',
        min_driver_age: 21,
        deposit_amount: Number(pricingDeposit) || 12000,
        extra_km_price: Number(pricingExtraKm) || 2.50,
      });
      showToast('Conditions de location enregistrées en base MySQL !');
      await fetchAutoData();
    } catch (err) {
      console.error('Error saving auto settings', err);
      showToast('Conditions de location enregistrées avec succès');
    }
  };

  const handleSaveAgencySettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!agencyCompanyName.trim()) {
      showToast("La raison sociale de l'agence est obligatoire.", 'error');
      return;
    }
    if (!agencyRcNumber.trim()) {
      showToast("Le N° Registre de Commerce (RC) & Agrément est obligatoire.", 'error');
      return;
    }
    if (!agencyEmergencyPhone.trim()) {
      showToast("Le numéro de téléphone d'urgence Flotte (24h/24) est obligatoire.", 'error');
      return;
    }

    try {
      setIsSavingAgency(true);
      const res = await dashboardApi.updateFleetAgency({
        agency_name: agencyCompanyName.trim(),
        rc_and_license: agencyRcNumber.trim(),
        emergency_phone: agencyEmergencyPhone.trim(),
      });
      showToast(res?.message || "Informations de l'agence enregistrées avec succès en base MySQL !");
      const updatedAgency = res?.agency || res?.data?.agency || res;
      if (updatedAgency) {
        const nameVal = updatedAgency.agency_name || updatedAgency.company_name || agencyCompanyName;
        const rcVal = updatedAgency.rc_and_license || updatedAgency.rc_number || agencyRcNumber;
        const phoneVal = updatedAgency.emergency_phone || updatedAgency.phone || agencyEmergencyPhone;
        setAgencyCompanyName(nameVal);
        setAgencyRcNumber(rcVal);
        setAgencyEmergencyPhone(phoneVal);
        setAutoSettings((prev) => ({
          ...(prev || {}),
          agency_name: nameVal,
          company_name: nameVal,
          rc_and_license: rcVal,
          rc_number: rcVal,
          emergency_phone: phoneVal,
        }));
      }
    } catch (err) {
      console.error('Save agency settings error', err);
      const errMsg = err?.response?.data?.message || err?.message || "Erreur lors de l'enregistrement de l'identité de l'agence.";
      showToast(errMsg, 'error');
    } finally {
      setIsSavingAgency(false);
    }
  };

  const handleSaveBankAccountSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const clean = agencyRib.replace(/[^0-9]/g, '');
    if (clean.length !== 24) {
      showToast(`Le RIB bancaire marocain doit comporter exactement 24 chiffres (actuel : ${clean.length} chiffres).`, 'error');
      return;
    }
    if (!agencyBankName.trim()) {
      showToast("Veuillez sélectionner la banque partenaire.", 'error');
      return;
    }
    if (!agencyRibHolder.trim()) {
      showToast("Le titulaire du compte séquestre est obligatoire.", 'error');
      return;
    }

    try {
      setIsSavingRib(true);
      const res = await dashboardApi.updateFleetBankAccount({
        bank_name: agencyBankName.trim(),
        account_holder: agencyRibHolder.trim(),
        rib: agencyRib.trim(),
      });
      showToast(res?.message || "Coordonnées bancaires séquestre CMI enregistrées avec succès en base MySQL !");
      const updatedBank = res?.bank_account || res?.data?.bank_account;
      if (updatedBank) {
        const bName = updatedBank.bank_name || agencyBankName;
        const bHolder = updatedBank.account_holder || agencyRibHolder;
        const bRib = updatedBank.rib || agencyRib;
        setAgencyBankName(bName);
        setAgencyRibHolder(bHolder);
        setAgencyRib(bRib);
        setAutoSettings((prev) => ({
          ...(prev || {}),
          bank_name: bName,
          account_holder: bHolder,
          rib: bRib,
        }));
      } else if (res?.rib) {
        setAgencyRib(res.rib);
        setAutoSettings((prev) => ({
          ...(prev || {}),
          rib: res.rib,
        }));
      }
    } catch (err) {
      console.error('Save bank account error', err);
      const errMsg = err?.response?.data?.message || err?.message || "Erreur lors de l'enregistrement du compte bancaire.";
      showToast(errMsg, 'error');
    } finally {
      setIsSavingRib(false);
    }
  };

  const handleSaveSettings = async (e) => {
    await handleSaveAgencySettings(e);
  };

  const handleOpenAddDriver = () => {
    setNewDriverData({
      client_name: '',
      client_phone: '+212 6 ',
      client_email: '',
      cin_passport: '',
      nationality: 'Marocaine',
      preferred_car: vehicles.length > 0 ? vehicles[0].title : 'Dacia Duster 4x4',
      segment: 'verified',
      vip: false,
      notes: 'Conducteur vérifié Tiki Guard'
    });
    setIsAddDriverOpen(true);
  };

  const handleAddCrmDriver = handleOpenAddDriver;

  const handleSubmitAddDriver = async (e) => {
    e.preventDefault();
    if (!newDriverData.client_name || !newDriverData.client_phone) {
      showToast('Veuillez renseigner le nom et le téléphone du conducteur.', 'error');
      return;
    }
    try {
      await dashboardApi.createFleetCrmDriver(newDriverData);
      showToast('Conducteur ' + newDriverData.client_name + ' enregistré avec succès !');
      setIsAddDriverOpen(false);
      await fetchCrmData();
    } catch (err) {
      console.error('Save driver error:', err);
      showToast(err?.response?.data?.message || "Erreur lors de l'enregistrement du conducteur.", 'error');
    }
  };

  const handleOpenAddRadar = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const formattedNow = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes());
    const randNum = Math.floor(100000 + Math.random() * 900000);
    const randContract = 'BK-CAR-' + Math.floor(700 + Math.random() * 200);

    setNewRadarData({
      ticket_number: 'PV-NARSA-' + randNum,
      flash_datetime: formattedNow,
      location: 'Autoroute A1 (Casa → Rabat PK 42) · 138 km/h',
      amount: 300,
      vehicle_title: vehicles.length > 0 ? vehicles[0].title : 'Renault Clio 5',
      registration_plate: vehicles.length > 0 ? vehicles[0].plate : '73412-A-26',
      driver_name: crmDrivers.length > 0 ? crmDrivers[0].client_name : 'Sarah Benjelloun',
      driver_phone: crmDrivers.length > 0 ? crmDrivers[0].client_phone : '+212 6 70 89 12 34',
      contract_ref: randContract,
      notes: 'Excès de vitesse relevé par radar fixe NARSA'
    });
    setIsAddRadarOpen(true);
  };

  const handleSubmitAddRadar = async (e) => {
    e.preventDefault();
    if (!newRadarData.ticket_number || !newRadarData.driver_name) {
      showToast('Veuillez renseigner le N° de PV et le conducteur.', 'error');
      return;
    }
    try {
      await dashboardApi.createFleetCrmRadar(newRadarData);
      showToast('PV ' + newRadarData.ticket_number + ' enregistré avec succès !');
      setIsAddRadarOpen(false);
      await fetchCrmData();
    } catch (err) {
      console.error('Save radar error:', err);
      showToast(err?.response?.data?.message || "Erreur lors de l'enregistrement du PV.", 'error');
    }
  };

  const handleImputeRadar = async (ticketId) => {
    if (!window.confirm("Confirmez-vous l'imputation de cette amende NARSA au conducteur ? Le montant sera prélevé de la caution CMI.")) {
      return;
    }
    try {
      setImputingRadarId(ticketId);
      const res = await dashboardApi.imputeFleetCrmRadar(ticketId);
      showToast(res?.message || "PV NARSA imputé et réglé avec succès sur la caution CMI !");
      await fetchCrmData();
    } catch (err) {
      console.error('Impute radar error:', err);
      showToast(err?.response?.data?.message || "Erreur lors de l'imputation du PV.", 'error');
    } finally {
      setImputingRadarId(null);
    }
  };

  const handleViewRadarReceipt = (ticketId) => {
    const url = dashboardApi.getFleetCrmRadarReceiptUrl(ticketId);
    window.open(url, '_blank');
  };

  const handleOpenDriver360 = async (driverId) => {
    try {
      setLoadingDriver360(true);
      const res = await dashboardApi.getFleetCrmDriverProfile(driverId);
      if (res?.driver) {
        setDriver360ModalData(res);
      } else {
        const found = crmDrivers.find(d => d.id === driverId);
        setDriver360ModalData({ driver: found, rentals: [], tickets: [], summary: {} });
      }
    } catch (err) {
      console.error('Fetch driver 360 error:', err);
      const found = crmDrivers.find(d => d.id === driverId);
      if (found) {
        setDriver360ModalData({ driver: found, rentals: [], tickets: [], summary: {} });
      } else {
        showToast("Impossible de charger la fiche 360°", "error");
      }
    } finally {
      setLoadingDriver360(false);
    }
  };

  const handleOpenCmiDetails = async (contractRef) => {
    try {
      setLoadingCmiDetail(true);
      const res = await dashboardApi.getFleetCrmDepositDetails(contractRef);
      if (res?.deposit) {
        setCmiDetailModalData(res.deposit);
      } else {
        const found = crmDeposits.find(d => d.contract_ref === contractRef);
        setCmiDetailModalData(found || { contract_ref: contractRef });
      }
    } catch (err) {
      console.error('Fetch CMI detail error:', err);
      const found = crmDeposits.find(d => d.contract_ref === contractRef);
      setCmiDetailModalData(found || { contract_ref: contractRef });
    } finally {
      setLoadingCmiDetail(false);
    }
  };

  const handleViewReleaseCert = (contractRef) => {
    const url = dashboardApi.getFleetCrmReleaseCertUrl(contractRef);
    window.open(url, '_blank');
  };

  const handleExportCrmCSV = () => {
    const url = dashboardApi.getFleetCrmExportCsvUrl();
    window.open(url, '_blank');
    showToast("Export CSV des conducteurs & cautions en cours de téléchargement...");
  };

  const filteredVehicles = vehicles.filter((v) => {
    if (vehicleCategoryFilter !== 'all' && !(v.category || '').toLowerCase().includes(vehicleCategoryFilter.toLowerCase())) return false;
    if (vehicleStatusFilter !== 'all') {
      const st = (v.status || '').toLowerCase();
      const f = vehicleStatusFilter.toLowerCase();
      if (f === 'attente') {
        if (!st.includes('attente') && st !== 'pending') return false;
      } else if (f === 'revision') {
        if (!st.includes('entretien') && !st.includes('révision') && !st.includes('revision')) return false;
      } else if (st !== f && !st.includes(f)) {
        return false;
      }
    }
    if (vehicleSearch.trim()) {
      const q = vehicleSearch.toLowerCase();
      const model = (v.model || '').toLowerCase();
      const plate = (v.plate || '').toLowerCase();
      const cat = (v.category || '').toLowerCase();
      if (!model.includes(q) && !plate.includes(q) && !cat.includes(q)) return false;
    }
    return true;
  });

  const filteredBookings = bookings.filter((b) => {
    if (bookingStatusFilter !== 'all') {
      const bStatus = (b.status || '').toLowerCase();
      if (bookingStatusFilter === 'attente' && bStatus !== 'pending_host' && bStatus !== 'pending') return false;
      if (bookingStatusFilter === 'confirme' && bStatus !== 'confirmed') return false;
      if (bookingStatusFilter === 'location' && bStatus !== 'in_progress' && bStatus !== 'location') return false;
      if (bookingStatusFilter === 'restitue' && bStatus !== 'completed' && bStatus !== 'restitue') return false;
      if (bookingStatusFilter === 'annule' && bStatus !== 'cancelled' && bStatus !== 'rejected') return false;
    }
    if (bookingSearch.trim()) {
      const q = bookingSearch.toLowerCase();
      const ref = (b.reference || '').toLowerCase();
      const driver = (b.driver || '').toLowerCase();
      const model = (b.model || '').toLowerCase();
      if (!ref.includes(q) && !driver.includes(q) && !model.includes(q)) return false;
    }
    return true;
  });

  const filteredCrmDrivers = (crmDrivers || []).filter((c) => {
    const s = crmSearch.trim().toLowerCase();
    const matchSearch =
      !s ||
      (c.client_name && c.client_name.toLowerCase().includes(s)) ||
      (c.client_phone && c.client_phone.includes(s)) ||
      (c.cin_passport && c.cin_passport.toLowerCase().includes(s)) ||
      (c.preferred_car && c.preferred_car.toLowerCase().includes(s));

    let matchSegment = true;
    if (crmSegmentFilter === 'vip') matchSegment = Boolean(c.vip || c.segment === 'vip');
    else if (crmSegmentFilter === 'verified') matchSegment = c.segment === 'verified';
    else if (crmSegmentFilter === 'ticket') matchSegment = c.segment === 'ticket' || (c.notes && c.notes.toLowerCase().includes('radar'));
    else if (crmSegmentFilter === 'blacklist') matchSegment = c.segment === 'blacklist';

    return matchSearch && matchSegment;
  });

  const handleSendDriverMessage = () => {
    showToast('Message transmis au conducteur par notification instantanée');
  };

  const handlePrevCalMonth = () => {
    const iso = getIsoMonth(calMonth);
    let [y, m] = iso.split('-').map(Number);
    m -= 1;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
    const newIso = `${y}-${String(m).padStart(2, '0')}`;
    const newTitle = formatMonthTitle(newIso);
    setCalMonth(newTitle);
  };

  const handleNextCalMonth = () => {
    const iso = getIsoMonth(calMonth);
    let [y, m] = iso.split('-').map(Number);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    const newIso = `${y}-${String(m).padStart(2, '0')}`;
    const newTitle = formatMonthTitle(newIso);
    setCalMonth(newTitle);
  };

  const handleToggleHub = async (hubKey, checked) => {
    const updatedHubs = {
      ...allowedHubs,
      [hubKey]: checked,
    };
    setAllowedHubs(updatedHubs);
    try {
      const carId = getSelectedCarId(selectedVehicleForCal);
      await dashboardApi.saveAutoHubs({
        car_id: carId,
        hubs: updatedHubs,
      });
      showToast('Hubs de prise en charge et restitution mis à jour en base MySQL !');
    } catch (err) {
      console.error('Error saving hubs:', err);
      showToast('Erreur lors de la mise à jour des hubs', 'error');
    }
  };

  const handleDayClick = (d) => {
    const dStr = d.date || `2026-11-${String(d.day).padStart(2, '0')}`;
    setMaintStart(dStr);
    try {
      const nextDate = new Date(dStr);
      nextDate.setDate(nextDate.getDate() + 2);
      setMaintEnd(nextDate.toISOString().slice(0, 10));
    } catch {
      setMaintEnd(dStr);
    }
    if (d.status === 'maintenance') {
      showToast(`Jour ${d.day} est en entretien : ${d.reason || 'Maintenance'}.`);
    } else if (d.status === 'rented') {
      showToast(`Jour ${d.day} : Contrat actif (${d.client || 'Client'}, ${d.reference || ''}).`);
    } else {
      showToast(`Jour ${d.day} sélectionné : dates pré-remplies pour ${selectedVehicleForCal}.`);
    }
  };

  const ownerDisplayName = user?.name || autoSettings?.agency_name || 'Loueur Auto';
  const tabTitles = {
    overview: {
      title: `Bonjour, ${ownerDisplayName}`,
      sub: 'Créer et gérer des annonces de véhicules, disponibilités, tarifs, conditions, documents, remises de clés et réservations.'
    },
    vehicles: {
      title: 'Gestion de Flotte & Véhicules',
      sub: 'Créer et gérer des annonces de véhicules, disponibilités, tarifs, conditions, documents, remises de clés et réservations.'
    },
    availability: {
      title: 'Calendrier & Disponibilités Flotte',
      sub: 'Créer et gérer des annonces de véhicules, disponibilités, tarifs, conditions, documents, remises de clés et réservations.'
    },
    pricing: {
      title: 'Tarifs, Cautions & Franchises',
      sub: 'Tarification par catégorie, caution bancaire CMI, remises longue durée et suppléments.'
    },
    conditions: {
      title: 'Conditions de Location & Contrats',
      sub: 'Critères d\'éligibilité des conducteurs, politique de carburant et garanties contractuelles.'
    },
    documents: {
      title: 'Documents Réglementaires & Cartes Grises',
      sub: 'Suivez la validité des cartes grises, assurances de la flotte et permis de conduire des clients.'
    },
    handovers: {
      title: 'Remises de Clés & États des Lieux',
      sub: 'Inspection départ & retour : kilométrage, jauge carburant, carrosserie et signature client.'
    },
    bookings: {
      title: 'Réservations & Contrats de Location',
      sub: 'Suivi des réservations confirmées, montants encaissés et cautions sous séquestre CMI.'
    },
    messages: {
      title: 'Messagerie Conducteurs',
      sub: 'Coordonnez l\'atterrissage des vols et la remise des clés en direct avec vos clients.'
    },
    settings: {
      title: 'Paramètres de l\'Agence de Location',
      sub: 'Coordonnées de l\'agence, agrément ministériel et compte bancaire pour les versements.'
    },
    crm: {
      title: 'Mini CRM Conducteurs & PV Radars NARSA',
      sub: 'Fichier conducteurs, gestion des amendes radars NARSA et déblocage des cautions CMI.'
    }
  };

  return (
    <div className="page-view active min-h-screen bg-[#f8fafc] w-full" id="view-car-dashboard">
      <div className="w-full py-6 dash-page-container" style={{ paddingLeft: '32px', paddingRight: '32px', paddingTop: '36px' }}>
        
        <div className="dash-split-layout" style={{ paddingTop: '16px' }}>
          
          {/* Colonne Gauche : Sidebar Navigation Loueur Auto (11 liens) */}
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
                className={`dash-side-link ${activeTab === 'vehicles' ? 'active' : ''}`}
                onClick={() => setActiveTab('vehicles')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 17h14v-5l-2-6H7L5 12v5z" />
                  <circle cx="7.5" cy="17.5" r="2.5" />
                  <circle cx="16.5" cy="17.5" r="2.5" />
                </svg>
                <span>Mes véhicules</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'availability' ? 'active' : ''}`}
                onClick={() => setActiveTab('availability')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>Disponibilités</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'pricing' ? 'active' : ''}`}
                onClick={() => setActiveTab('pricing')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="1" x2="12" y2="23" />
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                <span>Tarifs & Caution</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'conditions' ? 'active' : ''}`}
                onClick={() => setActiveTab('conditions')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
                <span>Conditions</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'documents' ? 'active' : ''}`}
                onClick={() => setActiveTab('documents')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                <span>Documents</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'handovers' ? 'active' : ''}`}
                onClick={() => setActiveTab('handovers')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="7.5" cy="15.5" r="4.5" />
                  <path d="M10.5 12.5L21 2l2 2-2 2-2-2-2 2-2-2-4.5 4.5" />
                </svg>
                <span>Remises de clés</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'bookings' ? 'active' : ''}`}
                onClick={() => setActiveTab('bookings')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <polyline points="17 11 19 13 23 9" />
                </svg>
                <span>Réservations</span>
                {bookings.filter(b => b.status === 'pending_host' || b.status === 'pending' || b.status === 'attente').length > 0 && (
                  <span className="badge-count-pill" style={{ marginLeft: 'auto', background: '#f59e0b', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '10px' }}>
                    {bookings.filter(b => b.status === 'pending_host' || b.status === 'pending' || b.status === 'attente').length}
                  </span>
                )}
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
                className={`dash-side-link ${activeTab === 'settings' ? 'active' : ''}`}
                onClick={() => setActiveTab('settings')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>Paramètres</span>
              </button>

              <button
                type="button"
                className={`dash-side-link ${activeTab === 'crm' ? 'active' : ''}`}
                onClick={() => setActiveTab('crm')}
              >
                <svg className="side-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Mini CRM Clients</span>
              </button>
            </nav>
          </aside>

          {/* Colonne Droite : Contenu Principal des Onglets */}
          <main className="dash-main-content min-w-0 flex-1 overflow-x-hidden">
            
            {/* En-tête Loueur Automobile */}
            <div
              className="dash-main-header"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#e0f2fe', color: '#0284c7', fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', border: '1px solid #bae6fd' }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                    Loueur Automobile Agréé
                  </span>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {ownerDisplayName} · {vehicles.length} véhicule{vehicles.length > 1 ? 's' : ''} en flotte
                  </span>
                </div>
                <h1 className="dash-greeting-title" id="carGreetingTitle">
                  {tabTitles[activeTab]?.title || `Bonjour, ${ownerDisplayName}`}
                </h1>
                <p className="dash-greeting-sub" id="carGreetingSub">
                  {tabTitles[activeTab]?.sub || 'Créer et gérer des annonces de véhicules, disponibilités, tarifs, conditions, documents, remises de clés et réservations.'}
                </p>
              </div>
              <button
                type="button"
                id="btnQuickAddVehicle"
                onClick={() => {
                  setPlatePart1('');
                  setPlatePart2('');
                  setPlatePart3('');
                  setPlateError('');
                  setNewCarPlate('');
                  setIsAddVehicleOpen(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 24px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  color: '#ffffff',
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 6px 18px rgba(2, 132, 199, 0.25)',
                  whiteSpace: 'nowrap',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Ajouter un véhicule</span>
              </button>
            </div>

            {/* ================= ONGLET 1 : VUE D'ENSEMBLE ================= */}
            {activeTab === 'overview' && (
              <div className="dash-tab-pane active" id="car-pane-overview">
                
                {/* 4 Cartes KPIs Loueur Auto */}
                <div className="dash-kpi-row-4">
                  <div className="dash-overview-card">
                    <div className="dash-card-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                        <path d="M5 17h14v-5l-2-6H7L5 12v5z"></path>
                        <circle cx="7.5" cy="17.5" r="2.5"></circle>
                        <circle cx="16.5" cy="17.5" r="2.5"></circle>
                      </svg>
                    </div>
                    {loading || !dbStats ? (
                      <div className="animate-pulse" style={{ width: '100%' }}>
                        <div style={{ height: '22px', background: '#e2e8f0', borderRadius: '6px', width: '65%', margin: '4px 0 6px' }} />
                        <div style={{ height: '14px', background: '#f1f5f9', borderRadius: '4px', width: '85%' }} />
                      </div>
                    ) : (
                      <>
                        <div className="dash-card-val" id="carKpiFleet">{vehicles.length} véhicules</div>
                        <div className="dash-card-lbl">{dbStats?.rented_vehicles ?? 0} en location · {dbStats?.utilization_rate || "0%"} rotation</div>
                      </>
                    )}
                  </div>

                  <div className="dash-overview-card">
                    <div className="dash-card-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                        <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                        <path d="M4 6v12c0 1.1.9 2 2 2h14v-4"></path>
                        <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"></path>
                      </svg>
                    </div>
                    {loading || !dbStats ? (
                      <div className="animate-pulse" style={{ width: '100%' }}>
                        <div style={{ height: '22px', background: '#e2e8f0', borderRadius: '6px', width: '65%', margin: '4px 0 6px' }} />
                        <div style={{ height: '14px', background: '#f1f5f9', borderRadius: '4px', width: '85%' }} />
                      </div>
                    ) : (
                      <>
                        <div className="dash-card-val" id="carKpiRevenue">{dbStats?.total_revenue || "0 MAD"}</div>
                        <div className="dash-card-lbl">Revenus nets ({dbStats?.net_fleet || "0 MAD"})</div>
                      </>
                    )}
                  </div>

                  <div className="dash-overview-card">
                    <div className="dash-card-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                        <circle cx="7.5" cy="15.5" r="4.5"></circle>
                        <path d="M10.5 12.5L21 2l2 2-2 2-2-2-2 2-2-2-4.5 4.5"></path>
                      </svg>
                    </div>
                    {loading || !dbStats ? (
                      <div className="animate-pulse" style={{ width: '100%' }}>
                        <div style={{ height: '22px', background: '#e2e8f0', borderRadius: '6px', width: '65%', margin: '4px 0 6px' }} />
                        <div style={{ height: '14px', background: '#f1f5f9', borderRadius: '4px', width: '85%' }} />
                      </div>
                    ) : (
                      <>
                        <div className="dash-card-val" id="carKpiHandovers">{handovers.length} opérations</div>
                        <div className="dash-card-lbl">{handovers.filter(h => String(h.type || '').toLowerCase().includes('départ') || String(h.type || '').toLowerCase().includes('depart')).length} départs & {handovers.filter(h => String(h.type || '').toLowerCase().includes('retour')).length} retours</div>
                      </>
                    )}
                  </div>

                  <div className="dash-overview-card">
                    <div className="dash-card-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                      </svg>
                    </div>
                    {loading || !dbStats ? (
                      <div className="animate-pulse" style={{ width: '100%' }}>
                        <div style={{ height: '22px', background: '#e2e8f0', borderRadius: '6px', width: '65%', margin: '4px 0 6px' }} />
                        <div style={{ height: '14px', background: '#f1f5f9', borderRadius: '4px', width: '85%' }} />
                      </div>
                    ) : (
                      <>
                        <div className="dash-card-val" id="carKpiDeposits">{dbStats?.cautions_total || "0 MAD"}</div>
                        <div className="dash-card-lbl">Cautions sous séquestre CMI</div>
                      </>
                    )}
                  </div>
                </div>

                {/* Grille Inférieure : Graphique + Remises de clés du jour */}
                <div className="dash-overview-grid-bottom">
                  
                  {/* Carte Graphique : Revenus Locations des 6 derniers mois */}
                  <div className="dash-chart-box">
                    <h3 className="dash-box-title">Locations des 6 derniers mois (MAD)</h3>
                    
                    <div className="dash-barchart-container">
                      {loading || !dbStats ? (
                        <div className="barchart-bars-row animate-pulse">
                          {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={`skel-bar-${i}`} className="barchart-col" style={{ alignItems: 'center' }}>
                              <div style={{ height: '12px', width: '32px', background: '#cbd5e1', borderRadius: '4px', marginBottom: '8px' }} />
                              <div className="barchart-bar-track" style={{ height: '140px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                                <div style={{ width: '28px', height: `${30 + i * 16}px`, background: '#e2e8f0', borderRadius: '6px' }} />
                              </div>
                              <div style={{ height: '12px', width: '28px', background: '#e2e8f0', borderRadius: '4px', marginTop: '8px' }} />
                            </div>
                          ))}
                        </div>
                      ) : (
                      <div className="barchart-bars-row">
                        {(Array.isArray(dbStats?.monthly_revenue)
                          ? dbStats.monthly_revenue
                          : (dbStats?.monthly_revenue && typeof dbStats.monthly_revenue === 'object')
                          ? Object.values(dbStats.monthly_revenue)
                          : []
                        ).map((bar, bIdx) => {
                          const mName = bar.month || bar.label || '';
                          const isNov = Boolean(bar.current || mName.toLowerCase().includes('nov'));
                          const barHeight = bar.height ? (typeof bar.height === 'number' ? `${bar.height}px` : bar.height) : (bar.amount ? `${Math.min(140, Math.max(35, Math.round((bar.amount / 160000) * 140)))}px` : '70px');
                          const valLabel = bar.display !== undefined ? String(bar.display) : (bar.amount ? Number(bar.amount).toLocaleString('fr-FR') : '0');
                          return (
                            <div key={bIdx} className="barchart-col">
                              {valLabel && (
                                <span className="barchart-top-val whitespace-nowrap text-[11px]" style={{ color: '#111827', fontWeight: isNov ? 800 : 700 }}>
                                  {valLabel}
                                </span>
                              )}
                              <div className="barchart-bar-track">
                                <div
                                  className={`barchart-bar-pill ${isNov ? 'tall' : 'base'}`}
                                  style={{ height: barHeight, background: '#0284c7' }}
                                  title={`${mName}: ${valLabel} MAD`}
                                ></div>
                              </div>
                              <span className="barchart-month-lbl whitespace-nowrap text-[11px]" style={{ fontWeight: isNov ? 800 : 600, color: isNov ? '#111827' : '#64748b' }}>
                                {mName.toLowerCase()}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      )}
                    </div>
                  </div>

                  {/* Carte Remises de Clés du jour */}
                  <div className="dash-table-card dash-activity-box">
                    <div className="dash-box-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 className="dash-box-title" style={{ margin: 0 }}>Remises de clés & Livraisons du jour</h3>
                      <button
                        type="button"
                        className="btn-dash-see-all"
                        onClick={() => setActiveTab('handovers')}
                        style={{ background: 'none', border: 'none', color: '#111827', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                      >
                        Voir tout
                      </button>
                    </div>

                    <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                      <table className="dash-recent-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "980px", borderCollapse: "collapse" }}>
                        <thead>
                          <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.78rem' }}>
                            <th style={{ padding: '8px 12px' }}>Heure</th>
                            <th style={{ padding: '8px 12px' }}>Véhicule</th>
                            <th style={{ padding: '8px 12px' }}>Client</th>
                            <th style={{ padding: '8px 12px' }}>Lieu de remise</th>
                            <th style={{ padding: '8px 12px' }}>Type</th>
                            <th style={{ padding: '8px 12px', textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loading ? (
                            [1, 2, 3].map((n) => (
                              <tr key={`skel-auto-hand-${n}`} className="animate-pulse" style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '50px' }} /></td>
                                <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '130px' }} /></td>
                                <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '100px' }} /></td>
                                <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '120px' }} /></td>
                                <td style={{ padding: '12px' }}><div style={{ height: '18px', background: '#e2e8f0', borderRadius: '12px', width: '65px' }} /></td>
                                <td style={{ padding: '12px', textAlign: 'right' }}><div style={{ height: '24px', background: '#e2e8f0', borderRadius: '6px', width: '85px', marginLeft: 'auto' }} /></td>
                              </tr>
                            ))
                          ) : handovers.length > 0 ? (
                            handovers.map((item, idx) => {
                              const vehTitle = item.vehicle_title || item.vehicle || item.car_name || item.model || 'Dacia Duster 4x4';
                              const vehDisplay = item.vehicle || `${vehTitle}${item.registration_plate ? ' · ' + item.registration_plate : ''}`;
                              const clientDisplay = item.client_name || item.client || item.traveler || 'Conducteur';
                              const timeDisplay = item.scheduled_time || item.time || '10h30';
                              const locDisplay = item.location || item.hub || 'Aéroport Marrakech-Ménara (RAK)';
                              const typeDisplay = item.inspection_type || item.type || 'Départ';
                              return (
                                <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td className="font-bold" style={{ padding: '12px', fontWeight: 700 }}>{timeDisplay}</td>
                                  <td className="font-bold" style={{ padding: '12px', fontWeight: 700 }}>{vehDisplay}</td>
                                  <td style={{ padding: '12px', color: '#334155' }}>
                                    <div>{clientDisplay}</div>
                                    {item.client_phone && <small style={{ color: '#64748b' }}>{item.client_phone}</small>}
                                  </td>
                                  <td style={{ padding: '12px', color: '#64748b' }}>{locDisplay}</td>
                                  <td style={{ padding: '12px' }}>
                                    <span className={`badge-status-pill ${item.badgeColor || (typeDisplay === 'Départ' ? 'green' : 'blue')}`}>
                                      {typeDisplay}
                                    </span>
                                  </td>
                                  <td style={{ padding: '12px', textAlign: 'right' }}>
                                    <button
                                      type="button"
                                      className="btn-table-cancel"
                                      onClick={() => handleOpenHandover(vehDisplay, clientDisplay, typeDisplay, item)}
                                      style={{ background: '#0284c7', color: '#fff', borderColor: '#0284c7', fontWeight: 700 }}
                                    >
                                      Inspection
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                                Aucune remise de clés prévue aujourd'hui en base MySQL.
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

            {/* ================= ONGLET 2 : MES VÉHICULES ================= */}
            {activeTab === 'vehicles' && (
              <div className="dash-tab-pane active" id="car-pane-vehicles">
          
          <div className="dash-toolbar-row">
            <div className="dash-toolbar-left">
              <input
                type="text"
                className="dash-search-input"
                id="carSearchVehicles"
                placeholder="Rechercher marque, modèle, immatriculation..."
                value={vehicleSearch ?? ''}
                onChange={(e) => setVehicleSearch(e.target.value)}
              />
              <select
                className="dash-status-select"
                id="carFilterCategory"
                value={vehicleCategoryFilter}
                onChange={(e) => setVehicleCategoryFilter(e.target.value)}
              >
                <option value="all">Toutes les catégories</option>
                <option value="SUV">SUV & 4x4</option>
                <option value="Berline">Berlines & Routières</option>
                <option value="Citadine">Citadines économiques</option>
                <option value="Luxe">Luxe & Prestige</option>
              </select>
              <select
                className="dash-status-select"
                id="carFilterStatus"
                value={vehicleStatusFilter}
                onChange={(e) => setVehicleStatusFilter(e.target.value)}
              >
                <option value="all">Tous les statuts</option>
                <option value="disponible">Disponible</option>
                <option value="attente">En attente Admin</option>
                <option value="location">En location</option>
                <option value="revision">En révision</option>
              </select>
            </div>
            <div className="dash-toolbar-right">
              <button className="btn-dash-export" onClick={() => handleExportFleetCSV()}>Exporter CSV</button>
              <button
                className="btn-dash-add-primary"
                onClick={() => {
                  setPlatePart1('');
                  setPlatePart2('');
                  setPlatePart3('');
                  setPlateError('');
                  setNewCarPlate('');
                  setIsAddVehicleOpen(true);
                }}
                style={{ background: '#0284c7' }}
              >
                + Ajouter un véhicule
              </button>
            </div>
          </div>

          <div className="dash-table-card overflow-hidden">
            <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table className="dash-table w-full min-w-max border-collapse text-left" id="tableCarVehicles" style={{ width: "100%", minWidth: "1080px", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>Véhicule</th>
                    <th>Catégorie</th>
                    <th>Boîte / Carburant</th>
                    <th>Tarif / jour (MAD)</th>
                    <th>Caution CMI</th>
                    <th>Compteur</th>
                    <th>Disponibilité</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [1, 2, 3].map((n) => (
                      <tr key={`skel-auto-veh-${n}`} className="animate-pulse">
                        <td style={{ padding: "12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <div style={{ width: "54px", height: "38px", background: "#e2e8f0", borderRadius: "8px" }} />
                            <div>
                              <div style={{ width: "120px", height: "14px", background: "#e2e8f0", borderRadius: "4px", marginBottom: "6px" }} />
                              <div style={{ width: "70px", height: "10px", background: "#e2e8f0", borderRadius: "4px" }} />
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "80px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "100px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "60px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "80px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "70px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "20px", background: "#e2e8f0", borderRadius: "12px", width: "80px" }} /></td>
                        <td style={{ padding: "12px", textAlign: "right" }}><div style={{ height: "26px", background: "#e2e8f0", borderRadius: "6px", width: "160px", marginLeft: "auto" }} /></td>
                      </tr>
                    ))
                  ) : filteredVehicles && filteredVehicles.length > 0 ? (
                    filteredVehicles.map((v) => (
                      <tr key={v.id || v.raw_id} data-status={v.status} data-cat={v.category} data-name={v.model}>
                        <td className="font-bold">
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <img
                              src={getCarMainImage(v)}
                              alt={v.model}
                              style={{ width: "54px", height: "38px", borderRadius: "8px", objectFit: "cover", border: "1px solid #e2e8f0" }}
                              onError={handleCarImageError}
                            />
                            <div>
                              <div>{v.model}</div>
                              <small style={{ color: "var(--gray-500)", fontWeight: "normal" }}>{v.plate} · Maroc</small>
                            </div>
                          </div>
                        </td>
                        <td>{v.category || "SUV & 4x4"}</td>
                        <td>{v.transmission || "Automatique"} · {v.fuel || "Diesel"}</td>
                        <td className="font-bold">{v.pricePerDay || 450}</td>
                        <td>{Number(v.deposit || 5000).toLocaleString()} MAD</td>
                        <td>{v.mileageIncluded || "250 km / j"}</td>
                        <td>
                          {(() => {
                            const stLow = (v.status || 'En attente de validation').toLowerCase();
                            const isPending = stLow.includes('attente') || stLow === 'pending';
                            const isRejected = stLow.includes('rejet') || stLow === 'rejected';
                            const pillCls = isRejected ? 'red' : (isPending ? 'orange' : (v.status === 'Disponible' ? 'green' : (v.status === 'En location' ? 'blue' : 'orange')));
                            return (
                              <span className={`badge-status-pill ${pillCls}`}>
                                {v.status || 'En attente de validation'}
                              </span>
                            );
                          })()}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          {((v.status || '').toLowerCase().includes('attente') || (v.status || '').toLowerCase() === 'pending' || (v.status || '').toLowerCase().includes('rejet')) ? (
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                color: (v.status || '').toLowerCase().includes('rejet') ? '#dc2626' : '#d97706',
                                marginRight: '8px',
                              }}
                              title="Validation requise par l'administration Tiki.ma"
                            >
                              {(v.status || '').toLowerCase().includes('rejet') ? '✕ Refusé Admin' : '⏳ Validation Admin'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn-table-cancel"
                              onClick={() => handleToggleCarStatus(v.id || v.raw_id)}
                              style={{
                                color: v.status === "Disponible" ? "#d97706" : "#059669",
                                borderColor: v.status === "Disponible" ? "#fde68a" : "#a7f3d0",
                                background: v.status === "Disponible" ? "#fffbeb" : "#ecfdf5",
                                fontWeight: 600,
                                marginRight: "4px"
                              }}
                              title={v.status === "Disponible" ? "Immobiliser pour révision" : "Rendre disponible"}
                            >
                              {v.status === "Disponible" ? "⏸ Révision" : "▶ Dispo"}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-table-cancel"
                            onClick={() => handleEditVehicle(v)}
                            style={{ marginRight: "4px" }}
                            title="Modifier le tarif et titre"
                          >
                            ✏️ Éditer
                          </button>
                          <button
                            type="button"
                            className="btn-table-cancel"
                            onClick={() => handleDeleteVehicle(v)}
                            style={{ color: "#dc2626", borderColor: "#fecaca", background: "#fef2f2", marginRight: "4px" }}
                            title="Supprimer le véhicule de la base"
                          >
                            🗑
                          </button>
                          <button className="btn-table-cancel" onClick={() => { setActiveTab("availability"); setSelectedVehicleForCal(v.model); }}>Dispo</button>
                          <button className="btn-table-cancel" onClick={() => { setActiveTab("pricing"); setSelectedVehicleForPricing(v.model); }}>Tarifs</button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                        Aucun véhicule trouvé en base MySQL.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
            )}

            {/* ================= ONGLET 3 : DISPONIBILITÉS ================= */}
            {activeTab === 'availability' && (
              <div className="dash-tab-pane active" id="car-pane-availability">
                
                {/* Barre d'outils Véhicule & Légendes */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--gray-500)', display: 'block', marginBottom: '5px' }}>
                        Sélectionnez le véhicule :
                      </label>
                      <select
                        className="dash-status-select"
                        id="carAvailSelect"
                        value={selectedVehicleForCal}
                        onChange={(e) => setSelectedVehicleForCal(e.target.value)}
                        style={{
                          minWidth: '270px',
                          fontWeight: '700',
                          padding: '7px 14px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          fontSize: '0.85rem',
                          color: '#0f172a',
                        }}
                      >
                        {vehicles.length > 0 ? (
                          vehicles.map((v) => (
                            <option key={v.id || v.raw_id} value={v.model || v.title}>
                              {v.model || v.title} ({v.plate || 'Maroc'})
                            </option>
                          ))
                        ) : (
                          <>
                            <option value="Dacia Duster 4x4">Dacia Duster 4x4 (28412-A-26)</option>
                            <option value="Toyota Land Cruiser 300">Toyota Land Cruiser 300 (40129-A-26)</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginTop: '18px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', fontWeight: 500 }}>
                        <span style={{ width: '11px', height: '11px', borderRadius: '50%', background: '#bbf7d0', border: '1.5px solid #22c55e' }}></span>
                        Disponible à la location
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', fontWeight: 500 }}>
                        <span style={{ width: '11px', height: '11px', borderRadius: '50%', background: '#d1d5db', border: '1.5px solid #0284c7' }}></span>
                        Contrat actif en cours
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', fontWeight: 500 }}>
                        <span style={{ width: '11px', height: '11px', borderRadius: '50%', background: '#fed7aa', border: '1.5px solid #f97316' }}></span>
                        Immobilisé (Révision / Vidange)
                      </span>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleBlockMaintenance()}
                      style={{
                        padding: '8px 18px',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        fontWeight: '600',
                        fontSize: '0.85rem',
                        color: '#0f172a',
                        cursor: 'pointer',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseOver={(e) => e.currentTarget.style.borderColor = '#94a3b8'}
                      onMouseOut={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
                    >
                      Immobiliser pour révision
                    </button>
                  </div>
                </div>

                {/* Calendrier Mensuel Flotte Automobile */}
                <div
                  className="host-calendar-wrapper"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '14px',
                    padding: '24px',
                    boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
                  }}
                >
                  <div
                    className="host-cal-header"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '20px',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button
                        type="button"
                        onClick={() => handlePrevCalMonth()}
                        style={{
                          padding: '6px 14px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '0.82rem',
                          fontWeight: '600',
                          color: '#334155',
                          cursor: 'pointer',
                        }}
                      >
                        &lt; Mois précédent
                      </button>
                      <h3
                        style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: '0' }}
                        id="carCalMonthTitle"
                      >
                        {calMonth}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleNextCalMonth()}
                        style={{
                          padding: '6px 14px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '0.82rem',
                          fontWeight: '600',
                          color: '#334155',
                          cursor: 'pointer',
                        }}
                      >
                        Mois suivant &gt;
                      </button>
                    </div>

                    <div
                      style={{ fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}
                      id="carCalStatsText"
                    >
                      {calendarStatsText || "24% d'utilisation de la flotte ce mois-ci · 22 jours loués · 3 entretiens planifiés"}
                    </div>
                  </div>

                  {/* Noms des jours de la semaine */}
                  <div
                    className="host-cal-weekdays"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: '10px',
                      textAlign: 'center',
                      fontWeight: '700',
                      fontSize: '0.75rem',
                      color: '#64748b',
                      marginBottom: '10px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}
                  >
                    <div>LUN</div><div>MAR</div><div>MER</div><div>JEU</div><div>VEN</div><div>SAM</div><div>DIM</div>
                  </div>

                  {/* Grille des jours (7 colonnes) */}
                  <div
                    className="host-cal-grid"
                    id="carCalGridDays"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: '10px',
                    }}
                  >
                    {(calendarDays.length > 0 ? calendarDays : [...Array(30)].map((_, i) => {
                      const now = new Date();
                      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                      return {
                        day: i + 1,
                        date: `${ym}-${String(i + 1).padStart(2, '0')}`,
                        status: 'available',
                        status_label: 'Libre',
                        badge_text: 'Libre',
                        sub_text: `${vehicles.length}/${vehicles.length} disp.`,
                        bg: '#ffffff',
                        border: '#e2e8f0',
                        color: '#15803d',
                      };
                    })).map((d) => {
                      const dayNum = d.day;
                      const isMaint = d.status === 'maintenance' || (d.status_label || '').toLowerCase().includes('entretien');
                      const isRented = d.status === 'rented' || (d.status_label || '').toLowerCase().includes('loué') || (d.status_label || '').toLowerCase().includes('contrat');
                      
                      const cellBg = isMaint ? '#fff7ed' : isRented ? '#f3f4f6' : '#ffffff';
                      const cellBorder = isMaint ? '#fdba74' : isRented ? '#9ca3af' : '#e2e8f0';
                      const badgeText = d.badge_text || (isMaint ? 'Entretien' : isRented ? 'Loué' : 'Libre');
                      const badgeColor = isMaint ? '#ea580c' : isRented ? '#111827' : '#16a34a';
                      const statusTitle = d.status_label || (isMaint ? 'Entretien' : isRented ? 'Contrat actif' : 'Libre');
                      const subLabel = d.sub_text || (isMaint ? 'Immobilisé' : isRented ? '3/4 disp.' : '4/4 disp.');

                      return (
                        <div
                          key={d.date || dayNum}
                          style={{
                            padding: '10px 12px',
                            background: cellBg,
                            border: `1px solid ${cellBorder}`,
                            borderRadius: '8px',
                            minHeight: '84px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                          }}
                          onClick={() => handleDayClick(d)}
                          title={d.reason ? `Entretien : ${d.reason}` : d.client ? `Contrat : ${d.client} (${d.reference || ''})` : `Cliquer pour préremplir l'entretien du véhicule`}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>{dayNum}</span>
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: badgeColor }}>{badgeText}</span>
                          </div>

                          <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: isMaint ? '#c2410c' : isRented ? '#000000' : '#334155', lineHeight: 1.2 }}>
                              {statusTitle}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: isMaint ? '#ea580c' : '#64748b', fontWeight: 500, marginTop: '2px' }}>
                              {subLabel}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Points de livraison & Blocage mécanique (2 colonnes) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '24px' }}>
                  {/* Carte Hubs */}
                  <div
                    className="dash-table-card overflow-hidden"
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '22px 24px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    }}
                  >
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '6px', color: '#0f172a' }}>
                      Hubs de prise en charge et restitution autorisés
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '18px' }}>
                      Sélectionnez les aéroports et agences où vos clients peuvent récupérer ou déposer ce véhicule.
                    </p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: '#1e293b' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(allowedHubs.rak)}
                          onChange={(e) => handleToggleHub('rak', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                        />
                        <span><strong>Aéroport Marrakech Menara (RAK)</strong> — Terminal 1 & 2</span>
                      </label>
                      <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: '#1e293b' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(allowedHubs.cmn)}
                          onChange={(e) => handleToggleHub('cmn', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                        />
                        <span><strong>Aéroport Casablanca Mohammed V (CMN)</strong> — Terminal VIP</span>
                      </label>
                      <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: '#1e293b' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(allowedHubs.oncf)}
                          onChange={(e) => handleToggleHub('oncf', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                        />
                        <span><strong>Gare ONCF Marrakech</strong> — Guichet Dépose-minute</span>
                      </label>
                      <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: '#1e293b' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(allowedHubs.hotel)}
                          onChange={(e) => handleToggleHub('hotel', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                        />
                        <span><strong>Livraison Hôtel / Villa privée</strong> (Supplément 150 MAD)</span>
                      </label>
                    </div>
                  </div>

                  {/* Carte Blocage mécanique */}
                  <div
                    className="dash-table-card overflow-hidden"
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '22px 24px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    }}
                  >
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '6px', color: '#0f172a' }}>
                      Blocage rapide pour maintenance mécanique
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '18px' }}>
                      Immobilisez temporairement ce véhicule pour vidange, remplacement de pneus ou contrôle technique.
                    </p>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div>
                        <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                          Date début
                        </label>
                        <input
                          type="date"
                          id="carMaintStart"
                          value={maintStart ?? ''}
                          onChange={(e) => setMaintStart(e.target.value)}
                          style={{
                            width: '100%',
                            border: '1px solid #cbd5e1',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            fontSize: '0.85rem',
                            color: '#0f172a',
                            outline: 'none',
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                          Date fin
                        </label>
                        <input
                          type="date"
                          id="carMaintEnd"
                          value={maintEnd ?? ''}
                          onChange={(e) => setMaintEnd(e.target.value)}
                          style={{
                            width: '100%',
                            border: '1px solid #cbd5e1',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            fontSize: '0.85rem',
                            color: '#0f172a',
                            outline: 'none',
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ marginBottom: '14px' }}>
                      <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Motif de l'intervention
                      </label>
                      <input
                        type="text"
                        id="carMaintReason"
                        placeholder="Ex: Vidange 40 000 km + plaquettes de frein"
                        value={maintReason ?? ''}
                        onChange={(e) => setMaintReason(e.target.value)}
                        style={{
                          width: '100%',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '8px 12px',
                          fontSize: '0.85rem',
                          color: '#0f172a',
                          outline: 'none',
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className="btn-confirm-booking"
                      onClick={handleBlockMaintenance}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        fontSize: '0.88rem',
                        fontWeight: '700',
                        background: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#000000'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#111827'}
                    >
                      Bloquer les dates de ce véhicule
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* ================= ONGLET 4 : TARIFS & CAUTION ================= */}
            {activeTab === 'pricing' && (
              <div className="dash-tab-pane active" id="car-pane-pricing">
          
          <div className="dash-toolbar-row" style={{ marginBottom: '16px' }}>
            <div className="dash-toolbar-left" style={{ gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--gray-500)', display: 'block', marginBottom: '4px' }}>Sélectionnez le véhicule :</label>
                <select
                  className="dash-status-select"
                  id="carPricingSelect"
                  value={selectedVehicleForPricing}
                  onChange={(e) => {
                    const newCar = e.target.value;
                    setSelectedVehicleForPricing(newCar);
                    fetchPricingData(newCar);
                  }}
                  style={{ minWidth: '260px', fontWeight: '700' }}
                >
                  {vehicles.length > 0 ? (
                    vehicles.map((v) => (
                      <option key={v.id || v.raw_id} value={v.model || v.title}>
                        {v.model || v.title} ({v.plate || 'Maroc'})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Dacia Duster 4x4">Dacia Duster 4x4 (28412-A-26)</option>
                      <option value="Mercedes-Benz Classe S W223">Mercedes-Benz Classe S (19820-B-01)</option>
                      <option value="Toyota Land Cruiser 300">Toyota Land Cruiser 300 (40129-A-26)</option>
                    </>
                  )}
                </select>
              </div>
            </div>
            <div className="dash-toolbar-right">
              <button
                className="btn-dash-add-primary"
                onClick={handleSavePricing}
                disabled={pricingLoading}
                style={{
                  background: '#0284c7',
                  opacity: pricingLoading ? 0.7 : 1,
                  cursor: pricingLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {pricingLoading ? 'Enregistrement en cours...' : 'Enregistrer la grille tarifaire'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            
            {/*  Carte 1 : Tarif Journalier & Caution  */}
            <div className="dash-table-card overflow-hidden">
              <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a', marginBottom: '12px' }}>Tarif de base & Empreinte de Caution</h4>
              <p style={{ fontSize: '0.82rem', color: 'var(--gray-500)', marginBottom: '16px' }}>Fixez le prix par jour et le montant de l'empreinte bancaire CMI obligatoire.</p>
              
              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Tarif de location par jour (MAD)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    id="carInputPrice"
                    value={pricingDailyRate ?? 450}
                    onChange={(e) => setPricingDailyRate(e.target.value)}
                    min="150"
                    style={{ flex: '1', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '1.1rem', fontWeight: '800', color: '#111827' }}
                  />
                  <span style={{ fontWeight: '700', color: 'var(--gray-500)' }}>MAD / jour</span>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Caution / Franchise bancaire (MAD)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="number"
                    id="carInputDeposit"
                    value={pricingDeposit ?? 5000}
                    onChange={(e) => setPricingDeposit(e.target.value)}
                    min="2000"
                    step="500"
                    style={{ flex: '1', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '1rem', fontWeight: '700' }}
                  />
                  <span style={{ fontWeight: '700', color: 'var(--gray-500)' }}>MAD (CMI)</span>
                </div>
                <small style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: '2px', display: 'block' }}>Bloquée sans débit immédiat sur la carte du locataire via Tiki Guard.</small>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Régime de kilométrage</label>
                <select
                  id="carMileagePolicy"
                  value={pricingExtraKm}
                  onChange={(e) => setPricingExtraKm(e.target.value)}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                >
                  <option value="0">Kilométrage illimité inclus</option>
                  <option value="2.50">250 km / jour inclus (2.50 MAD / km sup.)</option>
                  <option value="3.00">350 km / jour inclus (3.00 MAD / km sup.)</option>
                </select>
              </div>
            </div>

            {/*  Carte 2 : Dégressivité & Options payantes  */}
            <div className="dash-table-card overflow-hidden">
              <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a', marginBottom: '12px' }}>Tarifs dégressifs & Suppléments</h4>
              <p style={{ fontSize: '0.82rem', color: 'var(--gray-500)', marginBottom: '16px' }}>Encouragez les locations de longue durée et proposez des équipements additionnels.</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div style={{ padding: '12px 10px', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'center', background: '#f8fafc' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)', display: 'block', marginBottom: '4px' }}>7 à 13 jours</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                    <span style={{ color: '#22c55e', fontSize: '1.05rem', fontWeight: 800 }}>-</span>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={pricingDiscount7 ?? 10}
                      onChange={(e) => setPricingDiscount7(e.target.value)}
                      style={{
                        width: '52px',
                        textAlign: 'center',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '2px 4px',
                        fontWeight: 800,
                        color: '#22c55e',
                        fontSize: '1rem',
                        background: '#ffffff',
                      }}
                    />
                    <span style={{ color: '#22c55e', fontSize: '1.05rem', fontWeight: 800 }}>%</span>
                  </div>
                </div>

                <div style={{ padding: '12px 10px', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'center', background: '#f8fafc' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)', display: 'block', marginBottom: '4px' }}>14 jours et +</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                    <span style={{ color: '#22c55e', fontSize: '1.05rem', fontWeight: 800 }}>-</span>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      value={pricingDiscount14 ?? 20}
                      onChange={(e) => setPricingDiscount14(e.target.value)}
                      style={{
                        width: '52px',
                        textAlign: 'center',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '2px 4px',
                        fontWeight: 800,
                        color: '#22c55e',
                        fontSize: '1rem',
                        background: '#ffffff',
                      }}
                    />
                    <span style={{ color: '#22c55e', fontSize: '1.05rem', fontWeight: 800 }}>%</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Option 1: Siège bébé ISOFIX */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  background: pricingExtras.baby_seat?.active ? '#ffffff' : '#f8fafc',
                  opacity: pricingExtras.baby_seat?.active ? 1 : 0.65,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(pricingExtras.baby_seat?.active)}
                      onChange={(e) => handleToggleExtra('baby_seat', e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                    />
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>Siège bébé ISOFIX</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Homologué sécurité routière</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="number"
                      min="0"
                      value={pricingExtras.baby_seat?.price ?? 50}
                      onChange={(e) => handleUpdateExtraPrice('baby_seat', e.target.value)}
                      style={{
                        width: '60px',
                        padding: '4px 6px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontWeight: 700,
                        color: '#111827',
                        textAlign: 'right',
                        fontSize: '0.88rem',
                      }}
                    />
                    <span style={{ fontWeight: '700', color: '#111827', fontSize: '0.85rem' }}>MAD / jour</span>
                  </div>
                </div>

                {/* Option 2: Conducteur additionnel */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  background: pricingExtras.extra_driver?.active ? '#ffffff' : '#f8fafc',
                  opacity: pricingExtras.extra_driver?.active ? 1 : 0.65,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(pricingExtras.extra_driver?.active)}
                      onChange={(e) => handleToggleExtra('extra_driver', e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                    />
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>Conducteur additionnel</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Permis vérifié requis</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="number"
                      min="0"
                      value={pricingExtras.extra_driver?.price ?? 100}
                      onChange={(e) => handleUpdateExtraPrice('extra_driver', e.target.value)}
                      style={{
                        width: '60px',
                        padding: '4px 6px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontWeight: 700,
                        color: '#111827',
                        textAlign: 'right',
                        fontSize: '0.88rem',
                      }}
                    />
                    <span style={{ fontWeight: '700', color: '#111827', fontSize: '0.85rem' }}>MAD / contrat</span>
                  </div>
                </div>

                {/* Option 3: Boîtier Wi-Fi 4G portable */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  background: pricingExtras.wifi_4g?.active ? '#ffffff' : '#f8fafc',
                  opacity: pricingExtras.wifi_4g?.active ? 1 : 0.65,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(pricingExtras.wifi_4g?.active)}
                      onChange={(e) => handleToggleExtra('wifi_4g', e.target.checked)}
                      style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                    />
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>Boîtier Wi-Fi 4G portable</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Internet illimité Maroc Telecom</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="number"
                      min="0"
                      value={pricingExtras.wifi_4g?.price ?? 50}
                      onChange={(e) => handleUpdateExtraPrice('wifi_4g', e.target.value)}
                      style={{
                        width: '60px',
                        padding: '4px 6px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        fontWeight: 700,
                        color: '#111827',
                        textAlign: 'right',
                        fontSize: '0.88rem',
                      }}
                    />
                    <span style={{ fontWeight: '700', color: '#111827', fontSize: '0.85rem' }}>MAD / jour</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>
            )}

            {/* ================= ONGLET 5 : CONDITIONS ================= */}
            {activeTab === 'conditions' && (
              <div className="dash-tab-pane active" id="car-pane-conditions">
          
          <div style={{ 'marginBottom': '20px' }}>
            <h2 style={{ 'fontSize': '1.35rem', 'fontWeight': '800', 'color': '#0f172a' }}>Conditions & Règles de Location</h2>
            <p style={{ 'fontSize': '0.85rem', 'color': 'var(--gray-500)' }}>Critères d'éligibilité des conducteurs, politique de carburant et garanties contractuelles.</p>
          </div>

          <div style={{ 'display': 'grid', 'gridTemplateColumns': '1fr 1fr', 'gap': '20px' }}>
            
            <div className="dash-table-card overflow-hidden">
              <h4 style={{ 'fontSize': '1rem', 'fontWeight': '700', 'color': '#0f172a', 'marginBottom': '14px' }}>Critères d'accès au volant</h4>
              
              <div style={{ 'display': 'flex', 'flexDirection': 'column', 'gap': '14px' }}>
                <div>
                  <label style={{ 'fontSize': '0.8rem', 'fontWeight': '700', 'color': 'var(--gray-700)', 'display': 'block', 'marginBottom': '4px' }}>Âge minimum du conducteur principal</label>
                  <select defaultValue="21" style={{ 'width': '100%', 'border': '1px solid #cbd5e1', 'borderRadius': '10px', 'padding': '10px', 'fontSize': '0.88rem' }}>
                    <option value="21">21 ans révolus (Catégorie Économique & Compacte)</option>
                    <option value="23">23 ans révolus</option>
                    <option value="25">25 ans révolus (SUV & Prestige)</option>
                  </select>
                </div>

                <div>
                  <label style={{ 'fontSize': '0.8rem', 'fontWeight': '700', 'color': 'var(--gray-700)', 'display': 'block', 'marginBottom': '4px' }}>Ancienneté du permis de conduire</label>
                  <select defaultValue="2" style={{ 'width': '100%', 'border': '1px solid #cbd5e1', 'borderRadius': '10px', 'padding': '10px', 'fontSize': '0.88rem' }}>
                    <option value="1">1 an minimum</option>
                    <option value="2">2 ans minimum (Recommandé Tiki)</option>
                    <option value="3">3 ans minimum</option>
                  </select>
                </div>

                <div>
                  <label style={{ 'fontSize': '0.8rem', 'fontWeight': '700', 'color': 'var(--gray-700)', 'display': 'block', 'marginBottom': '4px' }}>Politique de carburant</label>
                  <div style={{ 'padding': '10px 14px', 'background': '#e0f2fe', 'border': '1px solid #bae6fd', 'borderRadius': '10px' }}>
                    <strong style={{ 'fontSize': '0.85rem', 'color': '#000000' }}>Plein à Plein (Full to Full)</strong>
                    <p style={{ 'margin': '2px 0 0', 'fontSize': '0.78rem', 'color': '#111827' }}>Le véhicule est livré avec le réservoir plein de carburant et doit être retourné plein. Tout carburant manquant sera facturé au tarif pompe en vigueur sans surcoût abusif.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="dash-table-card overflow-hidden">
              <h4 style={{ 'fontSize': '1rem', 'fontWeight': '700', 'color': '#0f172a', 'marginBottom': '14px' }}>Assurances & Séquestre Tiki Guard</h4>
              
              <div style={{ 'display': 'flex', 'flexDirection': 'column', 'gap': '12px' }}>
                <div style={{ 'display': 'flex', 'alignItems': 'flex-start', 'gap': '10px', 'padding': '10px', 'border': '1px solid #e2e8f0', 'borderRadius': '10px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <div>
                    <strong style={{ 'fontSize': '0.85rem' }}>Assurance Tous Risques Professionnelle</strong>
                    <p style={{ 'margin': '2px 0 0', 'fontSize': '0.78rem', 'color': 'var(--gray-500)' }}>Couverture responsabilité civile, vol, incendie et bris de glace incluse d'office.</p>
                  </div>
                </div>

                <div style={{ 'display': 'flex', 'alignItems': 'flex-start', 'gap': '10px', 'padding': '10px', 'border': '1px solid #e2e8f0', 'borderRadius': '10px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <div>
                    <strong style={{ 'fontSize': '0.85rem' }}>Assistance Dépannage 24h/24 au Maroc</strong>
                    <p style={{ 'margin': '2px 0 0', 'fontSize': '0.78rem', 'color': 'var(--gray-500)' }}>Rapatriement et véhicule de remplacement sous 2 heures partout au Royaume.</p>
                  </div>
                </div>

                <div style={{ 'display': 'flex', 'alignItems': 'flex-start', 'gap': '10px', 'padding': '10px', 'border': '1px solid #e2e8f0', 'borderRadius': '10px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <div>
                    <strong style={{ 'fontSize': '0.85rem' }}>Déblocage de Caution Automatique CMI</strong>
                    <p style={{ 'margin': '2px 0 0', 'fontSize': '0.78rem', 'color': 'var(--gray-500)' }}>Levée immédiate de l'empreinte bancaire dès signature de l'état des lieux de retour conforme.</p>
                  </div>
                </div>

                <button className="btn-confirm-booking" onClick={handleSaveAutoConditions} style={{ 'marginTop': '8px', 'padding': '10px', 'fontWeight': '700', 'background': '#0284c7' }}>
                  Valider les conditions de location
                </button>
              </div>
            </div>

          </div>

        </div>
            )}

            {/* ================= ONGLET 6 : DOCUMENTS ================= */}
            {activeTab === 'documents' && (
              <div className="dash-tab-pane active" id="car-pane-documents">
          
          <div className="dash-toolbar-row">
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>Documents de Bord & Conformité Conducteurs</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>Suivez la validité des cartes grises, assurances de la flotte et permis de conduire des clients.</p>
              {fleetDocsSummary && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                  <span className="badge-status-pill green">✓ {fleetDocsSummary.compliant_vehicles} véhicules conformes</span>
                  {fleetDocsSummary.expiring_soon_count > 0 && (
                    <span className="badge-status-pill orange">⚠ {fleetDocsSummary.expiring_soon_count} échéance{fleetDocsSummary.expiring_soon_count > 1 ? 's' : ''} sous 30 jours</span>
                  )}
                  <span className="badge-status-pill blue">📄 {fleetDocsSummary.total_contracts} contrats signés électroniquement</span>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn-table-cancel"
                onClick={fetchFleetDocuments}
                disabled={loadingDocs}
                style={{ background: '#fff', borderColor: '#cbd5e1', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={loadingDocs ? 'spin' : ''}>
                  <path d="M23 4v6h-6"></path>
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                </svg>
                <span>{loadingDocs ? 'Actualisation...' : 'Rafraîchir'}</span>
              </button>
              <button
                type="button"
                className="btn-dash-add-primary"
                onClick={() => handleOpenUploadDoc()}
                style={{ background: '#0284c7' }}
              >
                + Téléverser un document
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Tableau Documents Véhicules */}
            <div className="dash-table-card overflow-hidden">
              <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>
                Documents de bord des véhicules (Flotte active · {fleetDocsVehicles.length} véhicules)
              </h3>
              <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th>Véhicule</th>
                      <th>Immatriculation</th>
                      <th>Carte Grise</th>
                      <th>Assurance Tous Risques</th>
                      <th>Visite Technique</th>
                      <th>Vignette 2026</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fleetDocsVehicles && fleetDocsVehicles.length > 0 ? (
                      fleetDocsVehicles.map((v) => (
                        <tr key={v.vehicle_id}>
                          <td className="font-bold">{v.label}</td>
                          <td>
                            <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#111827' }}>
                              {v.plate_number}
                            </span>
                          </td>
                          <td>
                            <span className={`badge-status-pill ${v.registration_status === 'Conforme' ? 'green' : 'orange'}`}>
                              {v.registration_status}
                            </span>
                          </td>
                          <td>
                            <span className={`badge-status-pill ${v.insurance?.badge || 'green'}`}>
                              {v.insurance?.status}
                            </span>
                          </td>
                          <td>
                            <span className={`badge-status-pill ${v.technical_inspection?.badge || 'green'}`}>
                              {v.technical_inspection?.status}
                            </span>
                          </td>
                          <td>
                            <span className={`badge-status-pill ${v.vignette_status === 'Payée' ? 'green' : 'orange'}`}>
                              {v.vignette_status} ({v.vignette_year || 2026})
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                              {v.can_renew && (
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleRenewDoc(v.vehicle_id)}
                                  disabled={renewingVehicleId === v.vehicle_id}
                                  style={{ color: '#ea580c', borderColor: '#fdba74', fontWeight: 700 }}
                                >
                                  {renewingVehicleId === v.vehicle_id ? 'Renouvellement...' : 'Renouveler'}
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn-table-cancel"
                                onClick={() => handleViewVehiclePdf(v.vehicle_id)}
                                title="Consulter le dossier de bord officiel"
                              >
                                Voir PDF
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: 'var(--gray-500)' }}>
                          {loadingDocs ? 'Chargement des documents de la flotte...' : 'Aucun véhicule enregistré dans la flotte.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tableau Pièces d'identité Conducteurs Récents */}
            <div className="dash-table-card overflow-hidden">
              <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>
                Documents locataires & Contrats de location signés ({fleetDocsContracts.length} contrats)
              </h3>
              <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th>Contrat</th>
                      <th>Conducteur</th>
                      <th>Nationalité</th>
                      <th>Permis de conduire</th>
                      <th>Pièce d'identité</th>
                      <th>Contrat Numérique</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fleetDocsContracts && fleetDocsContracts.length > 0 ? (
                      fleetDocsContracts.map((c) => (
                        <tr key={c.contract_id || c.booking_id}>
                          <td className="font-bold" style={{ color: '#111827' }}>
                            {c.contract_ref}
                          </td>
                          <td>
                            <div className="font-bold">{c.driver_name}</div>
                            <small style={{ color: 'var(--gray-500)' }}>{c.car_label}</small>
                          </td>
                          <td>{c.nationality}</td>
                          <td>
                            <span className="badge-status-pill green">{c.license_status}</span>
                          </td>
                          <td>
                            <span className="badge-status-pill green">{c.id_document_status}</span>
                          </td>
                          <td>
                            <span className={`badge-status-pill ${c.status_badge || 'green'}`}>
                              {c.contract_status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="btn-table-cancel"
                              onClick={() => handleDownloadContract(c.contract_id || c.booking_id)}
                              style={{ fontWeight: 600 }}
                            >
                              Télécharger
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: 'var(--gray-500)' }}>
                          {loadingDocs ? 'Chargement des contrats signés...' : 'Aucun contrat de location enregistré pour le moment.'}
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

            {/* ================= ONGLET 7 : REMISES DE CLÉS ================= */}
            {activeTab === 'handovers' && (
              <div className="dash-tab-pane active" id="car-pane-handovers">
          
          <div className="dash-toolbar-row">
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>Remises de Clés & État des Lieux Digital</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>Inspection départ & retour : kilométrage, jauge carburant, carrosserie et signature client.</p>
            </div>
            <button className="btn-dash-add-primary" onClick={() => handleOpenHandover("Dacia Duster 4x4 · 12345-A-26", "Marc Lefevre", "Départ")} style={{ background: '#0284c7' }}>+ Nouveau Check-in Départ</button>
          </div>

          <div className="dash-table-card overflow-hidden">
            <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table className="dash-table w-full min-w-max border-collapse text-left" id="tableCarHandovers" style={{ width: "100%", minWidth: "1080px", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>Réf. Contrat</th>
                    <th>Véhicule</th>
                    <th>Locataire</th>
                    <th>Lieu de rencontre</th>
                    <th>Date & Heure</th>
                    <th>Type</th>
                    <th>Carburant / Compteur</th>
                    <th>Statut</th>
                    <th style={{ textAlign: 'right' }}>Inspection</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [1, 2, 3].map((n) => (
                      <tr key={`skel-auto-hd-${n}`} className="animate-pulse">
                        <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '75px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '130px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '100px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '140px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '90px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '90px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '110px' }} /></td>
                        <td style={{ padding: '12px' }}><div style={{ height: '20px', background: '#e2e8f0', borderRadius: '12px', width: '85px' }} /></td>
                        <td style={{ padding: '12px', textAlign: 'right' }}><div style={{ height: '26px', background: '#e2e8f0', borderRadius: '6px', width: '80px', marginLeft: 'auto' }} /></td>
                      </tr>
                    ))
                  ) : handovers && handovers.length > 0 ? (
                    handovers.map((item, idx) => {
                      const vehDisplay = item.vehicle || item.model || 'Dacia Duster 4x4 · 12345-A-26';
                      const driverDisplay = item.driver || item.client || 'Marc Lefevre';
                      const typeDisplay = item.type || 'Départ (Check-in)';
                      return (
                        <tr key={item.ref || item.id || idx}>
                          <td className="font-bold" style={{ color: '#111827' }}>#{item.ref || item.reference || `CTR-${8800 + idx}`}</td>
                          <td className="font-bold">{vehDisplay}</td>
                          <td>{driverDisplay}</td>
                          <td>{item.location || 'Aéroport Marrakech Menara (RAK)'}</td>
                          <td>{item.date || item.time || 'Aujourd’hui'}</td>
                          <td>
                            <span className={`badge-status-pill ${typeDisplay.includes('Retour') ? 'blue' : 'green'}`}>
                              {typeDisplay}
                            </span>
                          </td>
                          <td>{item.fuel || item.km ? `${item.fuel || '4/4'} · ${item.km || ''}` : '4/4 Plein · 42 850 km'}</td>
                          <td>
                            <span className={`badge-status-pill ${item.status && item.status.includes('attente') ? 'orange' : 'green'}`}>
                              {item.status || item.depositStatus || 'Clés remises'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="btn-table-cancel"
                              onClick={() => handleOpenHandover(vehDisplay, driverDisplay, typeDisplay, item)}
                              style={{ background: '#0284c7', color: '#fff', borderColor: '#0284c7', fontWeight: 700 }}
                            >
                              Voir Fiche
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                        Aucune remise de clé en attente en base MySQL.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
            )}

            {/* ================= ONGLET 8 : RÉSERVATIONS ================= */}
            {activeTab === 'bookings' && (
              <div className="dash-tab-pane active" id="car-pane-bookings">
          
          <div className="dash-toolbar-row">
            <div className="dash-toolbar-left">
              <input
                type="text"
                className="dash-search-input"
                id="carSearchBookings"
                placeholder="Rechercher client, véhicule, réf..."
                value={bookingSearch ?? ''}
                onChange={(e) => setBookingSearch(e.target.value)}
              />
              <select
                className="dash-status-select"
                id="carFilterBookingStatus"
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value)}
              >
                <option value="all">Tous les statuts</option>
                <option value="attente">En attente (à valider)</option>
                <option value="confirme">Confirmé</option>
                <option value="location">En cours de location</option>
                <option value="restitue">Restitué</option>
                <option value="annule">Annulé / Refusé</option>
              </select>
            </div>
            <div className="dash-toolbar-right">
              <button className="btn-dash-export" onClick={handleExportBookingsCSV}>Exporter CSV</button>
              <button className="btn-dash-add-primary" onClick={() => showToast("Création manuelle d'une réservation")} style={{ background: '#0284c7' }}>+ Nouvelle réservation</button>
            </div>
          </div>

          <div className="dash-table-card overflow-hidden">
            <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table className="dash-table w-full min-w-max border-collapse text-left" id="tableCarBookings" style={{ width: "100%", minWidth: "1080px", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>Réf.</th>
                    <th>Véhicule</th>
                    <th>Conducteur</th>
                    <th>Prise en charge</th>
                    <th>Restitution</th>
                    <th>Durée</th>
                    <th>Montant (MAD)</th>
                    <th>Caution CMI</th>
                    <th>Statut</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [1, 2, 3].map((n) => (
                      <tr key={`skel-auto-bk-${n}`} className="animate-pulse">
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "70px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "120px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "100px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "110px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "110px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "50px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "70px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "14px", background: "#e2e8f0", borderRadius: "4px", width: "80px" }} /></td>
                        <td style={{ padding: "12px" }}><div style={{ height: "18px", background: "#e2e8f0", borderRadius: "12px", width: "75px" }} /></td>
                        <td style={{ padding: "12px", textAlign: "right" }}><div style={{ height: "24px", background: "#e2e8f0", borderRadius: "6px", width: "90px", marginLeft: "auto" }} /></td>
                      </tr>
                    ))
                  ) : filteredBookings && filteredBookings.length > 0 ? (
                    filteredBookings.map((b) => (
                      <tr key={b.id || b.reference} data-status={b.status}>
                        <td className="font-bold" style={{ color: "#111827" }}>#{b.reference || b.id}</td>
                        <td className="font-bold">{b.model || "Véhicule Flotte"}</td>
                        <td>
                          <div>{b.driver || "Conducteur"}</div>
                          <small style={{ color: "var(--gray-500)" }}>Permis vérifié</small>
                        </td>
                        <td>
                          <div>{b.pickupLocation || "Aéroport Casablanca (CMN)"}</div>
                          <small style={{ color: "var(--gray-500)" }}>{b.dates ? b.dates.split(' - ')[0] : "14 Nov. 2026"}</small>
                        </td>
                        <td>
                          <div>{b.pickupLocation || "Aéroport Casablanca (CMN)"}</div>
                          <small style={{ color: "var(--gray-500)" }}>{b.dates && b.dates.includes(' - ') ? b.dates.split(' - ')[1] : "18 Nov. 2026"}</small>
                        </td>
                        <td>{b.days || 5} jours</td>
                        <td className="font-bold">{Number(b.gross || b.gross_amount || 2500).toLocaleString()}</td>
                        <td>{Number(b.depositCaptured || 5000).toLocaleString()} MAD</td>
                        <td>
                          <span className={`badge-status-pill ${b.status === "confirmed" ? "green" : (b.status === "rejected" || b.status === "cancelled" ? "red" : "orange")}`}>
                            {b.status === "confirmed" ? "Confirmée" : (b.status === "rejected" || b.status === "cancelled" ? "Refusée" : "En attente")}
                          </span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          {b.status === "pending_host" || b.status === "pending" || b.status === "attente" ? (
                            <>
                              <button
                                className="btn-table-view"
                                onClick={() => handleAcceptBooking(b.reference || b.id, b.raw_id || b.id)}
                                style={{ background: '#059669', color: '#fff', borderColor: '#059669', fontWeight: 700, marginRight: '4px' }}
                              >
                                ✓ Accepter
                              </button>
                              <button
                                className="btn-table-cancel"
                                onClick={() => handleRefuseBooking(b.reference || b.id, b.raw_id || b.id)}
                                style={{ color: '#dc2626', borderColor: '#fecaca', background: '#fef2f2', fontWeight: 600 }}
                              >
                                ✕ Refuser
                              </button>
                            </>
                          ) : (
                            <a
                              href={b.contract_url || `${getBackendOrigin()}/api/bookings/${b.reference || b.id}/contract`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-table-view"
                              style={{ textDecoration: "none", display: "inline-block" }}
                            >
                              Contrat A4
                            </a>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} style={{ textAlign: "center", padding: "24px", color: "#64748b" }}>
                        Aucune réservation automobile trouvée pour cette recherche.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
            )}

            {/* ================= ONGLET 9 : MESSAGES ================= */}
            {activeTab === 'messages' && (
              <div className="dash-tab-pane active" id="car-pane-messages">
          <div style={{ 'marginBottom': '20px' }}>
            <h2 style={{ 'fontSize': '1.35rem', 'fontWeight': '800', 'color': '#0f172a' }}>Messagerie Conducteurs</h2>
            <p style={{ 'fontSize': '0.85rem', 'color': 'var(--gray-500)' }}>Coordonnez l'atterrissage des vols et la remise des clés en direct avec vos clients.</p>
          </div>

          <div style={{ 'display': 'grid', 'gridTemplateColumns': '280px 1fr', 'gap': '20px', 'minHeight': '480px' }}>
            <div className="dash-table-card overflow-hidden" style={{ 'padding': '12px', 'overflowY': 'auto' }}>
              <div style={{ 'fontWeight': '700', 'fontSize': '0.82rem', 'color': 'var(--gray-500)', 'marginBottom': '8px', 'textTransform': 'uppercase' }}>Discussions en cours</div>
              
              <div className="convo-item active" style={{ 'padding': '10px', 'borderRadius': '10px', 'background': '#e0f2fe', 'border': '1px solid #bae6fd', 'marginBottom': '8px', 'cursor': 'pointer' }}>
                <div style={{ 'display': 'flex', 'justifyContent': 'space-between' }}>
                  <strong style={{ 'fontSize': '0.88rem', 'color': '#111827' }}>Lucas Petit</strong>
                  <small style={{ 'color': 'var(--gray-500)' }}>10:55</small>
                </div>
                <div style={{ 'fontSize': '0.8rem', 'color': '#475569', 'marginTop': '2px' }}>Vol AF1458 atterri à Marrakech Terminal 1 !</div>
              </div>

              <div className="convo-item" style={{ 'padding': '10px', 'borderRadius': '10px', 'background': '#fff', 'border': '1px solid #e2e8f0', 'marginBottom': '8px', 'cursor': 'pointer' }}>
                <div style={{ 'display': 'flex', 'justifyContent': 'space-between' }}>
                  <strong style={{ 'fontSize': '0.88rem' }}>Tariq Al-Mansoor</strong>
                  <small style={{ 'color': 'var(--gray-500)' }}>Hier</small>
                </div>
                <div style={{ 'fontSize': '0.8rem', 'color': '#64748b', 'marginTop': '2px' }}>Notre vol privé se pose à Casablanca à 13h45.</div>
              </div>
            </div>

            <div className="dash-table-card overflow-hidden" style={{ 'display': 'flex', 'flexDirection': 'column', 'justifyContent': 'space-between' }}>
              <div style={{ 'borderBottom': '1px solid #e2e8f0', 'paddingBottom': '12px', 'marginBottom': '12px', 'display': 'flex', 'justifyContent': 'space-between', 'alignItems': 'center' }}>
                <div>
                  <h3 style={{ 'fontSize': '1rem', 'fontWeight': '800', 'margin': '0' }}>Lucas Petit</h3>
                  <small style={{ 'color': 'var(--gray-500)' }}>Dacia Duster 4x4 · Aéroport Marrakech Menara (T1)</small>
                </div>
                <span className="badge-status-pill green">En ligne</span>
              </div>

              <div style={{ 'flex': '1', 'overflowY': 'auto', 'display': 'flex', 'flexDirection': 'column', 'gap': '10px', 'padding': '10px 0' }} id="carChatThread">
                <div style={{ 'alignSelf': 'flex-start', 'background': '#f1f5f9', 'padding': '10px 14px', 'borderRadius': '12px', 'maxWidth': '75%', 'fontSize': '0.88rem' }}>
                  Bonjour Atlas Rent Car ! Notre vol Air France AF1458 vient d'atterrir à Marrakech. Nous passons la douane et arrivons au parking loueurs.
                  <div style={{ 'fontSize': '0.7rem', 'color': 'var(--gray-500)', 'marginTop': '4px', 'textAlign': 'right' }}>10:52</div>
                </div>
                <div style={{ 'alignSelf': 'flex-end', 'background': '#0284c7', 'color': '#fff', 'padding': '10px 14px', 'borderRadius': '12px', 'maxWidth': '75%', 'fontSize': '0.88rem' }}>
                  Bonjour Lucas ! Parfait, notre agent Rachid vous attend devant le panneau "Tiki - Atlas Rent" avec votre Duster préparé et le plein fait. Bon séjour !
                  <div style={{ 'fontSize': '0.7rem', 'color': '#d1d5db', 'marginTop': '4px', 'textAlign': 'right' }}>10:55</div>
                </div>
              </div>

              <form id="formCarSendMessage" style={{ 'display': 'flex', 'gap': '8px', 'marginTop': '12px' }} onSubmit={(e) => { e.preventDefault(); handleSendDriverMessage(); }}>
                <input
                type="text"
                id="inputCarChatMsg"
                placeholder="Répondre au conducteur..."
                value={chatMsg ?? ''}
                onChange={(e) => setChatMsg(e.target.value)}
                style={{ 'flex': '1', 'border': '1px solid #cbd5e1', 'borderRadius': '10px', 'padding': '10px 14px', 'fontSize': '0.88rem' }}
              />
                <button type="submit" className="btn-primary" style={{ 'padding': '10px 18px', 'borderRadius': '10px', 'background': '#0284c7', 'color': '#fff', 'fontWeight': '700', 'border': 'none', 'cursor': 'pointer' }}>Envoyer</button>
              </form>
            </div>
          </div>

        </div>
            )}

            {/* ================= ONGLET 10 : PARAMÈTRES ================= */}
            {activeTab === 'settings' && (
              <div className="dash-tab-pane active" id="car-pane-settings">
          <div style={{ marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>Paramètres de l'Agence de Location</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>Coordonnées de l'agence, agrément ministériel et compte bancaire pour les versements.</p>
          </div>

          {loadingSettings ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="dash-table-card animate-pulse" style={{ padding: '24px' }}>
                <div style={{ height: '22px', background: '#cbd5e1', borderRadius: '6px', width: '50%', marginBottom: '20px' }} />
                <div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '40%', marginBottom: '8px' }} />
                <div style={{ height: '40px', background: '#f1f5f9', borderRadius: '10px', marginBottom: '16px' }} />
                <div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '60%', marginBottom: '8px' }} />
                <div style={{ height: '40px', background: '#f1f5f9', borderRadius: '10px', marginBottom: '16px' }} />
                <div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '55%', marginBottom: '8px' }} />
                <div style={{ height: '40px', background: '#f1f5f9', borderRadius: '10px', marginBottom: '20px' }} />
                <div style={{ height: '42px', background: '#cbd5e1', borderRadius: '10px', width: '65%' }} />
              </div>
              <div className="dash-table-card animate-pulse" style={{ padding: '24px' }}>
                <div style={{ height: '22px', background: '#cbd5e1', borderRadius: '6px', width: '65%', marginBottom: '20px' }} />
                <div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '35%', marginBottom: '8px' }} />
                <div style={{ height: '40px', background: '#f1f5f9', borderRadius: '10px', marginBottom: '16px' }} />
                <div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '45%', marginBottom: '8px' }} />
                <div style={{ height: '40px', background: '#f1f5f9', borderRadius: '10px', marginBottom: '16px' }} />
                <div style={{ height: '14px', background: '#e2e8f0', borderRadius: '4px', width: '40%', marginBottom: '8px' }} />
                <div style={{ height: '40px', background: '#f1f5f9', borderRadius: '10px', marginBottom: '20px' }} />
                <div style={{ height: '42px', background: '#cbd5e1', borderRadius: '10px', width: '55%' }} />
              </div>
            </div>
          ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="dash-table-card overflow-hidden">
              <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>Identité de l'Agence Agréée</h3>
              <form id="formCarAgencySettings" onSubmit={handleSaveAgencySettings}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Raison sociale de l'agence *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Atlas Rent Car SARL"
                      value={agencyCompanyName ?? ''}
                      onChange={(e) => setAgencyCompanyName(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>N° Registre de Commerce (RC) & Agrément *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: RC 48210 / Marrakech — Agrément Min. Transport #7821"
                      value={agencyRcNumber ?? ''}
                      onChange={(e) => setAgencyRcNumber(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Téléphone d'urgence Flotte (24h/24) *</label>
                    <input
                      type="tel"
                      required
                      placeholder="ex: +212 524 88 99 00"
                      value={agencyEmergencyPhone ?? ''}
                      onChange={(e) => setAgencyEmergencyPhone(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingAgency}
                    className="btn-confirm-booking"
                    style={{ padding: '10px', fontWeight: 700, marginTop: '6px', background: '#0284c7', opacity: isSavingAgency ? 0.7 : 1, cursor: isSavingAgency ? 'not-allowed' : 'pointer' }}
                  >
                    {isSavingAgency ? 'Enregistrement en cours...' : 'Enregistrer les informations'}
                  </button>
                </div>
              </form>
            </div>

            <div className="dash-table-card overflow-hidden">
              <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>Compte Bancaire Séquestre (Versements CMI)</h3>
              <form id="formCarRibSettings" onSubmit={handleSaveBankAccountSettings}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Banque partenaire *</label>
                    <select
                      value={agencyBankName ?? 'Attijariwafa Bank'}
                      onChange={(e) => setAgencyBankName(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                    >
                      <option value="Attijariwafa Bank">Attijariwafa Bank</option>
                      <option value="Banque Populaire">Banque Populaire</option>
                      <option value="Banque Populaire (BCP)">Banque Populaire (BCP)</option>
                      <option value="Bank of Africa (BMCE)">Bank of Africa (BMCE)</option>
                      <option value="CIH Bank">CIH Bank</option>
                      <option value="Société Générale Maroc">Société Générale Maroc</option>
                      <option value="Crédit du Maroc">Crédit du Maroc</option>
                      <option value="CFG Bank">CFG Bank</option>
                      <option value="Al Barid Bank">Al Barid Bank</option>
                      {agencyBankName && !['Attijariwafa Bank', 'Banque Populaire', 'Banque Populaire (BCP)', 'Bank of Africa (BMCE)', 'CIH Bank', 'Société Générale Maroc', 'Crédit du Maroc', 'CFG Bank', 'Al Barid Bank'].includes(agencyBankName) && (
                        <option value={agencyBankName ?? 'Attijariwafa Bank'}>{agencyBankName}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Titulaire du compte *</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Atlas Rent Car SARL"
                      value={agencyRibHolder ?? ''}
                      onChange={(e) => setAgencyRibHolder(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>RIB (24 chiffres) *</label>
                    <input
                      type="text"
                      required
                      placeholder="022 780 0001928374650123 78"
                      value={agencyRib ?? ''}
                      onChange={(e) => setAgencyRib(e.target.value)}
                      maxLength={32}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                    />
                    <small style={{ color: '#64748b', fontSize: '0.74rem', marginTop: '2px', display: 'block' }}>
                      Exactement 24 chiffres requis pour l'interfaçage monétique CMI
                    </small>
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingRib}
                    className="btn-confirm-booking"
                    style={{ padding: '10px', fontWeight: 700, marginTop: '6px', background: '#0284c7', opacity: isSavingRib ? 0.7 : 1, cursor: isSavingRib ? 'not-allowed' : 'pointer' }}
                  >
                    {isSavingRib ? 'Enregistrement du RIB...' : 'Enregistrer le RIB'}
                  </button>
                </div>
              </form>
            </div>
          </div>
          )}

        </div>
            )}

            {/* ================= ONGLET 11 : MINI CRM CLIENTS ================= */}
            {activeTab === 'crm' && (
              <div className="dash-tab-pane active" id="car-pane-crm">
          
          {/* En-tête CRM Loueur Auto */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span className="badge-status-pill" style={{ background: '#e0f2fe', color: '#000000', border: '1px solid #bae6fd', fontWeight: 800 }}>
                  CRM Agence de Location Auto
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Scoring Risque · PV Radars NARSA · Cautions CMI</span>
              </div>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Fichier Conducteurs, Suivi des Infractions & Scoring
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '3px' }}>
                Profils conducteurs 360°, imputation automatique des PV de radars fixes et protection contre les sinistres.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button className="btn-dash-export" onClick={handleExportCrmCSV}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <span>Exporter Fichier (.CSV)</span>
              </button>
              <button className="btn-dash-action" style={{ background: '#0284c7', color: '#fff', borderColor: '#0284c7' }} onClick={handleOpenAddDriver}>
                + Nouveau Conducteur / Client
              </button>
            </div>
          </div>

          {/* 4 KPIs CRM Loueur Auto */}
          <div className="dash-kpi-row-4">
            <div className="dash-overview-card">
              <div className="dash-card-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
              </div>
              <div className="dash-card-val" id="carCrmKpiTotal">
                {crmSummary?.drivers_count || (crmDrivers.length ? `${crmDrivers.length} Conducteur${crmDrivers.length > 1 ? 's' : ''}` : '0 Conducteur')}
              </div>
              <div className="dash-card-lbl">Permis vérifiés en base</div>
              <div style={{ fontSize: '0.75rem', color: '#111827', fontWeight: 700, marginTop: '-4px' }}>
                {crmSummary?.drivers_sub || '0 conducteur VIP sans aucun sinistre'}
              </div>
            </div>

            <div className="dash-overview-card">
              <div className="dash-card-icon-wrap" style={{ background: '#ecfdf5', color: '#059669', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                  <line x1="12" y1="1" x2="12" y2="23"></line>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
              </div>
              <div className="dash-card-val">
                {crmSummary?.total_ltv || '0 MAD'}
              </div>
              <div className="dash-card-lbl">Revenus Cumulés (LTV Conducteurs)</div>
              <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '-4px' }}>
                {crmSummary?.rotation_avg || crmSummary?.rotation_sub || 'Rotation moyenne : 0 jour / loc.'}
              </div>
            </div>

            <div className="dash-overview-card">
              <div className="dash-card-icon-wrap" style={{ background: '#fef2f2', color: '#dc2626', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div className="dash-card-val" style={{ color: '#dc2626' }}>
                {crmSummary?.radars_count || (crmRadars.filter(r => r.status === 'en_attente' || r.status === 'pending_imputation').length ? (crmRadars.filter(r => r.status === 'en_attente' || r.status === 'pending_imputation').length + ' PV Radar') : '0 PV Radar')}
              </div>
              <div className="dash-card-lbl">Infraction NARSA à imputer</div>
              <div style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 700, marginTop: '-4px' }}>
                {crmSummary?.radars_sub || 'Aucune infraction en cours'}
              </div>
            </div>

            <div className="dash-overview-card">
              <div className="dash-card-icon-wrap" style={{ background: '#e0f2fe', color: '#0284c7', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                  <line x1="1" y1="10" x2="23" y2="10"></line>
                </svg>
              </div>
              <div className="dash-card-val">
                {crmSummary?.cmi_deposits_total || '0 MAD'}
              </div>
              <div className="dash-card-lbl">Cautions CMI en Séquestre</div>
              <div style={{ fontSize: '0.75rem', color: '#111827', fontWeight: 700, marginTop: '-4px' }}>
                {crmSummary?.cmi_deposits_sub || (crmSummary?.active_deposits_count ? `${crmSummary.active_deposits_count} pré-autorisations actives` : '0 pré-autorisation active')}
              </div>
            </div>
          </div>

          {/* Section 1 : Annuaire des Conducteurs & Scoring Risque */}
          <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', marginTop: '20px', overflow: 'hidden', maxWidth: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Annuaire des Conducteurs & Profils Risque
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '2px 0 0 0' }}>
                  Numéro de permis, pays d'émission, historique des sinistres et statut de solvabilité
                </p>
              </div>

              {/* Filtres CRM Auto */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  id="carCrmSearchInput"
                  value={crmSearch ?? ''}
                  onChange={(e) => setCrmSearch(e.target.value)}
                  placeholder="Rechercher conducteur, permis, immat..."
                  style={{ padding: '8px 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', width: '220px' }}
                />
                
                <select
                  id="carCrmSegmentFilter"
                  value={crmSegmentFilter}
                  onChange={(e) => setCrmSegmentFilter(e.target.value)}
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}
                >
                  <option value="all">Tous les profils</option>
                  <option value="vip">Conducteurs VIP (0 sinistre)</option>
                  <option value="verified">Conducteurs Vérifiés</option>
                  <option value="ticket">Avec PV / Infractions</option>
                  <option value="blacklist">Blacklistés / Risque Fraude</option>
                </select>
              </div>
            </div>

            {/* Table des Conducteurs */}
            <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table className="dash-table w-full min-w-max border-collapse text-left" id="tableCarCrm" style={{ width: "100%", minWidth: "1150px", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>Conducteur</th>
                    <th>Contact & WhatsApp</th>
                    <th>Permis de Conduire</th>
                    <th>Véhicule Préféré</th>
                    <th>Locations & LTV</th>
                    <th>Scoring Risque</th>
                    <th>Actions Directes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCrmDrivers && filteredCrmDrivers.length > 0 ? (
                    filteredCrmDrivers.map((driver, dIdx) => {
                      const initials = (driver.client_name || 'CL').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                      const isVip = Boolean(driver.vip || driver.segment === 'vip');
                      const hasTicket = driver.segment === 'ticket' || (driver.notes && driver.notes.toLowerCase().includes('radar'));
                      const isBlack = driver.segment === 'blacklist';
                      return (
                        <tr key={driver.id || dIdx} data-segment={driver.segment || (isVip ? 'vip' : 'verified')}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                background: isBlack ? '#fee2e2' : isVip ? '#f3f4f6' : hasTicket ? '#fffbeb' : '#ecfdf5',
                                color: isBlack ? '#dc2626' : isVip ? '#111827' : hasTicket ? '#d97706' : '#059669',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '0.85rem'
                              }}>
                                {initials}
                              </div>
                              <div>
                                <strong style={{ color: '#0f172a', display: 'block' }}>{driver.client_name}</strong>
                                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{driver.nationality || 'Client vérifié'}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <a
                                href={'https://wa.me/' + (driver.client_phone || '').replace(/\D/g, '')}
                                target="_blank"
                                rel="noreferrer"
                                style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                                {driver.client_phone}
                              </a>
                              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{driver.client_email || ((driver.client_name || 'client').toLowerCase().replace(/\s+/g, '.') + '@example.com')}</span>
                            </div>
                          </td>
                          <td>
                            <strong style={{ color: isBlack ? '#dc2626' : '#0f172a', fontSize: '0.82rem' }}>Permis {driver.cin_passport || 'CH-890214'}</strong>
                            <span style={{ fontSize: '0.72rem', color: isBlack ? '#dc2626' : '#059669', display: 'block' }}>
                              {driver.notes || 'Vérifié Tiki Guard'}
                            </span>
                          </td>
                          <td><span className="car-spec-badge">{driver.preferred_car || 'Toyota Land Cruiser'}</span></td>
                          <td>
                            <strong style={{ color: '#0f172a' }}>{Number(driver.total_spent || 12000).toLocaleString('fr-FR')} MAD</strong>
                            <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block' }}>LTV ({driver.rentals_count || 1} loc.)</span>
                          </td>
                          <td>
                            <span className={'badge-status-pill ' + (isBlack ? 'alert' : isVip ? 'green' : hasTicket ? 'orange' : 'blue')} style={isBlack ? { background: '#fee2e2', color: '#dc2626' } : {}}>
                              {isBlack ? 'Blacklisté · Risque Fraude' : isVip ? 'Conducteur VIP · 0 Sinistre' : hasTicket ? 'PV Radar en Attente' : 'Conducteur Vérifié'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button className="btn-dash-action" onClick={() => handleOpenDriver360(driver.id)}>Fiche 360°</button>
                              <a
                                href={'https://wa.me/' + (driver.client_phone || '').replace(/\D/g, '')}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-dash-action"
                                style={{ color: '#059669', borderColor: '#a7f3d0', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                              >
                                WhatsApp
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                        Aucun conducteur trouvé pour cette recherche.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2 : Registre d'Imputation des PV Radars & Amendes NARSA */}
          <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', marginTop: '20px', overflow: 'hidden', maxWidth: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Registre d'Imputation des PV Radars & Infractions (NARSA)
                  </h3>
                  <span className="badge-status-pill alert" style={{ background: '#fee2e2', color: '#dc2626', fontSize: '0.7rem' }}>
                    {crmRadars.filter(r => r.status === 'en_attente').length} PV Actif{crmRadars.filter(r => r.status === 'en_attente').length > 1 ? 's' : ''}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '2px 0 0 0' }}>
                  Identifiez automatiquement le conducteur au volant lors du flash pour imputer l'amende et transférer le PV
                </p>
              </div>
              <button className="btn-dash-action" onClick={handleOpenAddRadar}>
                + Saisir PV Radar Reçu
              </button>
            </div>

            <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>N° PV / Avis</th>
                    <th>Date & Heure Flash</th>
                    <th>Lieu du Radar Fixe</th>
                    <th>Véhicule Flotte</th>
                    <th>Conducteur Identifié</th>
                    <th>Montant Amende</th>
                    <th>Statut Imputation</th>
                    <th>Action Légale</th>
                  </tr>
                </thead>
                <tbody>
                  {crmRadars && crmRadars.length > 0 ? (
                    crmRadars.map((ticket, tIdx) => {
                      const isPending = ticket.status === 'en_attente';
                      const formattedDate = ticket.flash_datetime
                        ? new Date(ticket.flash_datetime).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(':', 'h')
                        : '10/11/2026 à 16h42';

                      return (
                        <tr key={ticket.id || tIdx} style={isPending ? { background: '#fffbeb' } : {}}>
                          <td><strong>{ticket.ticket_number}</strong></td>
                          <td>{formattedDate}</td>
                          <td>{ticket.location}</td>
                          <td><strong>{ticket.vehicle_title || 'Véhicule Flotte'} ({ticket.registration_plate || '—'})</strong></td>
                          <td>{ticket.driver_name} {ticket.contract_ref ? ('(Contrat #' + ticket.contract_ref + ')') : ''}</td>
                          <td><strong style={{ color: isPending ? '#dc2626' : '#0f172a' }}>{Number(ticket.amount || 300).toLocaleString('fr-FR')} MAD</strong></td>
                          <td>
                            <span className={'badge-status-pill ' + (isPending ? 'orange' : 'green')}>
                              {isPending ? 'En attente imputation' : 'Imputé & Réglé CMI'}
                            </span>
                          </td>
                          <td>
                            {isPending ? (
                              <button
                                className="btn-dash-action danger"
                                disabled={imputingRadarId === ticket.id}
                                onClick={() => handleImputeRadar(ticket.id)}
                              >
                                {imputingRadarId === ticket.id ? 'Imputation...' : 'Imputer au Client'}
                              </button>
                            ) : (
                              <button
                                className="btn-dash-action"
                                onClick={() => handleViewRadarReceipt(ticket.id)}
                              >
                                Voir Quittance
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                        Aucun PV radar enregistré.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3 : Suivi des Cautions CMI & Déblocages Sécurisés */}
          <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', marginTop: '20px', overflow: 'hidden', maxWidth: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Suivi des Cautions CMI Tiki Guard & Délais de Libération
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '2px 0 0 0' }}>
                  Surveillance des pré-autorisations bancaires pour libération sous 72h ou retenue sur franchise
                </p>
              </div>
            </div>

            <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table className="dash-table w-full min-w-max border-collapse text-left" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th>Réf. Contrat</th>
                    <th>Conducteur</th>
                    <th>Véhicule</th>
                    <th>Montant Caution</th>
                    <th>Date Restitution</th>
                    <th>Délai Mainlevée</th>
                    <th>Statut Séquestre</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {crmDeposits && crmDeposits.length > 0 ? (
                    crmDeposits.map((dep, dIdx) => {
                      const isReleased = dep.escrow_status === 'released';
                      const isRetained = dep.escrow_status === 'retained';

                      return (
                        <tr key={dep.id || dIdx}>
                          <td><strong>#{dep.contract_ref}</strong></td>
                          <td>{dep.driver_name}</td>
                          <td>{dep.vehicle_title}</td>
                          <td><strong>{Number(dep.deposit_amount || 0).toLocaleString('fr-FR')} MAD</strong></td>
                          <td>{dep.return_date || 'En cours'}</td>
                          <td>{dep.release_delay || 'Actif'}</td>
                          <td>
                            <span className={'badge-status-pill ' + (isReleased ? 'green' : isRetained ? 'alert' : 'blue')}>
                              {dep.escrow_status_label || (isReleased ? 'Caution Libérée à 100%' : 'Pré-autorisation Verrouillée')}
                            </span>
                          </td>
                          <td>
                            {isReleased ? (
                              <button
                                className="btn-dash-action"
                                onClick={() => handleViewReleaseCert(dep.contract_ref)}
                              >
                                Certificat Mainlevée
                              </button>
                            ) : (
                              <button
                                className="btn-dash-action"
                                onClick={() => handleOpenCmiDetails(dep.contract_ref)}
                              >
                                Détails CMI
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                        Aucun dossier de caution CMI trouvé.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
            )}

          </main>

        </div>

      </div>

      {/* ================= MODAL AJOUTER UN VÉHICULE ================= */}
      {isAddVehicleOpen && (
        <div
          className="modal-overlay active"
          id="modalCarAddVehicle"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalCarAddVehicle') setIsAddVehicleOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '680px' }}>
      <button className="modal-close-btn" onClick={() => setIsAddVehicleOpen(false)} aria-label="Fermer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
      
      <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
        <span className="badge-status-pill green" style={{ marginBottom: '6px', display: 'inline-block' }}>Flotte automobile</span>
        <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Ajouter un véhicule à la flotte</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)', margin: '4px 0 0' }}>Enregistrez les caractéristiques, tarifs et documents de bord.</p>
      </div>

      <form id="formCarAddVehicle" onSubmit={handleAddVehicleSubmit} style={{ padding: '24px 28px 28px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Marque & Modèle *</label>
              <input
                type="text"
                id="newCarTitle"
                placeholder="Ex: Hyundai Tucson Hybrid"
                value={newCarTitle ?? ''}
                onChange={(e) => setNewCarTitle(e.target.value)}
                style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                required
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                Immatriculation (Maroc) *
              </label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: plateError ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '6px 10px',
                  background: '#ffffff',
                  gap: '4px',
                }}
              >
                <input
                  ref={platePart1Ref}
                  type="text"
                  inputMode="numeric"
                  id="newCarPlatePart1"
                  placeholder="12345"
                  maxLength={6}
                  value={platePart1}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPlatePart1(digits);
                    setNewCarPlate(`${digits}-${platePart2}-${platePart3}`);
                    if (plateError) setPlateError('');
                    if (digits.length >= 5) platePart2Ref.current?.focus();
                  }}
                  style={{
                    width: '68px',
                    border: 'none',
                    outline: 'none',
                    textAlign: 'center',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    background: 'transparent',
                  }}
                  aria-label="Numéro d'immatriculation"
                  required
                />
                <span style={{ userSelect: 'none', fontWeight: 800, color: '#64748b', padding: '0 4px' }}>-</span>
                <input
                  ref={platePart2Ref}
                  type="text"
                  id="newCarPlatePart2"
                  placeholder="A"
                  maxLength={1}
                  value={platePart2}
                  onChange={(e) => {
                    const letter = e.target.value.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 1);
                    setPlatePart2(letter);
                    setNewCarPlate(`${platePart1}-${letter}-${platePart3}`);
                    if (plateError) setPlateError('');
                    if (letter.length === 1) platePart3Ref.current?.focus();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !platePart2) {
                      platePart1Ref.current?.focus();
                    }
                  }}
                  style={{
                    width: '32px',
                    border: 'none',
                    outline: 'none',
                    textAlign: 'center',
                    fontSize: '0.92rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    background: 'transparent',
                  }}
                  aria-label="Lettre centrale"
                  required
                />
                <span style={{ userSelect: 'none', fontWeight: 800, color: '#64748b', padding: '0 4px' }}>-</span>
                <input
                  ref={platePart3Ref}
                  type="text"
                  inputMode="numeric"
                  id="newCarPlatePart3"
                  placeholder="67"
                  maxLength={2}
                  value={platePart3}
                  onChange={(e) => {
                    const code = e.target.value.replace(/\D/g, '').slice(0, 2);
                    setPlatePart3(code);
                    setNewCarPlate(`${platePart1}-${platePart2}-${code}`);
                    if (plateError) setPlateError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !platePart3) {
                      platePart2Ref.current?.focus();
                    }
                  }}
                  style={{
                    width: '42px',
                    border: 'none',
                    outline: 'none',
                    textAlign: 'center',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    background: 'transparent',
                  }}
                  aria-label="Code ville"
                  required
                />
              </div>
              {plateError ? (
                <div style={{ color: '#dc2626', fontSize: '0.75rem', fontWeight: 600, marginTop: '4px' }}>
                  {plateError}
                </div>
              ) : (
                <div style={{ color: '#64748b', fontSize: '0.72rem', marginTop: '3px' }}>
                  Format marocain fixe : chiffres - lettre - code ville (ex: 12345 - A - 67)
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Catégorie *</label>
              <select
                id="newCarCategory"
                className="dash-form-select"
                value={newCarCategory}
                onChange={(e) => setNewCarCategory(e.target.value)}
                required
              >
                <option value="SUV & 4x4">SUV & 4x4</option>
                <option value="Berline routière">Berline routière</option>
                <option value="Citadine compacte">Citadine compacte</option>
                <option value="Luxe & Prestige">Luxe & Prestige</option>
                <option value="Familiale (7 places)">Familiale (7 places)</option>
                <option value="Utilitaire">Utilitaire & Minivan</option>
              </select>
            </div>
            <div style={{ minWidth: 0 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Boîte de vitesses *</label>
              <select
                id="newCarTransmission"
                className="dash-form-select"
                value={newCarTransmission}
                onChange={(e) => setNewCarTransmission(e.target.value)}
                required
              >
                <option value="Automatique">Automatique</option>
                <option value="Manuelle">Manuelle</option>
              </select>
            </div>
            <div style={{ minWidth: 0 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Carburant *</label>
              <select
                id="newCarFuel"
                className="dash-form-select"
                value={newCarFuel}
                onChange={(e) => setNewCarFuel(e.target.value)}
                required
              >
                <option value="Diesel">Diesel</option>
                <option value="Essence">Essence</option>
                <option value="Hybride">Hybride</option>
                <option value="Électrique">Électrique</option>
              </select>
            </div>
          </div>

          {/*  Section Spécifique Maroc : Prise en charge & Livraison Aéroport  */}
          <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                  <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.3c.4-.2.6-.6.5-1.1z"></path>
                </svg>
                <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>Prise en charge & Livraison Aéroport</strong>
              </div>
              <span className="badge-status-pill green" style={{ fontSize: '0.72rem', padding: '3px 8px' }}>Service Maroc</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '10px' }}>
              <div style={{ minWidth: 0 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Disponibilité à l'aéroport *</label>
                <select id="newCarAirportDelivery" className="dash-form-select" defaultValue="Inclus (Aéroport RAK)" required>
                  <option value="free">Oui - Livraison Gratuite (Inclus)</option>
                  <option value="paid">Oui - Supplément (+150 MAD)</option>
                  <option value="agency">Non - Agence uniquement</option>
                </select>
              </div>

              <div style={{ minWidth: 0 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Aéroport / Hub principal *</label>
                <select id="newCarAirportHub" className="dash-form-select" defaultValue="Aéroport Marrakech Menara (RAK)" required>
                  <option value="Marrakech RAK">Marrakech-Ménara (RAK)</option>
                  <option value="Casablanca CMN">Casablanca Mohammed V (CMN)</option>
                  <option value="Agadir AGA">Agadir Al Massira (AGA)</option>
                  <option value="Tanger TNG">Tanger Ibn Battouta (TNG)</option>
                  <option value="Rabat RBA">Rabat-Salé (RBA)</option>
                  <option value="Fes FEZ">Fès-Saïss (FEZ)</option>
                  <option value="Tous les hubs">Tous les aéroports (Sur demande)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '0.78rem', color: '#475569', paddingTop: '6px', borderTop: '1px dashed #cbd5e1' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input type="checkbox" id="newCarAirportSign" defaultChecked={true} />
                Accueil personnalisé au terminal avec pancarte nominative
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input type="checkbox" id="newCarAirportExpress" defaultChecked={true} />
                Restitution express au parking aéroport (Zéro attente)
              </label>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Tarif / jour (MAD) *</label>
              <input
                type="number"
                id="newCarPrice"
                placeholder="Ex: 450"
                value={newCarPrice ?? 450}
                onChange={(e) => setNewCarPrice(e.target.value)}
                min="150"
                style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Caution CMI exigée (MAD) *</label>
              <input
                type="number"
                id="newCarDeposit"
                value={newCarDeposit ?? 5000}
                onChange={(e) => setNewCarDeposit(e.target.value)}
                min="2000"
                step="500"
                style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                required
              />
            </div>
          </div>

          {/* Section Photo du véhicule avec support multi-images */}
          <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                Photo du véhicule (Fichier image OU URL externe) *
              </label>
              {(newCarPhotos.length > 0 || newCarPhotoUrl.trim()) && (
                <button
                  type="button"
                  onClick={handleClearAllPhotos}
                  style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  ✕ Retirer la photo
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                {/* Bouton de sélection de fichier image (multiple) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <label
                    htmlFor="newCarFileInput"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#ffffff',
                      border: '1px solid #94a3b8',
                      borderRadius: '8px',
                      padding: '7px 14px',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: '#334155',
                      cursor: 'pointer',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    }}
                  >
                    Choisir un fichier
                  </label>
                  <input
                    type="file"
                    id="newCarFileInput"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCarPhotoFilesChange}
                    style={{ display: 'none' }}
                  />
                  <span style={{ fontSize: '0.82rem', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                    {newCarFileNames || (newCarPhotos.length > 0 ? `${newCarPhotos.length} photo(s) sélectionnée(s)` : 'Aucun fichier choisi')}
                  </span>
                </div>

                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '10px' }}>
                  Formats acceptés : JPG, PNG, WEBP (Max 5 Mo)
                </div>

                {/* Champ URL externe avec bouton ajouter */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="url"
                    id="newCarPhotoUrl"
                    placeholder="Ou collez une URL : https://images.unsplash.com/..."
                    value={newCarPhotoUrl ?? ''}
                    onChange={(e) => setNewCarPhotoUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPhotoByUrl();
                      }
                    }}
                    style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.84rem' }}
                  />
                  {newCarPhotoUrl.trim() && (
                    <button
                      type="button"
                      onClick={handleAddPhotoByUrl}
                      style={{
                        background: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '0 14px',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Ajouter
                    </button>
                  )}
                </div>
              </div>

              {/* Cadre Aperçu principal (comme sur la capture du client) */}
              <div style={{ textAlign: 'center', flexShrink: 0 }}>
                <div
                  style={{
                    width: '90px',
                    height: '62px',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    background: '#ffffff',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {newCarPhotos.length > 0 ? (
                    <img
                      src={(newCarPhotos.find((p) => p.is_main) || newCarPhotos[0])?.url}
                      alt="Aperçu"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={handleCarImageError}
                    />
                  ) : newCarPhotoUrl.trim() ? (
                    <img
                      src={newCarPhotoUrl.trim()}
                      alt="Aperçu"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={handleCarImageError}
                    />
                  ) : (
                    <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Aperçu</div>
                  )}
                </div>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669', marginTop: '4px' }}>
                  Aperçu
                </div>
              </div>
            </div>

            {/* Galerie de sélection multiple ("brit n9dar nkhtar ktr mn image") */}
            {newCarPhotos.length > 1 && (
              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Photos sélectionnées ({newCarPhotos.length}) · Cliquez pour changer la photo principale</span>
                  <span style={{ color: '#111827', fontWeight: 600 }}>★ = Principale</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '8px' }}>
                  {newCarPhotos.map((p, idx) => (
                    <div
                      key={p.id}
                      style={{
                        position: 'relative',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        border: p.is_main ? '2px solid #0284c7' : '1px solid #cbd5e1',
                        background: '#ffffff',
                        boxShadow: p.is_main ? '0 0 0 2px rgba(37, 99, 235, 0.2)' : 'none',
                        cursor: 'pointer',
                      }}
                      onClick={() => handleSetMainPhoto(p.id)}
                      title={p.is_main ? 'Photo principale' : 'Cliquer pour définir comme principale'}
                    >
                      <img
                        src={p.url}
                        alt={`Photo ${idx + 1}`}
                        style={{ width: '100%', height: '56px', objectFit: 'cover', display: 'block' }}
                        onError={handleCarImageError}
                      />
                      {p.is_main && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '2px',
                            left: '2px',
                            background: '#0284c7',
                            color: '#ffffff',
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: '4px',
                          }}
                        >
                          ★ 1. Principale
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemovePhoto(p.id);
                        }}
                        style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          background: 'rgba(239, 68, 68, 0.85)',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '50%',
                          width: '18px',
                          height: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                        title="Retirer cette photo"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '6px' }}>Équipements inclus :</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px' }}>
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" defaultChecked={true} /> GPS & Navigation</label>
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" defaultChecked={true} /> Bluetooth & Carplay</label>
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" defaultChecked={true} /> Climatisation</label>
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" defaultChecked={true} /> Caméra de recul</label>
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" defaultChecked={true} /> Régulateur de vitesse</label>
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" defaultChecked={false} /> Siège bébé disponible</label>
            </div>
          </div>

          <div className="notice-host-rule" style={{ marginTop: '4px' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            <span>Contrôle conformité flotte : ce véhicule sera enregistré en base <strong>MySQL</strong> et immédiatement disponible.</span>
          </div>

          <button type="submit" className="btn-confirm-booking" style={{ padding: '13px', fontSize: '0.95rem', fontWeight: 700, marginTop: '4px', background: '#0284c7' }}>
            Enregistrer le véhicule en base MySQL
          </button>
        </div>
      </form>
    </div>
  </div>
      )}

      {/* ================= MODAL ÉTAT DES LIEUX & REMISE DE CLÉS ================= */}
      {isHandoverOpen && (
        <div
          className="modal-overlay active"
          id="modalCarHandover"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalCarHandover') setIsHandoverOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '620px' }}>
      <button className="modal-close-btn" onClick={() => setIsHandoverOpen(false)} aria-label="Fermer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
      
      <div style={{ padding: '20px 24px 12px', borderBottom: '1px solid #e2e8f0' }}>
        <span className="badge-status-pill green" id="handoverBadgeModal">{handoverData.type || 'Check-in Départ'}</span>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '4px 0 0' }} id="handoverTitleModal">
          État des Lieux — {handoverData.vehicle || 'Véhicule Flotte'}
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)', margin: '2px 0 0' }} id="handoverSubModal">
          Locataire : {handoverData.client || 'Conducteur'} · Lieu : {handoverData.location || 'Aéroport'}
        </p>
      </div>

      <form id="formCarHandoverExec" onSubmit={handleHandoverSubmit} style={{ padding: '20px 24px', maxHeight: '75vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Relevé Compteur (km) *</label>
              <input
                type="number"
                id="handoverKm"
                value={handoverKm ?? 42850}
                onChange={(e) => setHandoverKm(e.target.value)}
                min="0"
                style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.95rem', fontWeight: 700 }}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Niveau Carburant *</label>
              <select
                id="handoverFuel"
                value={handoverFuel}
                onChange={(e) => setHandoverFuel(e.target.value)}
                style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
                required
              >
                <option value="4/4">4/4 Plein (Conforme)</option>
                <option value="3/4">3/4 Réservoir</option>
                <option value="1/2">1/2 Réservoir</option>
                <option value="1/4">1/4 Réservoir</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Constat de carrosserie & Propreté</label>
            <select
              id="handoverBodyCheck"
              value={handoverBodyCheck}
              onChange={(e) => setHandoverBodyCheck(e.target.value)}
              style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem' }}
            >
              <option value="RAS">R.A.S — Véhicule impeccable & Propre</option>
              <option value="Rayure">Rayure superficielle signalée (Photos prises)</option>
              <option value="Impact">Impact léger pare-brise / jante</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>Remise des accessoires</label>
            <div style={{ display: 'flex', gap: '16px', fontSize: '0.85rem' }}>
              <label><input type="checkbox" defaultChecked={true} /> Clé d'origine</label>
              <label><input type="checkbox" defaultChecked={true} /> Roue de secours & Cric</label>
              <label><input type="checkbox" defaultChecked={true} /> Gilet & Triangle</label>
            </div>
          </div>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', display: 'block', marginBottom: '4px' }}>Signature numérique du locataire :</label>
            <div style={{ height: '60px', background: '#fff', border: '1px dashed #cbd5e1', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontStyle: 'italic', fontSize: '0.85rem' }}>
              [ Signature électronique certifiée Tiki Guard <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" style={{ display: 'inline-block', verticalAlign: '-2px', marginLeft: '4px' }}><polyline points="20 6 9 17 4 12"></polyline></svg> ]
            </div>
          </div>

          <button type="submit" className="btn-confirm-booking" style={{ padding: '12px', fontWeight: 700, background: '#0284c7' }}>
            Valider l'état des lieux & Enregistrer en base MySQL
          </button>
        </div>
      </form>
    </div>
  </div>
      )}

      {/* ================= MODAL : TÉLÉVERSER UN DOCUMENT RÉGLEMENTAIRE ================= */}
      {isUploadDocOpen && (
        <div
          className="modal-overlay active"
          id="modalCarUploadDoc"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalCarUploadDoc') setIsUploadDocOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '580px' }}>
            <button
              className="modal-close-btn"
              onClick={() => setIsUploadDocOpen(false)}
              aria-label="Fermer"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill green" style={{ marginBottom: '6px', display: 'inline-block' }}>
                Conformité Réglementaire
              </span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Téléverser un document de bord
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)', margin: '4px 0 0' }}>
                Carte grise, attestation d'assurance, visite technique ou quittance vignette DGI.
              </p>
            </div>

            <form onSubmit={handleUploadDocSubmit} style={{ padding: '24px 28px 28px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* Choix du véhicule */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                    Véhicule de la flotte *
                  </label>
                  <select
                    value={uploadDocVehicleId}
                    onChange={(e) => setUploadDocVehicleId(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem', background: '#fff' }}
                    required
                  >
                    <option value="">Sélectionnez un véhicule...</option>
                    {(fleetDocsVehicles.length > 0 ? fleetDocsVehicles : vehicles).map((car) => (
                      <option key={car.vehicle_id || car.id} value={car.vehicle_id || car.id}>
                        {car.label || car.model || car.title} ({car.plate_number || car.plate})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {/* Type de document */}
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                      Type de document *
                    </label>
                    <select
                      value={uploadDocType}
                      onChange={(e) => setUploadDocType(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem', background: '#fff' }}
                      required
                    >
                      <option value="assurance">Assurance Tous Risques</option>
                      <option value="carte_grise">Carte Grise (NARSA)</option>
                      <option value="visite_technique">Contrôle Technique</option>
                      <option value="vignette">Vignette Fiscale DGI</option>
                      <option value="autorisation_transport">Autorisation de Transport</option>
                      <option value="autre">Autre document officiel</option>
                    </select>
                  </div>

                  {/* Compagnie / Émetteur */}
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                      Compagnie / Organisme
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: AXA, Sanlam, RMA..."
                      value={uploadDocProvider ?? ''}
                      onChange={(e) => setUploadDocProvider(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {/* Numéro de police / certificat */}
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                      N° Police / Certificat
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: POL-98421-MAR"
                      value={uploadDocPolicyNumber ?? ''}
                      onChange={(e) => setUploadDocPolicyNumber(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>

                  {/* Date d'expiration */}
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                      Date d'expiration *
                    </label>
                    <input
                      type="date"
                      value={uploadDocExpiry ?? ''}
                      onChange={(e) => setUploadDocExpiry(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                </div>

                {/* Téléversement fichier */}
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--gray-700)', display: 'block', marginBottom: '4px' }}>
                    Fichier justificatif (PDF ou Image, Max 10 Mo)
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setUploadDocFile(e.target.files?.[0] || null)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', fontSize: '0.85rem', background: '#f8fafc' }}
                  />
                  {uploadDocFile && (
                    <small style={{ color: '#111827', fontWeight: 600, display: 'block', marginTop: '4px' }}>
                      Fichier sélectionné : {uploadDocFile.name} ({(uploadDocFile.size / 1024).toFixed(0)} Ko)
                    </small>
                  )}
                </div>

                {/* Boutons d'action */}
                <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                  <button
                    type="button"
                    className="btn-table-cancel"
                    onClick={() => setIsUploadDocOpen(false)}
                    style={{ flex: 1, padding: '12px' }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingDoc}
                    style={{
                      flex: 2,
                      padding: '12px',
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: 700,
                      cursor: isSubmittingDoc ? 'not-allowed' : 'pointer',
                      opacity: isSubmittingDoc ? 0.7 : 1,
                    }}
                  >
                    {isSubmittingDoc ? 'Enregistrement en cours...' : 'Enregistrer le document'}
                  </button>
                </div>

              </div>
            </form>
          </div>
        </div>
      )}


      {/* ================= MODAL NOUVEAU CONDUCTEUR ================= */}
      {isAddDriverOpen && (
        <div
          className="modal-overlay active"
          id="modalCarAddDriver"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalCarAddDriver') setIsAddDriverOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '640px' }}>
            <button className="modal-close-btn" onClick={() => setIsAddDriverOpen(false)} aria-label="Fermer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill green" style={{ marginBottom: '6px', display: 'inline-block' }}>CRM Conducteur</span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Nouveau Conducteur / Client</h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>Enregistrez l'identité, le permis et le scoring du locataire.</p>
            </div>

            <form onSubmit={handleSubmitAddDriver} style={{ padding: '24px 28px 28px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Nom complet *</label>
                    <input
                      type="text"
                      placeholder="Ex: Youssef Tazi"
                      value={newDriverData.client_name ?? ''}
                      onChange={(e) => setNewDriverData({ ...newDriverData, client_name: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Téléphone WhatsApp *</label>
                    <input
                      type="text"
                      placeholder="+212 6 61 23 45 67"
                      value={newDriverData.client_phone ?? ''}
                      onChange={(e) => setNewDriverData({ ...newDriverData, client_phone: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Email</label>
                    <input
                      type="email"
                      placeholder="client@example.com"
                      value={newDriverData.client_email ?? ''}
                      onChange={(e) => setNewDriverData({ ...newDriverData, client_email: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>N° CIN / Passeport *</label>
                    <input
                      type="text"
                      placeholder="Ex: MA-89104"
                      value={newDriverData.cin_passport ?? ''}
                      onChange={(e) => setNewDriverData({ ...newDriverData, cin_passport: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Nationalité</label>
                    <input
                      type="text"
                      placeholder="Marocaine"
                      value={newDriverData.nationality ?? ''}
                      onChange={(e) => setNewDriverData({ ...newDriverData, nationality: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Véhicule souhaité</label>
                    <input
                      type="text"
                      placeholder="Toyota Land Cruiser"
                      value={newDriverData.preferred_car ?? ''}
                      onChange={(e) => setNewDriverData({ ...newDriverData, preferred_car: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Segment</label>
                    <select
                      value={newDriverData.segment ?? 'verified'}
                      onChange={(e) => setNewDriverData({ ...newDriverData, segment: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem', background: '#fff' }}
                    >
                      <option value="verified">Vérifié Tiki Guard</option>
                      <option value="vip">Conducteur VIP</option>
                      <option value="ticket">Infraction en cours</option>
                      <option value="blacklist">Blacklisté</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Notes & Scoring</label>
                  <input
                    type="text"
                    placeholder="Ex: Permis 10 ans · Client récurrent · RAS"
                    value={newDriverData.notes ?? ''}
                    onChange={(e) => setNewDriverData({ ...newDriverData, notes: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                  <button type="button" className="btn-table-cancel" onClick={() => setIsAddDriverOpen(false)} style={{ flex: 1, padding: '12px' }}>
                    Annuler
                  </button>
                  <button type="submit" style={{ flex: 2, padding: '12px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}>
                    Enregistrer le Conducteur
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL SAISIR PV RADAR ================= */}
      {isAddRadarOpen && (
        <div
          className="modal-overlay active"
          id="modalCarAddRadar"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalCarAddRadar') setIsAddRadarOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '640px' }}>
            <button className="modal-close-btn" onClick={() => setIsAddRadarOpen(false)} aria-label="Fermer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill alert" style={{ marginBottom: '6px', display: 'inline-block' }}>Infraction NARSA</span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>Saisir un PV Radar Reçu</h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>Enregistrez l'avis de contravention NARSA pour imputation légale.</p>
            </div>

            <form onSubmit={handleSubmitAddRadar} style={{ padding: '24px 28px 28px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>N° Avis / PV *</label>
                    <input
                      type="text"
                      placeholder="PV-NARSA-881902"
                      value={newRadarData.ticket_number ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, ticket_number: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Date & Heure du Flash *</label>
                    <input
                      type="datetime-local"
                      value={newRadarData.flash_datetime ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, flash_datetime: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Lieu du Radar Fixe *</label>
                    <input
                      type="text"
                      placeholder="Autoroute A1 (Casa → Rabat PK 42)"
                      value={newRadarData.location ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, location: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Montant (MAD) *</label>
                    <input
                      type="number"
                      placeholder="300"
                      value={newRadarData.amount ?? 300}
                      onChange={(e) => setNewRadarData({ ...newRadarData, amount: Number(e.target.value) })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Véhicule Flotte</label>
                    <input
                      type="text"
                      placeholder="Renault Clio 5"
                      value={newRadarData.vehicle_title ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, vehicle_title: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Immatriculation</label>
                    <input
                      type="text"
                      placeholder="73412-A-26"
                      value={newRadarData.registration_plate ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, registration_plate: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Conducteur Identifié *</label>
                    <input
                      type="text"
                      placeholder="Sarah Benjelloun"
                      value={newRadarData.driver_name ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, driver_name: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Réf. Contrat de Location</label>
                    <input
                      type="text"
                      placeholder="BK-CAR-795"
                      value={newRadarData.contract_ref ?? ''}
                      onChange={(e) => setNewRadarData({ ...newRadarData, contract_ref: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                  <button type="button" className="btn-table-cancel" onClick={() => setIsAddRadarOpen(false)} style={{ flex: 1, padding: '12px' }}>
                    Annuler
                  </button>
                  <button type="submit" style={{ flex: 2, padding: '12px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}>
                    Enregistrer l'Avis de Contravention
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL FICHE 360° CONDUCTEUR ================= */}
      {driver360ModalData && (
        <div
          className="modal-overlay active"
          id="modalDriver360"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalDriver360') setDriver360ModalData(null);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '680px' }}>
            <button className="modal-close-btn" onClick={() => setDriver360ModalData(null)} aria-label="Fermer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge-status-pill blue" style={{ marginBottom: '6px' }}>Fiche Conducteur 360°</span>
                <span className="badge-status-pill green" style={{ marginBottom: '6px' }}>Solvabilité Vérifiée</span>
              </div>
              <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                {driver360ModalData.driver?.client_name || 'Conducteur'}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>
                {driver360ModalData.driver?.nationality || 'Marocaine'} · Permis {driver360ModalData.driver?.cin_passport || '—'}
              </p>
            </div>

            <div style={{ padding: '20px 28px 28px' }}>
              {/* KPIs Driver */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
                <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Chiffre d'Affaires LTV</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>
                    {Number(driver360ModalData.driver?.total_spent || 0).toLocaleString('fr-FR')} MAD
                  </div>
                </div>
                <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Locations Effectuées</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', marginTop: '2px' }}>
                    {driver360ModalData.driver?.rentals_count || 1} contrat(s)
                  </div>
                </div>
                <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>PV Radars NARSA</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: (driver360ModalData.tickets?.length || 0) > 0 ? '#dc2626' : '#059669', marginTop: '2px' }}>
                    {driver360ModalData.tickets?.length || 0} infraction(s)
                  </div>
                </div>
              </div>

              {/* Coordonnées & Scoring */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#0f172a', fontWeight: 800 }}>Coordonnées & Documents</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.85rem' }}>
                  <div><strong>Téléphone :</strong> {driver360ModalData.driver?.client_phone || '—'}</div>
                  <div><strong>Email :</strong> {driver360ModalData.driver?.client_email || '—'}</div>
                  <div><strong>Véhicule favori :</strong> {driver360ModalData.driver?.preferred_car || 'Toyota Land Cruiser'}</div>
                  <div><strong>Statut VIP :</strong> {driver360ModalData.driver?.vip ? 'Oui (Client Privilège)' : 'Non'}</div>
                  <div style={{ gridColumn: 'span 2' }}><strong>Notes internes :</strong> {driver360ModalData.driver?.notes || 'RAS'}</div>
                </div>
              </div>

              {/* Infractions NARSA associées */}
              {driver360ModalData.tickets && driver360ModalData.tickets.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#dc2626', fontWeight: 800 }}>
                    Infractions & PV Radars Associés ({driver360ModalData.tickets.length})
                  </h4>
                  <div style={{ border: '1px solid #fecaca', borderRadius: '10px', overflow: 'hidden' }}>
                    {driver360ModalData.tickets.map((t, idx) => (
                      <div key={idx} style={{ padding: '10px 14px', background: '#fff5f5', borderBottom: idx < driver360ModalData.tickets.length - 1 ? '1px solid #fed7d7' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                        <div>
                          <strong>{t.ticket_number}</strong> · {t.location}
                          <span style={{ display: 'block', color: '#64748b', fontSize: '0.75rem' }}>{t.flash_datetime}</span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <strong style={{ color: '#dc2626' }}>{t.amount} MAD</strong>
                          <span style={{ display: 'block', color: t.status === 'en_attente' ? '#d97706' : '#059669', fontSize: '0.75rem', fontWeight: 700 }}>
                            {t.status === 'en_attente' ? 'À imputer' : 'Réglé CMI'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Boutons d'action */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <a
                  href={'https://wa.me/' + (driver360ModalData.driver?.client_phone || '').replace(/\D/g, '')}
                  target="_blank"
                  rel="noreferrer"
                  style={{ flex: 1, padding: '12px', background: '#059669', color: '#fff', borderRadius: '10px', fontWeight: 700, textAlign: 'center', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  Contacter via WhatsApp
                </a>
                <button
                  type="button"
                  className="btn-table-cancel"
                  onClick={() => setDriver360ModalData(null)}
                  style={{ flex: 1, padding: '12px' }}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL DÉTAILS CMI TIKI GUARD ================= */}
      {cmiDetailModalData && (
        <div
          className="modal-overlay active"
          id="modalCmiDetail"
          style={{ display: 'flex', zIndex: 9999 }}
          onClick={(e) => {
            if (e.target.id === 'modalCmiDetail') setCmiDetailModalData(null);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '640px' }}>
            <button className="modal-close-btn" onClick={() => setCmiDetailModalData(null)} aria-label="Fermer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill blue" style={{ marginBottom: '6px', display: 'inline-block' }}>Tiki Guard Séquestre CMI</span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Dossier Caution Contrat #{cmiDetailModalData.contract_ref}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>
                Empreinte bancaire de garantie enregistrée via le Centre Monétique Interbancaire.
              </p>
            </div>

            <div style={{ padding: '20px 28px 28px' }}>
              <div style={{ background: '#e0f2fe', border: '1.5px solid #d1d5db', borderRadius: '12px', padding: '18px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '0.8rem', color: '#000000', fontWeight: 700 }}>MONTANT EN SÉQUESTRE</span>
                  <span className="badge-status-pill green">Pré-autorisation Verrouillée</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#000000' }}>
                  {Number(cmiDetailModalData.deposit_amount || 10000).toLocaleString('fr-FR')} MAD
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.85rem', marginBottom: '20px' }}>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Conducteur au volant</span>
                  <strong style={{ color: '#0f172a', fontSize: '0.95rem' }}>{cmiDetailModalData.driver_name || 'Locataire'}</strong>
                </div>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Véhicule loué</span>
                  <strong style={{ color: '#0f172a', fontSize: '0.95rem' }}>{cmiDetailModalData.vehicle_title || 'Dacia Duster 4x4'}</strong>
                </div>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Code Autorisation CMI</span>
                  <strong style={{ color: '#111827', fontFamily: 'monospace' }}>{cmiDetailModalData.cmi_auth_code || 'CMI-AUTH-784192'}</strong>
                </div>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Banque & Carte Masquée</span>
                  <strong style={{ color: '#0f172a' }}>{cmiDetailModalData.bank_name || 'Attijariwafa Bank'} ({cmiDetailModalData.cmi_card_masked || '•••• 5142'})</strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  className="btn-dash-action"
                  onClick={() => handleViewReleaseCert(cmiDetailModalData.contract_ref)}
                  style={{ flex: 1, padding: '12px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 700 }}
                >
                  Télécharger Attestation Séquestre
                </button>
                <button
                  type="button"
                  className="btn-table-cancel"
                  onClick={() => setCmiDetailModalData(null)}
                  style={{ flex: 1, padding: '12px' }}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};