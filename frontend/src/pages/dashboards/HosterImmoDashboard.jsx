import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../../store';
import { apiClient, dashboardApi, messagesApi } from '../../services/api';
import { useRealtimeChat } from '../../hooks/useRealtimeChat';
import { formatPropertyImageUrl, getBackendOrigin } from '../../utils/imageHelper';

const getCurrentLocalDateTimeInput = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};


export const HosterImmoDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview, properties, calendar, pricing, bookings, photos, finances, interventions, messages, settings, crm
  const [propertySearch, setPropertySearch] = useState('');
  const [bookingFilterStatus, setBookingFilterStatus] = useState('all');
  const [pricingProp, setPricingProp] = useState('');
  const [pricingBasePrice, setPricingBasePrice] = useState(0);
  const [pricingWeekend, setPricingWeekend] = useState(20);
  const [pricingCleaning, setPricingCleaning] = useState(0);
  const [pricingWeeklyDiscount, setPricingWeeklyDiscount] = useState(10);
  const [pricingMonthlyDiscount, setPricingMonthlyDiscount] = useState(25);
  const [pricingSeasonalRules, setPricingSeasonalRules] = useState([]);
  const [isAddRuleModalOpen, setIsAddRuleModalOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDateLabel, setNewRuleDateLabel] = useState('');
  const [newRuleMarkupPct, setNewRuleMarkupPct] = useState(20);
  const [selectedCalProp, setSelectedCalProp] = useState('');
  const [calMonth, setCalMonth] = useState('Novembre 2026');
  const [calSummaryText, setCalSummaryText] = useState('Aucun hébergement configuré pour le moment.');
  const [calBlockStartDate, setCalBlockStartDate] = useState('');
  const [calBlockEndDate, setCalBlockEndDate] = useState('');
  const [calBlockReason, setCalBlockReason] = useState('');
  const [calImportUrl, setCalImportUrl] = useState('');
  const [calIcalExportUrl, setCalIcalExportUrl] = useState('');
  const [calDays, setCalDays] = useState([]);
  const [photosProp, setPhotosProp] = useState('');
  const [photosPropId, setPhotosPropId] = useState(null);
  const [hostPhotosList, setHostPhotosList] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const photoFileInputRef = useRef(null);
  const [interventionsFilter, setInterventionsFilter] = useState('all');
  const [interventionsSearch, setInterventionsSearch] = useState('');
  const [loadingInterventions, setLoadingInterventions] = useState(false);
  const interventionsAbortRef = useRef(null);
  const [isAddInterventionModalOpen, setIsAddInterventionModalOpen] = useState(false);
  const [newInterventionTitle, setNewInterventionTitle] = useState('');
  const [newInterventionPropId, setNewInterventionPropId] = useState('');
  const [newInterventionScheduledAt, setNewInterventionScheduledAt] = useState(() => getCurrentLocalDateTimeInput());
  const [newInterventionAssignee, setNewInterventionAssignee] = useState('Fatima (Gouvernante certifiée Tiki)');
  const [newInterventionType, setNewInterventionType] = useState('menage');
  const [newInterventionNotes, setNewInterventionNotes] = useState('');
  const [newInterventionCost, setNewInterventionCost] = useState('350');
  const [isSubmittingIntervention, setIsSubmittingIntervention] = useState(false);
  const [conversationsList, setConversationsList] = useState([]);
  const [selectedConvoId, setSelectedConvoId] = useState(null);
  const [convoMessages, setConvoMessages] = useState([]);
  const [newMsgText, setNewMsgText] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [unreadMessagesTotal, setUnreadMessagesTotal] = useState(0);
  const [dbStats, setDbStats] = useState(null);
  const [interventionsList, setInterventionsList] = useState([]);
  const [crmClientsList, setCrmClientsList] = useState([]);
  const [crmSummary, setCrmSummary] = useState(null);
  const [crmLeads, setCrmLeads] = useState([]);
  const [crmPipeline, setCrmPipeline] = useState(null);
  const [dgsnDeclarations, setDgsnDeclarations] = useState([]);
  const [isCreateLeadModalOpen, setIsCreateLeadModalOpen] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('+212 6');
  const [newLeadAmount, setNewLeadAmount] = useState(0);
  const [newLeadProperty, setNewLeadProperty] = useState('');
  const [newLeadStay, setNewLeadStay] = useState('');
  const [newLeadStage, setNewLeadStage] = useState('demande_whatsapp');
  const [newLeadNotes, setNewLeadNotes] = useState('');
  const [payoutsList, setPayoutsList] = useState([]);
  const [financeSummary, setFinanceSummary] = useState(null);
  const [nextPayout, setNextPayout] = useState(null);
  const [isEditRibModalOpen, setIsEditRibModalOpen] = useState(false);
  const [editingRibBank, setEditingRibBank] = useState('');
  const [editingRibHolder, setEditingRibHolder] = useState('');
  const [editingRibNumber, setEditingRibNumber] = useState('');
  const [isSavingRib, setIsSavingRib] = useState(false);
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
  const [newPropPhotoUrl, setNewPropPhotoUrl] = useState('');
  const [showPropUrlInput, setShowPropUrlInput] = useState(false);
  const [isSubmittingProperty, setIsSubmittingProperty] = useState(false);
  const isSubmittingPropertyRef = useRef(false);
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
    if (isSubmittingPropertyRef.current || isSubmittingProperty) {
      return;
    }
    if (!newPropTitle.trim()) {
      showToast("Veuillez renseigner le nom de l'hébergement");
      return;
    }

    isSubmittingPropertyRef.current = true;
    setIsSubmittingProperty(true);

    const hasLocalFiles = Array.isArray(newPropPhotoFiles) && newPropPhotoFiles.length > 0;
    const cleanExternalUrl = newPropPhotoUrl.trim();

    try {
      const res = await dashboardApi.createHostProperty({
        title: newPropTitle,
        city: newPropCity,
        type: newPropType,
        price: Number(newPropPrice) || 1400,
        capacity: Number(newPropCapacity) || 6,
        description: newPropDesc,
        amenities: newPropAmenities,
        ...(hasLocalFiles
          ? { skip_default_image: true }
          : cleanExternalUrl
          ? { image: cleanExternalUrl, gallery: [cleanExternalUrl] }
          : {}),
      });

      const createdPropertyId = res?.data?.id || res?.property?.id || res?.id;

      if (hasLocalFiles && createdPropertyId) {
        const formData = new FormData();
        newPropPhotoFiles.forEach((file) => {
          formData.append('photos[]', file);
        });
        formData.append('is_cover', '1');

        try {
          await dashboardApi.uploadHostPropertyPhotos(createdPropertyId, formData);
        } catch (uploadErr) {
          console.error('[handleAddPropertySubmit] Photo upload error:', uploadErr);
          const upMsg = uploadErr?.response?.data?.message || uploadErr?.message || "Échec de l'envoi de la photo";
          showToast(`Annonce créée, mais l'upload de la photo a échoué : ${upMsg}`, 'error');
          await loadAllHostData();
          return;
        }
      }

      showToast(res?.message || 'Annonce créée avec succès ! Elle est en cours de validation par la modération Tiki.');
      await loadAllHostData();
      setIsAddPropertyModalOpen(false);
      setNewPropTitle('');
      setNewPropSector('');
      setNewPropStreet('');
      setNewPropPrice('');
      setNewPropDesc('');
      setNewPropPhotoFiles([]);
      setNewPropPhotoUrl('');
      setShowPropUrlInput(false);
    } catch (err) {
      console.error('[handleCreateProperty] Error:', err);
      const errMsg = err?.response?.data?.message || err?.message || "Erreur lors de la création de l'annonce";
      showToast(errMsg, 'error');
    } finally {
      isSubmittingPropertyRef.current = false;
      setIsSubmittingProperty(false);
    }
  };

  const handleEditProperty = async (p) => {
    const currentTitle = p.title || p.name || '';
    const newTitle = window.prompt(`Modifier le titre du logement :`, currentTitle);
    if (newTitle === null) return;
    const cleanTitle = newTitle.trim() || currentTitle;

    const currentPrice = p.price || p.price_per_night || 1200;
    const newPrice = window.prompt(`Modifier le tarif par nuit pour "${cleanTitle}" (MAD) :`, currentPrice);
    if (newPrice === null || isNaN(Number(newPrice))) return;
    const cleanPrice = Number(newPrice);

    // 1. Mise à jour optimiste immédiate dans le state local
    setProperties((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? {
              ...item,
              title: cleanTitle,
              name: cleanTitle,
              price: cleanPrice,
              price_per_night: cleanPrice,
            }
          : item
      )
    );

    try {
      await dashboardApi.updateHostProperty(p.id, {
        title: cleanTitle,
        name: cleanTitle,
        price: cleanPrice,
        price_per_night: cleanPrice,
      });

      // Émission d'un événement global pour notifier SearchPage, HomePage et le store
      window.dispatchEvent(
        new CustomEvent('tiki:properties-updated', {
          detail: { id: p.id, title: cleanTitle, price: cleanPrice },
        })
      );

      showToast(`Annonce "${cleanTitle}" mise à jour en base MySQL !`);
      if (pricingProp === currentTitle || pricingProp === cleanTitle || (p.title && pricingProp && pricingProp.includes(p.title))) {
        setPricingBasePrice(cleanPrice);
      }
      await loadAllHostData();
    } catch (err) {
      console.error('[handleEditProperty] Error:', err);
      showToast("Erreur lors de la mise à jour de l'annonce", 'error');
      await loadAllHostData();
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
      const res = await dashboardApi.togglePropertyStatus(id);
      showToast(res?.message || `Statut de l'annonce mis à jour en base MySQL !`);
      await loadAllHostData();
    } catch (e) {
      console.error('[handleTogglePropertyStatus] Error:', e);
      const errMsg = e?.response?.data?.message || e?.message || "Erreur lors de la mise à jour du statut";
      showToast(errMsg, "error");
    }
  };

  const fetchCalendarData = async (propIdOrName, monthStr) => {
    try {
      let targetId = propIdOrName;
      if (typeof propIdOrName === 'string') {
        const found = properties.find((p) => (p.title || p.name) === propIdOrName);
        if (found) targetId = found.id;
      }
      if (!targetId && properties.length > 0) {
        targetId = properties[0].id;
      }

      const res = await dashboardApi.getHostCalendar(targetId, monthStr || calMonth);
      if (res && res.days && Array.isArray(res.days)) {
        setCalDays(res.days);
      }
      if (res && res.summary && res.summary.text) {
        setCalSummaryText(res.summary.text);
      }
      if (res && res.month_label) {
        setCalMonth(res.month_label);
      }
      if (res && res.ical_export_url) {
        setCalIcalExportUrl(res.ical_export_url);
      }
      if (res && res.blocks) {
        setCalendarBlocks(res.blocks);
      }
    } catch (e) {
      console.warn('[HosterImmo] Erreur chargement calendrier MySQL:', e);
    }
  };

  const handleCalPropertyChange = (val) => {
    setSelectedCalProp(val);
    fetchCalendarData(val, calMonth);
  };

  const handlePrevMonth = () => {
    const nextM = calMonth.includes('Novembre') ? 'Octobre 2026' : (calMonth.includes('Décembre') ? 'Novembre 2026' : 'Novembre 2026');
    setCalMonth(nextM);
    fetchCalendarData(selectedCalProp, nextM);
  };

  const handleNextMonth = () => {
    const nextM = calMonth.includes('Octobre') ? 'Novembre 2026' : (calMonth.includes('Novembre') ? 'Décembre 2026' : 'Décembre 2026');
    setCalMonth(nextM);
    fetchCalendarData(selectedCalProp, nextM);
  };

  const handleDayClick = async (d) => {
    if (d.status === 'booked') {
      showToast(`Date ${d.day} réservée par ${d.label} (${d.booking_reference || 'Réservation confirmée'})`);
      return;
    }
    const propObj = properties.find((p) => (p.title || p.name) === selectedCalProp) || properties[0];
    const targetPropId = propObj?.id || 1;

    try {
      const res = await dashboardApi.toggleHostCalendarDay(targetPropId, {
        date: d.date || `2026-11-${String(d.day).padStart(2, '0')}`,
        day: d.day,
        month: calMonth,
      });
      showToast(res?.message || 'Disponibilité mise à jour avec succès !');
      await fetchCalendarData(selectedCalProp, calMonth);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de la mise à jour de la disponibilité";
      showToast(msg, 'error');
    }
  };

  const handleBlockPeriod = async () => {
    const dates = window.prompt("Période à bloquer (ex: 2026-11-20 au 2026-11-22) :", "2026-11-20 au 2026-11-22");
    if (!dates) return;
    const reason = window.prompt("Motif du blocage :", "Maintenance & Travaux");
    const propObj = properties.find((p) => (p.title || p.name) === selectedCalProp) || properties[0];
    const targetPropId = propObj?.id || 1;

    try {
      const res = await dashboardApi.blockHostCalendarDates(targetPropId, {
        start_date: '2026-11-20',
        end_date: '2026-11-22',
        reason: reason || 'Travaux de rénovation',
      });
      showToast(res?.message || `Période bloquée avec succès en base MySQL : ${reason || 'Travaux'}`);
      await fetchCalendarData(selectedCalProp, calMonth);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors du blocage de la période";
      showToast(msg, 'error');
    }
  };

  const handleConfirmBlockDates = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!calBlockStartDate || !calBlockEndDate) {
      showToast("Veuillez renseigner les dates d'arrivée et de départ", 'error');
      return;
    }
    const propObj = properties.find((p) => (p.title || p.name) === selectedCalProp) || properties[0];
    const targetPropId = propObj?.id || 1;

    try {
      const res = await dashboardApi.blockHostCalendarDates(targetPropId, {
        start_date: calBlockStartDate,
        end_date: calBlockEndDate,
        reason: calBlockReason || "Bloqué manuellement par l'hôte",
      });
      showToast(res?.message || 'Période bloquée avec succès en base MySQL !');
      await fetchCalendarData(selectedCalProp, calMonth);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors du blocage des dates";
      showToast(msg, 'error');
    }
  };

  const handleImportIcal = async () => {
    if (!calImportUrl.trim()) {
      showToast("Veuillez renseigner une URL iCal valide (ex: Airbnb, Booking.com)", 'error');
      return;
    }
    const propObj = properties.find((p) => (p.title || p.name) === selectedCalProp) || properties[0];
    const targetPropId = propObj?.id || 1;

    try {
      const res = await dashboardApi.importHostIcal(targetPropId, {
        ical_url: calImportUrl.trim(),
      });
      showToast(res?.message || "Synchronisation iCal externe réussie !");
      setCalImportUrl('');
      await fetchCalendarData(selectedCalProp, calMonth);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de l'importation iCal";
      showToast(msg, 'error');
    }
  };

  useEffect(() => {
    if (activeTab === 'calendar') {
      fetchCalendarData(selectedCalProp, calMonth);
    }
  }, [activeTab]);

  const fetchPricingData = async (propIdOrName) => {
    try {
      let targetId = propIdOrName;
      if (typeof propIdOrName === 'string') {
        const found = properties.find((p) => 
          (p.title || p.name) === propIdOrName ||
          (p.title && propIdOrName && (p.title.includes(propIdOrName) || propIdOrName.includes(p.title)))
        );
        if (found) targetId = found.id;
      }
      if (!targetId && properties.length > 0) {
        targetId = properties[0].id;
      }
      if (!targetId) targetId = 1;

      const res = await dashboardApi.getHostPricing(targetId);
      if (res && res.pricing) {
        if (res.pricing.base_price !== undefined) setPricingBasePrice(Number(res.pricing.base_price));
        if (res.pricing.weekend_increase_pct !== undefined) setPricingWeekend(Number(res.pricing.weekend_increase_pct));
        if (res.pricing.cleaning_fee !== undefined) setPricingCleaning(Number(res.pricing.cleaning_fee));
        if (res.pricing.weekly_discount_pct !== undefined) setPricingWeeklyDiscount(Number(res.pricing.weekly_discount_pct));
        if (res.pricing.monthly_discount_pct !== undefined) setPricingMonthlyDiscount(Number(res.pricing.monthly_discount_pct));
      }
      if (res && Array.isArray(res.seasonal_rules)) {
        setPricingSeasonalRules(res.seasonal_rules);
      }
      if (res && res.property && (res.property.title || res.property.name)) {
        setPricingProp(res.property.title || res.property.name);
      }
    } catch (e) {
      console.warn('[fetchPricingData] Erreur:', e);
    }
  };

  const handlePricingPropChange = (val) => {
    setPricingProp(val);
    fetchPricingData(val);
  };

  useEffect(() => {
    if (activeTab === 'pricing') {
      fetchPricingData(pricingProp);
    }
  }, [activeTab]);

  const handleSavePricing = async () => {
    try {
      const propObj = properties.find((p) => (p.title || p.name) === pricingProp) || properties[0];
      const targetPropId = propObj?.id || 1;

      const res = await dashboardApi.updateHostPricing(targetPropId, {
        property_id: targetPropId,
        property_name: pricingProp,
        base_price: Number(pricingBasePrice) || 1200,
        weekend_increase_pct: Number(pricingWeekend) || 20,
        cleaning_fee: Number(pricingCleaning) || 400,
        weekly_discount_pct: Number(pricingWeeklyDiscount) || 10,
        monthly_discount_pct: Number(pricingMonthlyDiscount) || 25,
        seasonal_rules: pricingSeasonalRules,
      });

      showToast(res?.message || `Grille tarifaire de "${pricingProp}" enregistrée avec succès en base MySQL !`);
      await loadAllHostData();
    } catch (err) {
      console.error('[handleSavePricing] Error:', err);
      const errMsg = err?.response?.data?.message || err?.message || "Erreur lors de l'enregistrement des tarifs";
      showToast(errMsg, 'error');
    }
  };

  const handleToggleSeasonalRule = async (ruleId) => {
    try {
      const propObj = properties.find((p) => (p.title || p.name) === pricingProp) || properties[0];
      const targetPropId = propObj?.id || 1;

      const res = await dashboardApi.toggleHostPricingRule(targetPropId, ruleId);
      if (res?.seasonal_rules) {
        setPricingSeasonalRules(res.seasonal_rules);
      } else {
        setPricingSeasonalRules(prev => prev.map(r => r.id === ruleId ? { ...r, status: r.status === 'active' ? 'inactive' : 'active' } : r));
      }
      showToast(res?.message || 'Statut de la règle saisonnière mis à jour.');
    } catch (err) {
      console.error('[handleToggleSeasonalRule] Error:', err);
      showToast("Erreur lors de la modification de la règle", 'error');
    }
  };

  const handleAddSeasonalRuleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const name = newRuleName.trim();
    if (!name) {
      showToast("Veuillez renseigner le nom de la règle (ex: Ramadan & Aïd)", 'error');
      return;
    }
    try {
      const propObj = properties.find((p) => (p.title || p.name) === pricingProp) || properties[0];
      const targetPropId = propObj?.id || 1;

      const res = await dashboardApi.addHostPricingRule(targetPropId, {
        name,
        date_label: newRuleDateLabel.trim() || 'Période personnalisée',
        markup_pct: Number(newRuleMarkupPct) || 20,
        status: 'active',
      });

      if (res?.seasonal_rules) {
        setPricingSeasonalRules(res.seasonal_rules);
      }
      showToast(res?.message || `Règle "${name}" ajoutée avec succès !`);
      setIsAddRuleModalOpen(false);
      setNewRuleName('');
      setNewRuleDateLabel('');
      setNewRuleMarkupPct(20);
    } catch (err) {
      console.error('[handleAddSeasonalRuleSubmit] Error:', err);
      showToast("Erreur lors de l'ajout de la règle", 'error');
    }
  };

  const fetchPhotosData = async (propIdOrName) => {
    try {
      setLoadingPhotos(true);
      let targetId = propIdOrName;
      if (typeof propIdOrName === 'string') {
        const found = properties.find((p) => 
          (p.title || p.name) === propIdOrName ||
          (p.title && propIdOrName && (p.title.includes(propIdOrName) || propIdOrName.includes(p.title)))
        );
        if (found) targetId = found.id;
      }
      if (!targetId && properties.length > 0) {
        targetId = properties[0].id;
      }
      if (!targetId) targetId = 1;

      setPhotosPropId(targetId);
      const res = await dashboardApi.getHostPropertyPhotos(targetId);
      if (res && Array.isArray(res.photos)) {
        setHostPhotosList(res.photos);
      } else {
        setHostPhotosList([]);
      }
      if (res && res.property && (res.property.title || res.property.name)) {
        setPhotosProp(res.property.title || res.property.name);
      }
    } catch (e) {
      console.warn('[fetchPhotosData] Erreur:', e);
    } finally {
      setLoadingPhotos(false);
    }
  };

  const handlePhotosPropChange = (val) => {
    fetchPhotosData(val);
  };

  useEffect(() => {
    if (activeTab === 'photos') {
      fetchPhotosData(photosPropId || photosProp);
    }
  }, [activeTab]);

  const handleUploadPhotoFiles = async (files) => {
    if (!files || files.length === 0) return;
    const targetPropId = photosPropId || (properties.find(p => (p.title || p.name) === photosProp)?.id || properties[0]?.id || 1);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('photos[]', files[i]);
    }

    setIsUploadingPhoto(true);
    try {
      const res = await dashboardApi.uploadHostPropertyPhotos(targetPropId, formData);
      showToast(res?.message || `${files.length} photo(s) importée(s) avec succès !`);
      await fetchPhotosData(targetPropId);
      await loadAllHostData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de l'import des photos";
      showToast(msg, 'error');
    } finally {
      setIsUploadingPhoto(false);
      if (photoFileInputRef.current) photoFileInputRef.current.value = '';
    }
  };

  const handleSetCoverPhoto = async (photoId) => {
    const targetPropId = photosPropId || (properties.find(p => (p.title || p.name) === photosProp)?.id || properties[0]?.id || 1);
    try {
      const res = await dashboardApi.setHostPropertyCoverPhoto(targetPropId, photoId);
      showToast(res?.message || 'Photo définie comme couverture principale !');
      await fetchPhotosData(targetPropId);
      await loadAllHostData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors du changement de couverture";
      showToast(msg, 'error');
    }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cette photo de la galerie ?')) {
      return;
    }
    const targetPropId = photosPropId || (properties.find(p => (p.title || p.name) === photosProp)?.id || properties[0]?.id || 1);
    try {
      const res = await dashboardApi.deleteHostPropertyPhoto(targetPropId, photoId);
      showToast(res?.message || 'Photo supprimée avec succès !');
      await fetchPhotosData(targetPropId);
      await loadAllHostData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de la suppression de la photo";
      showToast(msg, 'error');
    }
  };

  const handleAddPhotoUrl = async () => {
    const url = window.prompt("Entrez l'URL de l'image (JPG, PNG ou WEBP) :", "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80");
    if (!url || !url.trim()) return;
    const label = window.prompt("Légende / nom de la photo (ex: Salon principal, Terrasse rooftop) :", "Pièce principale");
    const targetPropId = photosPropId || (properties.find(p => (p.title || p.name) === photosProp)?.id || properties[0]?.id || 1);

    setIsUploadingPhoto(true);
    try {
      const res = await dashboardApi.uploadHostPropertyPhotos(targetPropId, {
        url: url.trim(),
        label: label ? label.trim() : null,
      });
      showToast(res?.message || 'Photo ajoutée avec succès !');
      await fetchPhotosData(targetPropId);
      await loadAllHostData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de l'ajout de la photo";
      showToast(msg, 'error');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveRibModal = async (e) => {
    e.preventDefault();
    const clean = editingRibNumber.replace(/\D/g, '');
    if (clean.length !== 24) {
      showToast(`Le RIB bancaire marocain doit comporter 24 chiffres (actuel : ${clean.length} chiffres)`, 'error');
      return;
    }
    setIsSavingRib(true);
    try {
      const res = await dashboardApi.updateHostRib({
        bank_name: editingRibBank,
        account_holder: editingRibHolder,
        rib: clean,
      });
      showToast(res?.data?.message || res?.message || 'Coordonnées bancaires et RIB mis à jour avec succès !');
      setHostBankName(editingRibBank);
      setHostRibHolder(editingRibHolder);
      setHostRibNumber(editingRibNumber);
      setIsEditRibModalOpen(false);
      await loadAllHostData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Erreur lors de la mise à jour du RIB';
      showToast(msg, 'error');
    } finally {
      setIsSavingRib(false);
    }
  };

  const handleDownloadStatement = () => {
    const url = dashboardApi.getHostStatementUrl();
    window.open(url, '_blank');
    showToast('Ouverture du relevé bancaire PDF...');
  };

  const handleDownloadSlip = async (payoutId, ref) => {
    try {
      showToast(`Génération du bordereau PDF ${ref || ''}...`);
      const htmlContent = await apiClient.get(`/host/finances/payouts/${payoutId}/slip`, {
        responseType: 'text',
      });
      const printWin = window.open('', '_blank', 'width=920,height=780');
      if (printWin) {
        printWin.document.open();
        printWin.document.write(htmlContent);
        printWin.document.close();
        setTimeout(() => {
          try {
            printWin.focus();
            printWin.print();
          } catch (_) {}
        }, 350);
      } else {
        const url = dashboardApi.getHostPayoutSlipUrl(payoutId);
        window.open(url, '_blank');
      }
    } catch (err) {
      showToast(err?.message || `Impossible de générer le bordereau ${ref || ''}`, 'error');
    }
  };

  const fetchInterventionsData = async (search = interventionsSearch, status = interventionsFilter) => {
    // 1. Annulation de la requête précédente si toujours en attente (évite les conflits et empilements)
    if (interventionsAbortRef.current) {
      try {
        interventionsAbortRef.current.abort();
      } catch (_) {}
    }
    const controller = new AbortController();
    interventionsAbortRef.current = controller;

    setLoadingInterventions(true);
    try {
      const res = await dashboardApi.getHostInterventions(
        { search, status },
        { signal: controller.signal }
      );
      if (res && Array.isArray(res.interventions)) {
        setInterventionsList(res.interventions);
      }
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED' && err?.message !== 'canceled') {
        console.warn('[fetchInterventionsData] Error:', err);
      }
    } finally {
      if (interventionsAbortRef.current === controller) {
        setLoadingInterventions(false);
      }
    }
  };

  // Chargement à la demande & Debounce propre de 300ms sur la recherche/filtres
  useEffect(() => {
    if (activeTab === 'interventions') {
      const timer = setTimeout(() => {
        fetchInterventionsData(interventionsSearch, interventionsFilter);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [activeTab, interventionsSearch, interventionsFilter]);

  const handleCreateInterventionSubmit = async (e) => {
    e.preventDefault();
    if (!newInterventionTitle.trim()) {
      showToast("Veuillez renseigner l'intitulé de l'intervention", 'error');
      return;
    }
    const propId = newInterventionPropId || properties[0]?.id || 1;
    setIsSubmittingIntervention(true);
    try {
      const res = await dashboardApi.createHostIntervention({
        property_id: propId,
        title: newInterventionTitle.trim(),
        scheduled_at: newInterventionScheduledAt,
        assignee: newInterventionAssignee.trim(),
        type: newInterventionType,
        notes: newInterventionNotes.trim(),
        cost: Number(newInterventionCost) || 0,
      });
      showToast(res?.data?.message || res?.message || 'Intervention planifiée avec succès !');
      setIsAddInterventionModalOpen(false);
      setNewInterventionTitle('');
      setNewInterventionNotes('');
      await fetchInterventionsData(interventionsSearch, interventionsFilter);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de la planification de l'intervention";
      showToast(msg, 'error');
    } finally {
      setIsSubmittingIntervention(false);
    }
  };

  const handleToggleIntervention = async (item) => {
    try {
      const res = await dashboardApi.toggleInterventionStatus(item.id);
      const label = res?.data?.status_label || res?.status_label || (item.status === 'termine' ? 'À faire' : 'Terminé');
      showToast(`Statut mis à jour : ${label}`);
      await fetchInterventionsData(interventionsSearch, interventionsFilter);
    } catch (e) {
      console.error('API Error toggle intervention', e);
      showToast("Erreur lors de la mise à jour du statut", "error");
    }
  };

  const handleDeleteIntervention = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cette intervention ?')) return;
    try {
      const res = await dashboardApi.deleteHostIntervention(id);
      showToast(res?.data?.message || res?.message || 'Intervention supprimée avec succès !');
      await fetchInterventionsData(interventionsSearch, interventionsFilter);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Erreur lors de la suppression de l'intervention";
      showToast(msg, 'error');
    }
  };

  const handleExportInterventionsCsv = () => {
    const url = dashboardApi.getHostInterventionsExportUrl({
      search: interventionsSearch,
      status: interventionsFilter,
    });
    window.open(url, '_blank');
    showToast('Export CSV des interventions en cours...');
  };

  const handleAddCrmClient = async () => {
    const name = window.prompt("Nom complet du voyageur :", "Thomas Laurent");
    if (!name) return;
    const cin = window.prompt("N° Passeport ou CIN :", "FB992144");
    const phone = window.prompt("Numéro Téléphone / WhatsApp :", "+33 6 12 34 56 78");
    try {
      await dashboardApi.createHostCrmClient({
        client_name: name,
        cin_passport: cin || 'AA123456',
        nationality: 'Française',
        client_email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        client_phone: phone || '+33 6 12 34 56 78',
        vip: false,
        dgsn_status: 'conforme',
        total_spent: 6000
      });
      showToast(`Fiche DGSN de ${name} enregistrée en base MySQL !`);
      fetchCrmData();
    } catch (err) {
      showToast("Erreur lors de l'enregistrement de la fiche client", 'error');
    }
  };

  const handleRemindLead = async (leadId) => {
    try {
      const res = await dashboardApi.remindHostCrmLead(leadId);
      showToast(res?.message || 'Relance WhatsApp enregistrée !', 'success');
      fetchCrmData();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Erreur lors de la relance', 'error');
    }
  };

  const handleAdvanceLeadStage = async (leadId, nextStage) => {
    try {
      const res = await dashboardApi.updateHostCrmLeadStage(leadId, nextStage);
      showToast(res?.message || 'Étape du lead mise à jour !', 'success');
      fetchCrmData();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Erreur lors de la mise à jour', 'error');
    }
  };

  const handleCreateLead = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newLeadName || !newLeadName.trim()) {
      showToast('Le nom du prospect est obligatoire.', 'error');
      return;
    }
    if (!newLeadPhone || newLeadPhone.trim().length < 6) {
      showToast('Le numéro WhatsApp de contact est obligatoire.', 'error');
      return;
    }
    try {
      const selectedPropTitle = newLeadProperty || (properties[0]?.title || properties[0]?.name || 'Logement Tiki');
      const res = await dashboardApi.createHostCrmLead({
        client_name: newLeadName.trim(),
        client_phone: newLeadPhone.trim(),
        property_title: selectedPropTitle,
        stay_details: (newLeadStay || '').trim() || 'Séjour en direct WhatsApp',
        amount: Number(newLeadAmount) || 0,
        stage: newLeadStage || 'demande_whatsapp',
        notes: newLeadNotes || '',
      });
      showToast(res?.message || 'Lead direct enregistré en base MySQL !', 'success');
      setIsCreateLeadModalOpen(false);
      setNewLeadName('');
      setNewLeadPhone('+212 6');
      setNewLeadAmount(0);
      setNewLeadStay('');
      setNewLeadNotes('');
      await fetchCrmData();
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Erreur lors de la création du lead', 'error');
    }
  };

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingBank, setSavingBank] = useState(false);

  // Sauvegarde dédiée du profil hôte (PUT /api/host/settings/profile)
  const handleSaveHostProfile = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!hostSettingsName || !hostSettingsName.trim()) {
      showToast('Le nom complet est obligatoire.', 'error');
      return;
    }
    if (!hostSettingsEmail || !hostSettingsEmail.trim()) {
      showToast("L'email de notification est obligatoire.", 'error');
      return;
    }
    if (!hostSettingsPhone || !hostSettingsPhone.trim()) {
      showToast('Le numéro de téléphone / WhatsApp est obligatoire.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await dashboardApi.updateHostProfile({
        name: hostSettingsName.trim(),
        notification_email: hostSettingsEmail.trim(),
        phone: hostSettingsPhone.trim()
      });
      const updated = res?.profile || res?.data?.profile;
      if (updated) {
        if (updated.name) setHostSettingsName(updated.name);
        if (updated.email || updated.notification_email) setHostSettingsEmail(updated.notification_email || updated.email);
        if (updated.phone) setHostSettingsPhone(updated.phone);
      }
      showToast(res?.message || 'Profil hôte mis à jour avec succès !');
    } catch (err) {
      console.error('API Error save host profile', err);
      const msg = err?.response?.data?.message || "Erreur lors de l'enregistrement du profil";
      showToast(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Sauvegarde dédiée des coordonnées bancaires & RIB (PUT /api/host/settings/bank-account)
  const handleSaveHostBankAccount = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const clean = (hostRibNumber || '').replace(/\s+/g, '').replace(/[^0-9]/g, '');
    if (!hostBankName || !hostBankName.trim()) {
      showToast('Veuillez sélectionner votre banque marocaine.', 'error');
      return;
    }
    if (!hostRibHolder || !hostRibHolder.trim()) {
      showToast('Le titulaire du compte bancaire est obligatoire.', 'error');
      return;
    }
    if (clean.length !== 24) {
      showToast(`Le RIB bancaire marocain doit comporter exactement 24 chiffres (actuel : ${clean.length}).`, 'error');
      return;
    }

    setSavingBank(true);
    try {
      const res = await dashboardApi.updateHostBankAccount({
        bank_name: hostBankName.trim(),
        account_holder: hostRibHolder.trim(),
        rib: hostRibNumber.trim()
      });
      const bankData = res?.bank_account || res?.profile;
      if (bankData) {
        if (bankData.bank_name) setHostBankName(bankData.bank_name);
        if (bankData.account_holder || bankData.rib_holder) setHostRibHolder(bankData.account_holder || bankData.rib_holder);
        if (bankData.rib) setHostRibNumber(bankData.rib);

        // Répercussion immédiate sur la section "Revenus & Versements"
        setEditingRibBank(bankData.bank_name);
        setEditingRibHolder(bankData.account_holder || bankData.rib_holder);
        setEditingRibNumber(bankData.rib);
        setNextPayout(prev => prev ? {
          ...prev,
          bank_name: bankData.bank_name,
          account_holder: bankData.account_holder || bankData.rib_holder,
          rib: bankData.rib,
          rib_masked: bankData.rib_masked || prev.rib_masked
        } : prev);
      }
      showToast(res?.message || 'Coordonnées bancaires et RIB enregistrés avec succès !');
    } catch (err) {
      console.error('API Error save bank account', err);
      const msg = err?.response?.data?.message || "Erreur lors de l'enregistrement du RIB";
      showToast(msg, 'error');
    } finally {
      setSavingBank(false);
    }
  };

  const handleSaveProfile = handleSaveHostBankAccount;
  const [hostSettingsName, setHostSettingsName] = useState(user?.name || '');
  const [hostSettingsEmail, setHostSettingsEmail] = useState(user?.email || '');
  const [hostSettingsPhone, setHostSettingsPhone] = useState('');
  const [hostBankName, setHostBankName] = useState('');
  const [hostRibHolder, setHostRibHolder] = useState(user?.name || '');
  const [hostRibNumber, setHostRibNumber] = useState('');
  const [crmSearch, setCrmSearch] = useState('');
  const [crmSegmentFilter, setCrmSegmentFilter] = useState('all');
  // Annonces Immobilières (chargées depuis MySQL via /api/host/immo/dashboard)
  const [properties, setProperties] = useState([]);

  // Réservations V1.1 (chargées depuis MySQL via /api/host/immo/dashboard)
  const [bookings, setBookings] = useState([]);

  // Chargement allégé au montage : uniquement la vue d'ensemble et les annonces de base
  const loadAllHostData = async () => {
    try {
      const [immoRes, propsRes] = await Promise.allSettled([
        dashboardApi.getHostImmoDashboard(),
        dashboardApi.getHostProperties()
      ]);

      if (propsRes.status === 'fulfilled' && propsRes.value) {
        const pList = propsRes.value?.properties || propsRes.value?.data || (Array.isArray(propsRes.value) ? propsRes.value : null);
        if (Array.isArray(pList)) {
          const deduped = Array.from(new Map(pList.map((item) => [item.id, item])).values());
          setProperties(deduped);
          if (deduped.length > 0) {
            const firstTitle = deduped[0].title || deduped[0].name || '';
            setSelectedCalProp(prev => (!prev ? firstTitle : prev));
            setPricingProp(prev => (!prev ? firstTitle : prev));
            setPhotosProp(prev => (!prev ? firstTitle : prev));
          } else {
            setSelectedCalProp('');
            setPricingProp('');
            setPhotosProp('');
            setCalDays([]);
            setCalSummaryText('Aucun hébergement configuré pour le moment.');
          }
        }
      } else if (immoRes.status === 'fulfilled' && immoRes.value) {
        if (Array.isArray(immoRes.value.properties)) {
          const pList = immoRes.value.properties;
          setProperties(pList);
          if (pList.length > 0) {
            const firstTitle = pList[0].title || pList[0].name || '';
            setSelectedCalProp(prev => (!prev ? firstTitle : prev));
            setPricingProp(prev => (!prev ? firstTitle : prev));
            setPhotosProp(prev => (!prev ? firstTitle : prev));
          } else {
            setSelectedCalProp('');
            setPricingProp('');
            setPhotosProp('');
            setCalDays([]);
            setCalSummaryText('Aucun hébergement configuré pour le moment.');
          }
        }
      }

      if (immoRes.status === 'fulfilled' && immoRes.value) {
        const res = immoRes.value;
        if (!propsRes.value && Array.isArray(res.properties)) setProperties(res.properties);
        setBookings(Array.isArray(res.bookings) ? res.bookings : []);
        if (res.stats) setDbStats(res.stats);
        if (res.host) {
          if (res.host.name) setHostSettingsName(res.host.name);
          if (res.host.email) setHostSettingsEmail(res.host.email);
          if (res.host.phone) setHostSettingsPhone(res.host.phone);
        }
      }

      // Synchronisation immédiate des paramètres & profil hôte depuis MySQL
      fetchProfileData();
    } catch (err) {
      console.warn('API Host Immo: chargement vide pour ce compte', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setProperties([]);
    setBookings([]);
    setConversationsList([]);
    setInterventionsList([]);
    loadAllHostData();
  }, [user?.id]);

  // Chargement à la demande de l'onglet Finances & Versements
  const fetchFinancesData = async () => {
    try {
      const res = await dashboardApi.getHostFinances();
      if (res) {
        if (res.payouts) setPayoutsList(res.payouts);
        if (res.summary) setFinanceSummary(res.summary);
        if (res.next_payout) {
          setNextPayout(res.next_payout);
          if (res.next_payout.bank_name) {
            setHostBankName(res.next_payout.bank_name);
            setEditingRibBank(res.next_payout.bank_name);
          }
          if (res.next_payout.account_holder) {
            setHostRibHolder(res.next_payout.account_holder);
            setEditingRibHolder(res.next_payout.account_holder);
          }
          if (res.next_payout.rib) {
            setHostRibNumber(res.next_payout.rib);
            setEditingRibNumber(res.next_payout.rib);
          }
        }
      }
    } catch (e) {
      console.warn('[HosterImmo] Erreur chargement finances:', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'finances') {
      fetchFinancesData();
    }
  }, [activeTab]);

  // Chargement à la demande de l'onglet Mini CRM Voyageurs & Fiches DGSN (1 seule requête optimisée)
  const fetchCrmData = async () => {
    try {
      const res = await dashboardApi.getHostCrmDashboard({ search: crmSearch, segment: crmSegmentFilter });
      if (res) {
        if (res.summary) setCrmSummary(res.summary);
        if (Array.isArray(res.clients)) setCrmClientsList(res.clients);
        if (Array.isArray(res.leads)) setCrmLeads(res.leads);
        if (res.pipeline) setCrmPipeline(res.pipeline);
        if (Array.isArray(res.declarations)) setDgsnDeclarations(res.declarations);
      }
    } catch (e) {
      console.warn('[HosterImmo] Erreur chargement CRM unifié, bascule:', e);
      try {
        const [summaryRes, clientsRes, leadsRes, dgsnRes] = await Promise.allSettled([
          dashboardApi.getHostCrmSummary(),
          dashboardApi.getHostCrmClients({ search: crmSearch, segment: crmSegmentFilter }),
          dashboardApi.getHostCrmLeads(),
          dashboardApi.getHostDgsnRegister()
        ]);
        if (summaryRes.status === 'fulfilled' && summaryRes.value?.summary) setCrmSummary(summaryRes.value.summary);
        if (clientsRes.status === 'fulfilled' && clientsRes.value?.clients) setCrmClientsList(clientsRes.value.clients);
        if (leadsRes.status === 'fulfilled') {
          if (leadsRes.value?.leads) setCrmLeads(leadsRes.value.leads);
          if (leadsRes.value?.pipeline) setCrmPipeline(leadsRes.value.pipeline);
        }
        if (dgsnRes.status === 'fulfilled' && dgsnRes.value?.declarations) setDgsnDeclarations(dgsnRes.value.declarations);
      } catch (_) {}
    }
  };

  useEffect(() => {
    if (activeTab === 'crm' || activeTab === 'clients') {
      fetchCrmData();
    }
  }, [activeTab, crmSegmentFilter]);

  // Chargement à la demande des Paramètres & Profil (GET /api/host/settings)
  const fetchProfileData = async () => {
    try {
      const res = await dashboardApi.getHostSettings();
      const p = res?.settings?.profile || res?.profile;
      if (p) {
        if (p.name) setHostSettingsName(p.name);
        if (p.notification_email || p.email) setHostSettingsEmail(p.notification_email || p.email);
        if (p.phone) setHostSettingsPhone(p.phone);
      }
      const b = res?.settings?.bank_account || res?.profile;
      if (b) {
        if (b.bank_name) setHostBankName(b.bank_name);
        if (b.account_holder || b.rib_holder) setHostRibHolder(b.account_holder || b.rib_holder);
        if (b.rib) setHostRibNumber(b.rib);
      }
    } catch (e) {
      console.warn('[HosterImmo] Erreur chargement profil:', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'settings') {
      fetchProfileData();
    }
  }, [activeTab]);

  // Chargement des conversations réelles de l'hôte (GET /api/host/messages/conversations)
  const fetchHostConversations = async () => {
    try {
      const res = await messagesApi.getHostConversations();
      const list = res?.conversations || (Array.isArray(res) ? res : []);
      setConversationsList(list);
      if (res?.unread_total !== undefined) {
        setUnreadMessagesTotal(res.unread_total);
      } else {
        const totalU = list.reduce((acc, c) => acc + (c.unread_count || 0), 0);
        setUnreadMessagesTotal(totalU);
      }
      if (list.length > 0) {
        setSelectedConvoId((prev) => {
          if (prev && list.some(c => Number(c.id) === Number(prev))) return prev;
          return list[0].id;
        });
      }
    } catch (e) {
      console.warn('[HosterImmo] Erreur chargement conversations:', e);
    }
  };

  // Chargement et synchronisation de la messagerie UNIQUEMENT quand l'onglet est actif
  useEffect(() => {
    if (activeTab === 'messages') {
      fetchHostConversations();
      const interval = setInterval(fetchHostConversations, 8000);
      return () => clearInterval(interval);
    }
  }, [activeTab, user]);

  // Chargement des messages de la conversation active (GET /api/host/messages/conversations/:id)
  useEffect(() => {
    if (!selectedConvoId || activeTab !== 'messages') {
      return;
    }
    let isMounted = true;
    const fetchActiveMessages = async () => {
      try {
        setLoadingMessages(true);
        const res = await messagesApi.getConversationById(selectedConvoId);
        const msgs = res?.messages || (Array.isArray(res) ? res : []);
        if (isMounted) {
          setConvoMessages(msgs);
          // Marquer localement comme lu dans la liste
          setConversationsList(prev => prev.map(c => Number(c.id) === Number(selectedConvoId) ? { ...c, unread_count: 0 } : c));
        }
      } catch (e) {
        console.warn('[HosterImmo] Erreur chargement messages:', e);
      } finally {
        if (isMounted) setLoadingMessages(false);
      }
    };

    fetchActiveMessages();
    const msgInterval = setInterval(fetchActiveMessages, 8000);
    return () => {
      isMounted = false;
      clearInterval(msgInterval);
    };
  }, [selectedConvoId, activeTab]);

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
        showToast(`Nouveau message de ${notif?.sender_name || 'un voyageur'}`);
      }
    },
  });

  const handleSendHostMessage = async (e) => {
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
      fetchHostConversations();
    } catch (err) {
      console.warn('[handleSendHostMessage] Erreur:', err);
      showToast("Erreur lors de l'envoi du message", 'error');
    }
  };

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

  const pendingBookings = bookings.filter((b) => b.status === 'pending_host' || b.status === 'pending' || b.status === 'attente');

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
    const contractUrl = b.contract_url || `${getBackendOrigin()}/api/bookings/${refOrId}/contract`;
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
    // 1. Filtrage par statut robuste et normalisé (évite les exclusions si status est 'approved', 'active', etc.)
    if (propertyStatusFilter !== 'all') {
      const st = (p.status || '').toLowerCase().trim();
      if (propertyStatusFilter === 'actif') {
        const isActif = ['actif', 'active', 'approved', 'en ligne', 'online', 'published'].includes(st);
        if (!isActif && !p.is_online) return false;
      } else if (propertyStatusFilter === 'attente') {
        const isPending =
          ['attente', 'en_attente', 'pending', 'pending_approval', 'en attente', 'en attente de validation'].includes(st) ||
          (p.moderation_status || '').toLowerCase() === 'pending';
        if (!isPending) return false;
      } else if (propertyStatusFilter === 'pause') {
        const isPaused = ['pause', 'en pause', 'paused'].includes(st);
        if (!isPaused) return false;
      } else if (propertyStatusFilter === 'maintenance') {
        const isMaint = ['maintenance', 'travaux'].includes(st);
        if (!isMaint) return false;
      } else if (st !== propertyStatusFilter) {
        return false;
      }
    }

    // 2. Recherche multi-critères : nom, titre, ville, type, prix (chiffre seul, avec espace ou "MAD")
    if (!propertySearch.trim()) return true;
    const q = propertySearch.toLowerCase().trim();
    const title = (p.title || p.name || '').toLowerCase();
    const name = (p.name || '').toLowerCase();
    const city = (p.city || '').toLowerCase();
    const type = (p.type || '').toLowerCase();
    const priceVal = String(p.price || p.price_per_night || '').toLowerCase();
    const priceFormatted = `${priceVal} mad`;
    const priceSpace = priceVal.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    return (
      title.includes(q) ||
      name.includes(q) ||
      city.includes(q) ||
      type.includes(q) ||
      priceVal.includes(q) ||
      priceFormatted.includes(q) ||
      priceSpace.includes(q)
    );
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
              {unreadMessagesTotal > 0 && (
                <span style={{ marginLeft: 'auto', background: '#ef4444', color: '#fff', borderRadius: '12px', padding: '1px 7px', fontSize: '0.72rem', fontWeight: 800 }}>
                  {unreadMessagesTotal}
                </span>
              )}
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
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#111827', fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', border: '1px solid #bfdbfe' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Hôte Immobilier
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {(() => {
                    const cities = [...new Set(properties.map((p) => p.city).filter(Boolean))];
                    const rated = properties.filter((p) => Number(p.rating) > 0 && Number(p.reviewsCount) > 0);
                    const avg = rated.length > 0 ? (rated.reduce((s, p) => s + Number(p.rating), 0) / rated.length).toFixed(2) : null;
                    if (cities.length === 0 && !avg) return 'Espace personnel · Aucun bien publié';
                    return `${cities.length > 0 ? cities.slice(0, 3).join(' · ') : 'Maroc'}${avg ? ` · Note ${avg} ★` : ''}`;
                  })()}
                </span>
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
            <button
              type="button"
              onClick={() => {
                setActiveTab('properties');
                setIsAddPropertyModalOpen(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 22px',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #0A6BFF 0%, #0052CC 100%)',
                color: '#ffffff',
                fontSize: '0.92rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 18px rgba(10, 107, 255, 0.24)',
                whiteSpace: 'nowrap',
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Déposer un bien</span>
            </button>
          </div>

          {/* ================= ONGLET 1 : VUE D'ENSEMBLE ================= */}
          {activeTab === 'overview' && (
            <div className="dash-tab-pane active" id="host-pane-overview">
              
              {/* 4 Cartes KPIs Hôte Immobilier */}
              <div className="dash-kpi-row-4">
                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                      <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                      <path d="M4 6v12c0 1.1.9 2 2 2h14v-4"></path>
                      <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiRevenue">
                    {dbStats?.net_payout_formatted || (typeof dbStats?.net_payout === 'number' ? `${Number(dbStats.net_payout).toLocaleString('fr-FR')} MAD` : (dbStats?.net_payout || dbStats?.gross_revenue || "0 MAD"))}
                  </div>
                  <div className="dash-card-lbl">
                    Revenus nets ce mois {dbStats?.revenue_variation && dbStats.revenue_variation !== '+0.0%' ? `(${dbStats.revenue_variation})` : ''}
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                      <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiOccupancy">
                    {dbStats?.occupancy_rate_formatted || (typeof dbStats?.occupancy_rate === 'number' ? `${dbStats.occupancy_rate}%` : (dbStats?.occupancy_rate || "0%"))}
                  </div>
                  <div className="dash-card-lbl">
                    Taux d'occupation {dbStats?.occupancy_variation && dbStats.occupancy_variation !== '+0%' && dbStats.occupancy_variation !== '+0.0%' ? `(${dbStats.occupancy_variation})` : ''}
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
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
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostKpiProperties">
                    {properties.filter((p) => p.status === 'actif' || p.is_online).length} logements
                  </div>
                  <div className="dash-card-lbl">
                    Annonces en ligne {properties.filter((p) => p.status === 'attente').length > 0 ? `(${properties.filter((p) => p.status === 'attente').length} en attente)` : ''}
                  </div>
                </div>
              </div>

              {/* Grille Inférieure : Graphique + Activité récente */}
              <div className="dash-overview-grid-bottom">
                
                {/* Carte Graphique : Revenus des 6 derniers mois */}
                <div className="dash-chart-box">
                  <h3 className="dash-box-title">Revenus des 6 derniers mois (MAD)</h3>
                  
                  {(() => {
                    const chartData = Array.isArray(dbStats?.monthly_revenues) && dbStats.monthly_revenues.length > 0
                      ? dbStats.monthly_revenues
                      : [];
                    const hasData = chartData.some((m) => Number(m.amount) > 0);
                    if (chartData.length === 0 || !hasData) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '160px', color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '16px' }}>
                          <span style={{ fontWeight: 600, color: '#0f172a', marginBottom: '4px' }}>Aucun revenu enregistré sur les 6 derniers mois</span>
                          <span>Vos revenus mensuels s'afficheront ici dès votre première réservation confirmée.</span>
                        </div>
                      );
                    }
                    return (
                      <div className="dash-barchart-container">
                        <div className="barchart-bars-row">
                          {chartData.map((m, idx) => (
                            <div className="barchart-col" key={m.key || idx}>
                              {Number(m.amount) > 0 && (
                                <span
                                  className="barchart-top-val whitespace-nowrap text-[11px]"
                                  style={m.is_current ? { color: '#111827', fontWeight: 800, whiteSpace: 'nowrap', fontSize: '11px' } : { whiteSpace: 'nowrap', fontSize: '11px' }}
                                >
                                  {Number(m.amount).toLocaleString('fr-FR')}
                                </span>
                              )}
                              <div className="barchart-bar-track">
                                <div
                                  className={`barchart-bar-pill ${m.is_current ? 'tall' : 'base'}`}
                                  style={{
                                    height: m.height || '8px',
                                    ...(m.is_current ? { background: '#2563eb' } : {}),
                                  }}
                                  title={`${m.label}: ${Number(m.amount).toLocaleString('fr-FR')} MAD`}
                                />
                              </div>
                              <span
                                className="barchart-month-lbl"
                                style={m.is_current ? { fontWeight: 700, color: '#111827' } : undefined}
                              >
                                {m.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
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
                                  src={formatPropertyImageUrl(p.image || p.gallery?.[0] || p.images?.[0]) || 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=120&q=80'}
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
                            <td className="font-bold">{Number(p.price || p.price_per_night || 0).toLocaleString('fr-FR')} MAD</td>
                            <td>
                              <button
                                type="button"
                                className="btn-table-cancel"
                                onClick={() => {
                                  setPhotosProp(p.title || p.name);
                                  setPhotosPropId(p.id);
                                  setActiveTab('photos');
                                  fetchPhotosData(p.id);
                                }}
                                style={{ color: '#111827', borderColor: '#bfdbfe', background: '#eff6ff' }}
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '3px' }}>
                                  <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                  <polyline points="21 15 16 10 5 21"></polyline>
                                </svg>
                                {p.photosCount || p.photos_count || p.photos?.length || 6} photos
                              </button>
                            </td>
                            <td>
                              <span
                                className={`badge-status-pill ${
                                  p.status === 'actif'
                                    ? 'green'
                                    : p.status === 'attente' || p.status === 'maintenance'
                                    ? 'orange'
                                    : p.status === 'rejetee'
                                    ? 'red'
                                    : 'blue'
                                }`}
                              >
                                {p.statusLabel || (p.status === 'actif' ? 'Actif' : p.status)}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end', alignItems: 'center' }}>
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
                                {p.status === 'attente' ? (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      fontSize: '0.76rem',
                                      color: '#d97706',
                                      padding: '4px 8px',
                                      background: '#fffbeb',
                                      borderRadius: '6px',
                                      border: '1px solid #fef3c7',
                                      fontWeight: 600,
                                      whiteSpace: 'nowrap',
                                    }}
                                    title="En cours de vérification par l'équipe de modération Tiki"
                                  >
                                    ⏳ Modération en cours
                                  </span>
                                ) : (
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
                                )}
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
                      onChange={(e) => handleCalPropertyChange(e.target.value)}
                      style={{ minWidth: '240px', fontWeight: 700 }}
                    >
                      {properties && properties.length > 0 ? (
                        properties.map((p) => (
                          <option key={p.id} value={p.title || p.name}>
                            {p.title || p.name} ({p.city || 'Maroc'})
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Riad Anour Médina">Riad Anour Médina (Marrakech)</option>
                          <option value="Villa Palmeraie & Piscine">Villa Palmeraie & Piscine (Agadir)</option>
                          <option value="Penthouse Lusail Gauthier">Penthouse Lusail Gauthier (Casablanca)</option>
                          <option value="Maison Bleue Fès">Maison Bleue Fès (Fès)</option>
                          <option value="Riad Mogador Essaouira">Riad Mogador Essaouira (Essaouira)</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* Légende des couleurs */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '20px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#334155' }}>
                      <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#bbf7d0', border: '1px solid #22c55e' }}></span>
                      Disponible (cliquez pour bloquer)
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#334155' }}>
                      <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#d1d5db', border: '1px solid #2563eb' }}></span>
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
                      const url = calIcalExportUrl || `https://tiki.ma/api/ical/sync/property-${properties[0]?.id || 1}.ics`;
                      navigator.clipboard?.writeText(url);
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
                      onClick={handlePrevMonth}
                    >
                      &lt; Mois précédent
                    </button>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }} id="hostCalMonthTitle">
                      {calMonth}
                    </h3>
                    <button
                      type="button"
                      className="btn-table-cancel"
                      onClick={handleNextMonth}
                    >
                      Mois suivant &gt;
                    </button>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }} id="hostCalStatsText">
                    {calSummaryText || "18 nuits disponibles · 10 nuits réservées · 2 nuits bloquées"}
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
                        value={calBlockStartDate}
                        onChange={(e) => setCalBlockStartDate(e.target.value)}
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
                        value={calBlockEndDate}
                        onChange={(e) => setCalBlockEndDate(e.target.value)}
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
                      value={calBlockReason}
                      onChange={(e) => setCalBlockReason(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.85rem', marginBottom: '12px' }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-dash-primary"
                    onClick={handleConfirmBlockDates}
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
                        value={calIcalExportUrl || `https://tiki.ma/api/ical/sync/property-${properties[0]?.id || 1}.ics`}
                        id="inputIcalLink"
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.82rem', background: '#f8fafc', color: '#475569' }}
                      />
                      <button
                        type="button"
                        className="btn-table-cancel"
                        onClick={() => {
                          const url = calIcalExportUrl || `https://tiki.ma/api/ical/sync/property-${properties[0]?.id || 1}.ics`;
                          navigator.clipboard?.writeText(url);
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
                        value={calImportUrl}
                        onChange={(e) => setCalImportUrl(e.target.value)}
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px', fontSize: '0.82rem' }}
                      />
                      <button
                        type="button"
                        className="btn-dash-primary"
                        onClick={handleImportIcal}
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
                      onChange={(e) => handlePricingPropChange(e.target.value)}
                      style={{ minWidth: '240px', fontWeight: 700 }}
                    >
                      {properties && properties.length > 0 ? (
                        properties.map((prop) => (
                          <option key={`pricing-opt-${prop.id}`} value={prop.title || prop.name}>
                            {prop.title || prop.name} ({prop.city || 'Maroc'})
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Riad Anour Médina">Riad Anour Médina (Marrakech)</option>
                          <option value="Villa Palmeraie & Piscine">Villa Palmeraie & Piscine (Agadir)</option>
                          <option value="Penthouse Lusail Gauthier">Penthouse Lusail Gauthier (Casablanca)</option>
                          <option value="Maison Bleue Fès">Maison Bleue Fès (Fès)</option>
                          <option value="Riad Mogador Essaouira">Riad Mogador Essaouira (Essaouira)</option>
                        </>
                      )}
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
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '1.1rem', fontWeight: 800, color: '#111827' }}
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
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" style={{ flexShrink: 0 }}>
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
                      onClick={() => setIsAddRuleModalOpen(true)}
                      style={{ fontSize: '0.75rem', padding: '4px 10px', cursor: 'pointer' }}
                    >
                      + Ajouter une règle
                    </button>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '16px' }}>
                    Ajustez vos prix selon les pics touristiques (Fin d'année, Vacances, Ramadan, Été).
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} id="listSeasonRules">
                    {pricingSeasonalRules && pricingSeasonalRules.length > 0 ? (
                      pricingSeasonalRules.map((r) => {
                        const computedPrice = r.fixed_price || Math.round(pricingBasePrice * (1 + (r.markup_pct || 0) / 100));
                        const isActive = r.status === 'active' || r.status === 'actif';
                        return (
                          <div
                            key={`season-rule-${r.id}`}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '10px 12px',
                              border: '1px solid #e2e8f0',
                              borderRadius: '10px',
                              background: isActive ? '#fff' : '#f8fafc',
                              opacity: isActive ? 1 : 0.75,
                              transition: 'all 0.2s',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>{r.name}</div>
                              <small style={{ color: '#64748b' }}>{r.date_label || r.dates || 'Période spécifique'} · +{r.markup_pct || 0}%</small>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontWeight: 800, color: '#111827', fontSize: '0.95rem' }}>{computedPrice} MAD</span>
                              <button
                                type="button"
                                onClick={() => handleToggleSeasonalRule(r.id)}
                                className={`badge-status-pill ${isActive ? 'green' : 'gray'}`}
                                style={{ border: 'none', cursor: 'pointer', outline: 'none' }}
                                title="Cliquer pour activer/désactiver"
                              >
                                {isActive ? 'Actif' : 'Inactif'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ fontSize: '0.82rem', color: '#94a3b8', textAlign: 'center', padding: '12px' }}>
                        Aucune règle saisonnière définie.
                      </div>
                    )}
                  </div>

                  {/* Réductions séjours longs */}
                  <h5 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', margin: '18px 0 8px' }}>
                    Réductions séjours longue durée
                  </h5>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div style={{ padding: '10px', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'center', background: '#fff' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Séjour 7 nuits +</span>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                        <span style={{ color: '#10b981', fontWeight: 800, fontSize: '1rem' }}>-</span>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={pricingWeeklyDiscount}
                          onChange={(e) => setPricingWeeklyDiscount(Number(e.target.value))}
                          style={{ width: '48px', padding: '2px 4px', fontSize: '0.9rem', fontWeight: 800, color: '#10b981', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                        />
                        <span style={{ color: '#10b981', fontWeight: 800, fontSize: '0.95rem' }}>%</span>
                      </div>
                    </div>
                    <div style={{ padding: '10px', border: '1px solid #e2e8f0', borderRadius: '10px', textAlign: 'center', background: '#fff' }}>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Séjour 28 nuits +</span>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                        <span style={{ color: '#10b981', fontWeight: 800, fontSize: '1rem' }}>-</span>
                        <input
                          type="number"
                          min="0"
                          max="60"
                          value={pricingMonthlyDiscount}
                          onChange={(e) => setPricingMonthlyDiscount(Number(e.target.value))}
                          style={{ width: '48px', padding: '2px 4px', fontSize: '0.9rem', fontWeight: 800, color: '#10b981', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                        />
                        <span style={{ color: '#10b981', fontWeight: 800, fontSize: '0.95rem' }}>%</span>
                      </div>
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
                              <td className="font-bold" style={{ color: '#111827' }}>{b.reference || `#TK-${b.id}`}</td>
                              <td className="font-bold">{b.propertyTitle || b.property || b.property_name || b.property?.name || b.property?.title || 'Hébergement'}</td>
                              <td>
                                <div className="font-bold">{b.guestName || b.traveler || b.user?.name || (b.first_name ? `${b.first_name} ${b.last_name || ''}`.trim() : 'Voyageur Tiki')}</div>
                                <small style={{ color: '#64748b' }}>{b.guests || b.guests_count || 2} personnes {b.country ? `· ${b.country}` : ''}</small>
                              </td>
                              <td>{b.start || (b.arrival_date ? new Date(b.arrival_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : null) || b.dates?.split('—')[0]?.trim() || '—'}</td>
                              <td>{b.end || (b.departure_date ? new Date(b.departure_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : null) || b.dates?.split('—')[1]?.split('(')[0]?.trim() || '—'}</td>
                              <td>{b.nights || 1} {b.nights > 1 ? 'nuits' : 'nuit'}</td>
                              <td className="font-bold">{b.gross || b.gross_amount || b.total_price ? String(b.gross || b.gross_amount || b.total_price).replace(/\s*MAD/i, '').trim() : '0'} MAD</td>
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
                                      style={{ color: '#111827', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 600 }}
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
                                      style={{ color: '#111827', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 600 }}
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
              {/* Input fichier caché pour l'upload local */}
              <input
                type="file"
                ref={photoFileInputRef}
                multiple
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleUploadPhotoFiles(e.target.files)}
              />

              <div className="dash-toolbar-row" style={{ marginBottom: '16px' }}>
                <div className="dash-toolbar-left" style={{ gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px' }}>
                      Sélectionnez le logement :
                    </label>
                    <select
                      className="dash-status-select"
                      id="hostPhotoPropertySelect"
                      value={photosPropId || (properties.find(p => (p.title || p.name) === photosProp)?.id || properties[0]?.id || '')}
                      onChange={(e) => {
                        const pid = Number(e.target.value);
                        setPhotosPropId(pid);
                        const found = properties.find(p => p.id === pid);
                        if (found) setPhotosProp(found.title || found.name);
                        handlePhotosPropChange(pid);
                        showToast(`Galerie photos chargée pour : ${found?.title || found?.name || ('Logement #' + pid)}`);
                      }}
                      style={{ minWidth: '260px', fontWeight: 700 }}
                    >
                      {properties && properties.length > 0 ? (
                        properties.map((prop) => (
                          <option key={`photo-opt-${prop.id}`} value={prop.id}>
                            {prop.title || prop.name} ({prop.city || 'Maroc'})
                          </option>
                        ))
                      ) : (
                        <option value="1">Riad Anour Médina (Marrakech)</option>
                      )}
                    </select>
                  </div>
                </div>
                <div className="dash-toolbar-right" style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    className="btn-dash-add-primary"
                    onClick={() => photoFileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                  >
                    {isUploadingPhoto ? 'Import en cours...' : '+ Ajouter des photos'}
                  </button>
                  <button
                    type="button"
                    className="btn-dash-secondary"
                    onClick={handleAddPhotoUrl}
                    disabled={isUploadingPhoto}
                    style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '8px 14px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, color: '#334155', cursor: 'pointer' }}
                  >
                    + Ajouter via URL
                  </button>
                </div>
              </div>

              {/* Bannière de conseil Pro */}
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', fontSize: '0.85rem', color: '#111827' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <span><strong>Conseil Pro Hôte Tiki :</strong> Les annonces avec au moins 5 photos haute résolution (patio, chambres, salon, sanitaires et vue extérieure) enregistrent 3.5x plus de réservations confirmées. Formats acceptés : JPG, PNG, WEBP (max 10 Mo par image).</span>
              </div>

              {/* État de chargement */}
              {loadingPhotos ? (
                <div style={{ textAlign: 'center', padding: '48px 16px', color: '#64748b' }}>
                  <div style={{ display: 'inline-block', width: '28px', height: '28px', border: '3px solid #d1d5db', borderTopColor: '#111827', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '12px' }}></div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Chargement de la galerie photos...</div>
                </div>
              ) : (
                /* Grille des photos du bien */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '18px' }} id="hostPhotosGalleryGrid">
                  {hostPhotosList && hostPhotosList.length > 0 ? (
                    hostPhotosList.map((photo, idx) => (
                      <div
                        key={`photo-card-${photo.id || idx}`}
                        className="dash-table-card overflow-hidden"
                        style={{
                          padding: 0,
                          overflow: 'hidden',
                          border: photo.is_cover ? '2px solid #2563eb' : '1px solid #e2e8f0',
                          borderRadius: '14px',
                          background: '#fff',
                          boxShadow: photo.is_cover ? '0 4px 12px rgba(37, 99, 235,0.12)' : 'none',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <div style={{ position: 'relative', height: '155px', overflow: 'hidden', background: '#f1f5f9' }}>
                          <img
                            src={photo.url}
                            alt={photo.label || 'Photo bien'}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=600&q=80';
                            }}
                          />
                          {photo.is_cover && (
                            <span style={{ position: 'absolute', top: '8px', left: '8px', background: 'rgba(15,23,42,0.85)', color: '#fff', fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', backdropFilter: 'blur(4px)' }}>
                              Couverture principale
                            </span>
                          )}
                          <span style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px' }}>
                            #{idx + 1}
                          </span>
                        </div>
                        <div style={{ padding: '12px' }}>
                          <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={photo.label || `Photo ${idx + 1}`}>
                            {photo.label || `Photo ${idx + 1}`}
                          </strong>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            {photo.is_cover ? (
                              <span style={{ color: '#10b981', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                ★ En couverture
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="btn-table-cancel"
                                onClick={() => handleSetCoverPhoto(photo.id)}
                                style={{ padding: '3px 8px', fontSize: '0.75rem', color: '#111827', borderColor: '#bfdbfe' }}
                              >
                                Mettre en couverture
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-table-cancel"
                              onClick={() => handleDeletePhoto(photo.id)}
                              style={{ color: '#ef4444', borderColor: '#fecaca', background: '#fef2f2', padding: '3px 8px', fontSize: '0.75rem' }}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ gridColumn: '1 / -1', padding: '32px 16px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1', color: '#64748b' }}>
                      <p style={{ margin: 0, fontWeight: 600 }}>Aucune photo pour ce logement pour le moment.</p>
                      <p style={{ margin: '4px 0 12px 0', fontSize: '0.82rem' }}>Importez vos photos pour valoriser votre annonce et attirer des réservations.</p>
                      <button
                        type="button"
                        className="btn-dash-add-primary"
                        onClick={() => photoFileInputRef.current?.click()}
                      >
                        + Importer vos premières photos
                      </button>
                    </div>
                  )}

                  {/* Carte Upload Nouvelle Photo */}
                  <div
                    className="dash-table-card overflow-hidden"
                    style={{
                      border: '2px dashed #cbd5e1',
                      background: '#f8fafc',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '220px',
                      cursor: isUploadingPhoto ? 'not-allowed' : 'pointer',
                      borderRadius: '14px',
                      padding: '20px',
                      textAlign: 'center',
                    }}
                    onClick={() => {
                      if (!isUploadingPhoto) photoFileInputRef.current?.click();
                    }}
                  >
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" style={{ marginBottom: '8px' }}>
                      <rect x="3" y="3" width="18" height="18" rx="2"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                      <line x1="12" y1="12" x2="12" y2="18"></line>
                      <line x1="9" y1="15" x2="15" y2="15"></line>
                    </svg>
                    <strong style={{ fontSize: '0.9rem', color: '#111827' }}>
                      {isUploadingPhoto ? 'Téléversement en cours...' : '+ Importer des photos locales'}
                    </strong>
                    <small style={{ color: '#64748b', marginTop: '4px' }}>JPG, PNG, WEBP (max 10 Mo par image)</small>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= ONGLET 5 : REVENUS & VERSEMENTS ================= */}
          {activeTab === 'finances' && (
            <div className="dash-tab-pane active" id="host-pane-finances">
              {/* 3 Cartes KPIs Finances */}
              <div className="dash-kpi-row-3" style={{ marginBottom: '24px' }}>
                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                      <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"></path>
                      <path d="M4 6v12c0 1.1.9 2 2 2h14v-4"></path>
                      <path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">
                    {financeSummary?.gross_revenue_formatted || 
                      (typeof dbStats?.gross_revenue_raw === 'number' 
                        ? Number(dbStats.gross_revenue_raw).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD'
                        : (typeof dbStats?.gross_revenue === 'number'
                          ? Number(dbStats.gross_revenue).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD'
                          : (dbStats?.gross_revenue || "0,00 MAD")))}
                  </div>
                  <div className="dash-card-lbl">Chiffre d'affaires brut généré</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                  </div>
                  <div className="dash-card-val" style={{ color: '#ef4444' }}>
                    {financeSummary?.platform_commissions_formatted || 
                      (typeof dbStats?.tiki_commission_raw === 'number'
                        ? '-' + Number(dbStats.tiki_commission_raw).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD'
                        : "0,00 MAD")}
                  </div>
                  <div className="dash-card-lbl">Commissions plateforme Tiki ({financeSummary?.commission_rate || 8}%)</div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                  </div>
                  <div className="dash-card-val" style={{ color: '#22c55e' }}>
                    {financeSummary?.net_earnings_formatted || 
                      (typeof dbStats?.net_payout_raw === 'number'
                        ? Number(dbStats.net_payout_raw).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD'
                        : (typeof dbStats?.net_payout === 'number'
                          ? Number(dbStats.net_payout).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD'
                          : (dbStats?.net_payout || "0,00 MAD")))}
                  </div>
                  <div className="dash-card-lbl">Revenus nets perçus / à virer</div>
                </div>
              </div>

              {/* Carte Prochain Versement Bancaire Automatique */}
              <div style={{ background: '#ffffff', border: '1px solid #bfdbfe', borderRadius: '16px', padding: '20px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(37, 99, 235,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="badge-status-pill green">Prochain virement programmé</span>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{nextPayout?.scheduled_date || "Aucun virement planifié"}</span>
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#111827', margin: '6px 0' }}>
                    {nextPayout?.amount_formatted || "0 MAD"}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                    {(hostRibNumber || nextPayout?.rib) ? (
                      <>Vers : <strong>{hostBankName || nextPayout?.bank_name || "Banque"}</strong> — {hostRibHolder || nextPayout?.account_holder || user?.name || ""} (RIB: <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>{hostRibNumber || nextPayout?.rib}</code>)</>
                    ) : (
                      <span style={{ color: '#64748b' }}>Aucun RIB bancaire configuré — cliquez sur « Modifier le RIB » pour recevoir vos virements.</span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn-dash-export" onClick={handleDownloadStatement}>
                    Télécharger le relevé PDF
                  </button>
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={() => {
                      setEditingRibBank(hostBankName || '');
                      setEditingRibHolder(hostRibHolder || user?.name || '');
                      setEditingRibNumber(hostRibNumber || '');
                      setIsEditRibModalOpen(true);
                    }}
                  >
                    Modifier le RIB
                  </button>
                </div>
              </div>

              {/* Tableau Historique des Versements */}
              <div className="dash-table-card overflow-hidden">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 className="dash-box-title" style={{ margin: 0 }}>Historique des virements bancaires</h3>
                  <button type="button" className="btn-table-cancel" onClick={handleDownloadStatement} style={{ color: '#111827', borderColor: '#bfdbfe' }}>
                    📄 Exporter le relevé complet
                  </button>
                </div>
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostFinances" style={{ width: "100%", minWidth: "1050px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Date &amp; Référence</th>
                        <th>Bénéficiaire / Dossier</th>
                        <th>Logement</th>
                        <th>Montant Brut</th>
                        <th>Frais Tiki ({financeSummary?.commission_rate || 8}%)</th>
                        <th>Net Versé (MAD)</th>
                        <th>Statut</th>
                        <th style={{ textAlign: 'right' }}>Justificatif</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payoutsList && payoutsList.length > 0 ? (
                        payoutsList.map((p, idx) => {
                          const gross = Number(p.gross_amount || 0);
                          const comm = Number(p.commission || p.commission_amount || (gross * 0.08));
                          const net = Number(p.amount || p.net_amount || (gross - comm));
                          return (
                            <tr key={p.id || idx}>
                              <td className="font-bold">
                                <div>{p.date || (p.executed_at ? String(p.executed_at).split(' ')[0] : '16/11/2026')}</div>
                                <small style={{ color: '#111827', fontFamily: 'monospace' }}>{p.reference || ('VIR-MAR-' + (45000 + (p.id || idx)))}</small>
                              </td>
                              <td>
                                <div className="font-bold">{p.beneficiary_name || hostRibHolder || user?.name || 'Hôte'}</div>
                                <small style={{ color: '#64748b' }}>Dossier {p.dossier || p.dossier_ref || ('#TK-' + (7800 + (p.id || idx)))}</small>
                              </td>
                              <td>{p.listing || p.property_title || '—'}</td>
                              <td>{gross.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD</td>
                              <td style={{ color: '#ef4444' }}>-{comm.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD</td>
                              <td className="font-bold" style={{ color: '#059669' }}>
                                {net.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD
                              </td>
                              <td>
                                <span className={`badge-status-pill ${p.status === 'pret' ? 'yellow' : 'green'}`}>
                                  {p.status_label || (p.status === 'executed' ? 'Virement Exécuté' : (p.status === 'pret' ? 'Prêt pour exécution' : 'Payé'))}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleDownloadSlip(p.id, p.reference)}
                                  title="Télécharger le bordereau officiel A4"
                                  style={{ color: '#111827', borderColor: '#bfdbfe' }}
                                >
                                  Bordereau PDF
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : bookings.length > 0 ? (
                        bookings.slice(0, 5).map((b, idx) => {
                          const gross = Number(b.gross || b.gross_amount || b.total_price || 0);
                          const comm = Math.round(gross * 0.08 * 100) / 100;
                          const net = Math.round((gross - comm) * 100) / 100;
                          return (
                            <tr key={b.id || idx}>
                              <td className="font-bold">
                                <div>{b.date || b.created_at?.slice(0, 10) || '—'}</div>
                                <small style={{ color: '#111827', fontFamily: 'monospace' }}>{b.reference || `#TK-${b.id}`}</small>
                              </td>
                              <td>
                                <div className="font-bold">{hostRibHolder || user?.name || 'Hôte'}</div>
                                <small style={{ color: '#64748b' }}>Dossier #{b.reference || b.id}</small>
                              </td>
                              <td>{b.propertyTitle || b.property || '—'}</td>
                              <td>{gross.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD</td>
                              <td style={{ color: '#ef4444' }}>-{comm.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD</td>
                              <td className="font-bold" style={{ color: '#059669' }}>{net.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD</td>
                              <td>
                                <span className="badge-status-pill green">Virement Exécuté</span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleDownloadSlip(b.id, 'VIR-MAR-' + b.id)}
                                  style={{ color: '#111827', borderColor: '#bfdbfe' }}
                                >
                                  Bordereau PDF
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                            Aucun virement ni versement enregistré pour votre compte pour le moment.
                          </td>
                        </tr>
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
                    value={interventionsSearch}
                    onChange={(e) => setInterventionsSearch(e.target.value)}
                  />
                  <select
                    className="dash-status-select"
                    id="hostStatusFilterInterventions"
                    value={interventionsFilter}
                    onChange={(e) => setInterventionsFilter(e.target.value)}
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="afaire">À faire (Planifié)</option>
                    <option value="encours">En cours</option>
                    <option value="termine">Terminé</option>
                  </select>
                </div>
                <div className="dash-toolbar-right">
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={handleExportInterventionsCsv}
                  >
                    Exporter CSV
                  </button>
                  <button
                    type="button"
                    className="btn-dash-add-primary"
                    onClick={() => {
                      if (!newInterventionPropId && properties.length > 0) {
                        setNewInterventionPropId(properties[0].id);
                      }
                      setNewInterventionScheduledAt(getCurrentLocalDateTimeInput());
                      setIsAddInterventionModalOpen(true);
                    }}
                  >
                    + Planifier une intervention
                  </button>
                </div>
              </div>

              <div className="dash-table-card overflow-hidden">
                <div className="dash-table-wrapper w-full overflow-x-auto pb-2" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table className="dash-table w-full min-w-max border-collapse text-left" id="tableHostInterventions" style={{ width: "100%", minWidth: "1020px", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th>Intervention</th>
                        <th>Bien</th>
                        <th>Date & Heure</th>
                        <th>Responsable</th>
                        <th>Coût estimé</th>
                        <th>Statut</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingInterventions ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "40px 16px", color: "#64748b" }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                              <div style={{
                                width: '20px',
                                height: '20px',
                                border: '2.5px solid #cbd5e1',
                                borderTopColor: '#111827',
                                borderRadius: '50%',
                                animation: 'spin 0.8s linear infinite'
                              }} />
                              <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Chargement des interventions en cours...</span>
                            </div>
                          </td>
                        </tr>
                      ) : interventionsList && interventionsList.length > 0 ? (
                        interventionsList.map((item) => {
                          const propTitle = item.property_title || (item.property && (item.property.title || item.property.name)) || (properties.find(p => Number(p.id) === Number(item.property_id))?.title) || "Logement Tiki";
                          const dateDisplay = item.scheduled_date
                            ? (new Date(item.scheduled_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + (item.scheduled_time ? ` à ${item.scheduled_time.slice(0, 5)}` : ''))
                            : (item.scheduled_at || 'À planifier');
                          const isDone = item.status === 'termine';
                          const isProgress = item.status === 'en_cours' || item.status === 'encours';
                          const statusLabel = isDone ? 'Terminé' : (isProgress ? 'En cours' : 'À faire');
                          const badgeColor = isDone ? 'green' : (isProgress ? 'blue' : 'orange');

                          return (
                            <tr key={item.id}>
                              <td>
                                <div className="font-bold" style={{ color: '#0f172a' }}>{item.title}</div>
                                {item.description && (
                                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px', maxWidth: '320px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {item.description}
                                  </div>
                                )}
                              </td>
                              <td>{propTitle}</td>
                              <td>{dateDisplay}</td>
                              <td>{item.assigned_to || item.assignee || "Prestataire Tiki"}</td>
                              <td style={{ fontWeight: 600 }}>{item.cost ? `${Number(item.cost).toLocaleString('fr-FR')} MAD` : 'Inclus'}</td>
                              <td>
                                <span className={`badge-status-pill ${badgeColor}`}>
                                  {statusLabel}
                                </span>
                              </td>
                              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleToggleIntervention(item)}
                                  style={{
                                    marginRight: "6px",
                                    color: isDone ? '#475569' : '#16a34a',
                                    borderColor: isDone ? '#cbd5e1' : '#bbf7d0'
                                  }}
                                >
                                  {isDone ? "Rouvrir" : "Terminer"}
                                </button>
                                <button
                                  type="button"
                                  className="btn-table-cancel"
                                  onClick={() => handleDeleteIntervention(item.id)}
                                  style={{ color: "#ef4444", borderColor: "#fecaca" }}
                                  title="Supprimer cette intervention"
                                >
                                  Supprimer
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "32px 16px", color: "#64748b" }}>
                            Aucune tâche d’intervention trouvée pour les critères sélectionnés.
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
                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Communiquez en direct avec vos voyageurs en temps réel et organisez les check-ins en toute sérénité.</p>
              </div>

              {(() => {
                const activeConvo = conversationsList.find(c => Number(c.id) === Number(selectedConvoId)) || conversationsList[0];
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '20px', minHeight: '480px' }}>
                    <div className="dash-table-card overflow-hidden" style={{ padding: '12px', overflowY: 'auto', maxHeight: '520px' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#64748b', marginBottom: '8px', textTransform: 'uppercase' }}>Discussions récentes</div>
                      
                      {conversationsList.length === 0 ? (
                        <div style={{ padding: '24px 12px', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                          Aucune discussion en cours
                        </div>
                      ) : (
                        conversationsList.map((c) => {
                          const isSel = Number(selectedConvoId) === Number(c.id);
                          const travelerName = c.client_name || c.traveler?.name || (c.interlocutor && c.interlocutor.name) || c.name || 'Voyageur';
                          const lastText = c.last_message?.body || c.last_message?.text || c.last_message?.content || 'Nouvelle discussion';
                          const timeStr = c.last_message?.time || 'Récemment';
                          const propTitle = c.property_title || c.property || c.subject || 'Séjour Tiki';
                          const hasUnread = (c.unread_count || 0) > 0;
                          const isOnline = c.traveler?.is_online !== false;

                          return (
                            <div
                              key={c.id}
                              className={`convo-item ${isSel ? 'active' : ''}`}
                              style={{
                                padding: '10px',
                                borderRadius: '10px',
                                background: isSel ? '#f3f4f6' : '#fff',
                                border: isSel ? '1px solid #d1d5db' : '1px solid #e2e8f0',
                                marginBottom: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                              onClick={() => setSelectedConvoId(c.id)}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <strong style={{ fontSize: '0.88rem', color: isSel ? '#111827' : '#0f172a' }}>{travelerName}</strong>
                                  {isOnline && (
                                    <span style={{ width: '7px', height: '7px', background: '#22c55e', borderRadius: '50%', display: 'inline-block' }} title="En ligne" />
                                  )}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <small style={{ color: '#64748b', fontSize: '0.72rem' }}>{timeStr}</small>
                                  {hasUnread && (
                                    <span style={{ background: '#ef4444', color: '#fff', borderRadius: '12px', padding: '1px 6px', fontSize: '0.7rem', fontWeight: 800 }}>
                                      {c.unread_count}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {c.booking_ref ? <strong style={{ color: '#111827' }}>{c.booking_ref} · </strong> : null}
                                {propTitle} : {lastText}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="dash-table-card overflow-hidden" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '520px' }}>
                      {activeConvo ? (
                        <>
                          <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                                  {activeConvo.client_name || activeConvo.traveler?.name || (activeConvo.interlocutor && activeConvo.interlocutor.name) || activeConvo.name}
                                </h3>
                                {activeConvo.booking_ref && (
                                  <span className="badge-status-pill blue" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
                                    {activeConvo.booking_ref}
                                  </span>
                                )}
                              </div>
                              <small style={{ color: '#64748b' }}>
                                {activeConvo.property_title || activeConvo.property || activeConvo.subject || 'Séjour Tiki'}
                              </small>
                            </div>
                            <span className={`badge-status-pill ${activeConvo.traveler?.is_online !== false ? 'green' : 'gray'}`}>
                              {activeConvo.traveler?.is_online !== false ? 'En ligne' : 'Hors ligne'}
                            </span>
                          </div>

                          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 0' }} id="hostChatThread">
                            {loadingMessages && convoMessages.length === 0 ? (
                              <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem', marginTop: '40px' }}>
                                Chargement des échanges...
                              </div>
                            ) : convoMessages.length === 0 ? (
                              <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem', marginTop: '40px' }}>
                                Aucun message dans cette discussion. Envoyez un premier message ci-dessous.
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
                                      background: isMe ? '#111827' : '#f1f5f9',
                                      color: isMe ? '#fff' : '#0f172a',
                                      padding: '10px 14px',
                                      borderRadius: '12px',
                                      maxWidth: '75%',
                                      fontSize: '0.88rem'
                                    }}
                                  >
                                    {text}
                                    <div style={{ fontSize: '0.7rem', color: isMe ? '#d1d5db' : '#64748b', marginTop: '4px', textAlign: 'right' }}>
                                      {timeStr}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <form
                            style={{ display: 'flex', gap: '8px', marginTop: '12px' }}
                            onSubmit={handleSendHostMessage}
                          >
                            <input
                              type="text"
                              placeholder="Écrivez votre message au voyageur..."
                              value={newMsgText}
                              onChange={(e) => setNewMsgText(e.target.value)}
                              style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px 14px', fontSize: '0.88rem' }}
                            />
                            <button
                              type="submit"
                              style={{ padding: '10px 18px', borderRadius: '10px', background: '#2563eb', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }}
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
                    onSubmit={handleSaveHostProfile}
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
                        id="btnSaveHostProfile"
                        disabled={savingProfile}
                        className="btn-confirm-booking"
                        style={{ padding: '12px', fontWeight: 700, marginTop: '6px', background: savingProfile ? '#94a3b8' : '#111827', color: '#fff', border: 'none', borderRadius: '10px', cursor: savingProfile ? 'not-allowed' : 'pointer' }}
                      >
                        {savingProfile ? 'Enregistrement en cours...' : 'Enregistrer le profil'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Colonne 2 : Coordonnées Bancaires (RIB) */}
                <div className="dash-table-card overflow-hidden">
                  <h3 className="dash-box-title" style={{ marginBottom: '14px' }}>Coordonnées Bancaires (RIB)</h3>
                  <form
                    id="formHostRib"
                    onSubmit={handleSaveHostBankAccount}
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
                          placeholder="007 780 0001234567890123 45"
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '10px', fontSize: '0.88rem', fontFamily: 'monospace' }}
                        />
                      </div>
                      <button
                        type="submit"
                        id="btnSaveHostRib"
                        disabled={savingBank}
                        className="btn-confirm-booking"
                        style={{ padding: '12px', fontWeight: 700, marginTop: '6px', background: savingBank ? '#94a3b8' : '#10b981', color: '#fff', border: 'none', borderRadius: '10px', cursor: savingBank ? 'not-allowed' : 'pointer' }}
                      >
                        {savingBank ? 'Enregistrement en cours...' : 'Enregistrer le RIB'}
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
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={() => {
                      window.open(dashboardApi.getHostCrmExportCsvUrl(), '_blank');
                      showToast('Export CSV CRM & DGSN généré');
                    }}
                  >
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
                    onClick={() => setIsCreateLeadModalOpen(true)}
                    style={{ background: '#2563eb', color: '#fff', padding: '10px 16px', borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer' }}
                  >
                    + Nouveau Voyageur / Lead
                  </button>
                </div>
              </div>

              {/* 4 KPIs CRM Hôte */}
              <div className="dash-kpi-row-4" style={{ marginBottom: '20px' }}>
                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#eff6ff', color: '#111827', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val" id="hostCrmKpiTotal">{crmSummary?.clients_count_formatted || `${crmClientsList.length} Client${crmClientsList.length > 1 ? 's' : ''}`}</div>
                  <div className="dash-card-lbl">Voyageurs qualifiés en base</div>
                  <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, marginTop: '-4px' }}>
                    {crmSummary?.recurring_label || "0 client récurrent"}
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#ecfdf5', color: '#059669', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                      <line x1="12" y1="1" x2="12" y2="23"></line>
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">{crmSummary?.total_ltv_formatted || "0 MAD"}</div>
                  <div className="dash-card-lbl">Valeur Vie Client (LTV Cumulée)</div>
                  <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '-4px' }}>
                    {crmSummary?.ltv_label || "Panier moyen : 0 MAD / séjour"}
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#fffbeb', color: '#d97706', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">{crmSummary?.whatsapp_leads_formatted || `${crmLeads.length} Lead${crmLeads.length > 1 ? 's' : ''} WhatsApp`}</div>
                  <div className="dash-card-lbl">Demandes directes en cours</div>
                  <div style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 700, marginTop: '-4px' }}>
                    {crmSummary?.leads_label || "Potentiel estimé : 0 MAD"}
                  </div>
                </div>

                <div className="dash-overview-card">
                  <div className="dash-card-icon-wrap" style={{ background: '#f3e8ff', color: '#7c3aed', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                  </div>
                  <div className="dash-card-val">{crmSummary?.reliability_formatted || "—"}</div>
                  <div className="dash-card-lbl">Score confiance voyageurs</div>
                  <div style={{ fontSize: '0.75rem', color: '#7c3aed', fontWeight: 700, marginTop: '-4px' }}>
                    {crmSummary?.alerts_label || "Aucune fiche enregistrée"}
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
                                    <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#f3f4f6", color: "#111827", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.85rem" }}>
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
                                <td><strong style={{ color: "#111827", fontSize: "0.82rem" }}>{client.last_stay || properties[0]?.title || "—"}</strong></td>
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
                                    onClick={() => {
                                      const matched = dgsnDeclarations.find(d => (d.guest_name || '').toLowerCase() === (client.client_name || '').toLowerCase());
                                      const idToOpen = matched ? matched.id : 1;
                                      window.open(dashboardApi.getHostDgsnGuestPdfUrl(idToOpen), '_blank');
                                    }}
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
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={() => setIsCreateLeadModalOpen(true)}
                  >
                    + Créer un Lead Direct
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                  {/* Col 1 : Demandes WhatsApp */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>1. Demandes WhatsApp</strong>
                      <span className="badge-status-pill orange" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>
                        {crmPipeline?.demande_whatsapp?.count ?? crmLeads.filter(l => l.stage === 'demande_whatsapp').length} Lead(s)
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(crmPipeline?.demande_whatsapp?.items || crmLeads.filter(l => l.stage === 'demande_whatsapp')).map(lead => (
                        <div key={lead.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{lead.client_name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '3px 0' }}>{lead.property_title} · {lead.stay_details}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                            <strong style={{ fontSize: '0.85rem', color: '#111827' }}>{Number(lead.amount || 0).toLocaleString()} MAD</strong>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                type="button"
                                className="btn-dash-export"
                                style={{ fontSize: '0.7rem', padding: '2px 6px' }}
                                onClick={() => handleRemindLead(lead.id)}
                              >
                                Relancer Devis
                              </button>
                              <button
                                type="button"
                                title="Passer en Devis Envoyé"
                                style={{ background: '#eff6ff', color: '#111827', border: '1px solid #bfdbfe', borderRadius: '4px', fontSize: '0.7rem', padding: '2px 5px', cursor: 'pointer' }}
                                onClick={() => handleAdvanceLeadStage(lead.id, 'devis_envoye')}
                              >
                                →
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Col 2 : Devis Envoyés */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>2. Devis Envoyés</strong>
                      <span className="badge-status-pill blue" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>
                        {crmPipeline?.devis_envoye?.count ?? crmLeads.filter(l => l.stage === 'devis_envoye').length} Devis
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(crmPipeline?.devis_envoye?.items || crmLeads.filter(l => l.stage === 'devis_envoye')).map(lead => (
                        <div key={lead.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{lead.client_name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '3px 0' }}>{lead.property_title} · {lead.stay_details}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                            <strong style={{ fontSize: '0.85rem', color: '#111827' }}>{Number(lead.amount || 0).toLocaleString()} MAD</strong>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                type="button"
                                className="btn-dash-export"
                                style={{ fontSize: '0.7rem', padding: '2px 6px' }}
                                onClick={() => handleRemindLead(lead.id)}
                              >
                                Relancer
                              </button>
                              <button
                                type="button"
                                title="Passer en Attente Acompte"
                                style={{ background: '#fff7ed', color: '#ea580c', border: '1px solid #fed7aa', borderRadius: '4px', fontSize: '0.7rem', padding: '2px 5px', cursor: 'pointer' }}
                                onClick={() => handleAdvanceLeadStage(lead.id, 'accord_attente_acompte')}
                              >
                                →
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Col 3 : Accord & Attente Acompte */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>3. Accord & Attente Acompte</strong>
                      <span className="badge-status-pill orange" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>En attente</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(crmPipeline?.accord_attente_acompte?.items || crmLeads.filter(l => l.stage === 'accord_attente_acompte')).map(lead => (
                        <div key={lead.id} style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{lead.client_name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', margin: '3px 0' }}>{lead.property_title} · {lead.stay_details}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                            <strong style={{ fontSize: '0.85rem', color: '#059669' }}>{Number(lead.amount || 0).toLocaleString()} MAD</strong>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.7rem', color: '#d97706', fontWeight: 700 }}>{lead.stage_label || 'Expire à 18h'}</span>
                              <button
                                type="button"
                                title="Valider Confirmé Direct"
                                style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', borderRadius: '4px', fontSize: '0.7rem', padding: '2px 5px', cursor: 'pointer' }}
                                onClick={() => handleAdvanceLeadStage(lead.id, 'confirme_direct')}
                              >
                                ✓
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Col 4 : Converti / Acompte Payé */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <strong style={{ fontSize: '0.8rem', color: '#0f172a' }}>4. Confirmé Direct</strong>
                      <span className="badge-status-pill green" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>Converti</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(crmPipeline?.confirme_direct?.items || crmLeads.filter(l => l.stage === 'confirme_direct')).map(lead => (
                        <div key={lead.id} style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#065f46' }}>{lead.client_name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#047857', margin: '3px 0' }}>{lead.property_title} · {lead.stay_details}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                            <strong style={{ fontSize: '0.85rem', color: '#047857' }}>{Number(lead.amount || 0).toLocaleString()} MAD</strong>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#059669' }}>{lead.stage_label || 'Acompte Reçu'}</span>
                          </div>
                        </div>
                      ))}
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
                  <button
                    type="button"
                    className="btn-dash-export"
                    onClick={() => window.open(dashboardApi.getHostDgsnMonthlyPdfUrl(), '_blank')}
                  >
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
                      {dgsnDeclarations && dgsnDeclarations.length > 0 ? (
                        dgsnDeclarations.map(d => (
                          <tr key={d.id}>
                            <td><strong>{d.arrival_date ? new Date(d.arrival_date).toLocaleDateString('fr-FR') : d.arrival_date}</strong></td>
                            <td>{d.guest_name}</td>
                            <td>{d.nationality}</td>
                            <td>{d.document_type} {d.document_number}</td>
                            <td>{d.property_name}</td>
                            <td>{d.birth_date} {d.birth_place ? `(${d.birth_place})` : ''}</td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn-dash-export"
                                style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                                onClick={() => window.open(dashboardApi.getHostDgsnGuestPdfUrl(d.id), '_blank')}
                              >
                                Télécharger Fiche PDF
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>
                            Aucune déclaration de séjour enregistrée.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ==========================================================================
           MODAL : CRÉER UN LEAD DIRECT WHATSAPP
           ========================================================================== */}
      {isCreateLeadModalOpen && (
        <div
          className="modal-overlay active"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCreateLeadModalOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '520px' }}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsCreateLeadModalOpen(false)}
              aria-label="Fermer"
            >
              ✕
            </button>
            <div style={{ padding: '24px 28px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill orange" style={{ marginBottom: '6px', display: 'inline-block' }}>
                Pipeline WhatsApp
              </span>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                + Créer un Lead Direct
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '4px 0 0' }}>
                Enregistrez une opportunité reçue via WhatsApp Business (0% de commission Tiki).
              </p>
            </div>

            <form onSubmit={handleCreateLead} style={{ padding: '20px 28px 24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Nom complet du prospect *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Fatima Benmoussa (Agadir)"
                    value={newLeadName}
                    onChange={(e) => setNewLeadName(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Téléphone WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+212 600 000 000"
                      value={newLeadPhone}
                      onChange={(e) => setNewLeadPhone(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Montant estimé (MAD) *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={newLeadAmount}
                      onChange={(e) => setNewLeadAmount(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Logement convoité</label>
                    <select
                      value={newLeadProperty}
                      onChange={(e) => setNewLeadProperty(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem', background: '#fff' }}
                    >
                      {properties.length > 0 ? (
                        properties.map((p) => (
                          <option key={p.id} value={p.title || p.name}>{p.title || p.name}</option>
                        ))
                      ) : (
                        <option value="Logement Tiki">Logement Tiki (À définir)</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Étape pipeline</label>
                    <select
                      value={newLeadStage}
                      onChange={(e) => setNewLeadStage(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem', background: '#fff' }}
                    >
                      <option value="demande_whatsapp">1. Demande WhatsApp</option>
                      <option value="devis_envoye">2. Devis Envoyé</option>
                      <option value="accord_attente_acompte">3. Accord & Attente Acompte</option>
                      <option value="confirme_direct">4. Confirmé Direct</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Détails du séjour</label>
                  <input
                    type="text"
                    placeholder="Ex: 4 nuits demandées en famille"
                    value={newLeadStay}
                    onChange={(e) => setNewLeadStay(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Notes internes</label>
                  <textarea
                    rows={2}
                    placeholder="Notes voyageur, préférences, conditions spéciales..."
                    value={newLeadNotes}
                    onChange={(e) => setNewLeadNotes(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.85rem' }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setIsCreateLeadModalOpen(false)}
                    style={{ padding: '10px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '10px 18px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Enregistrer le Lead
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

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
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.2">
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
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', border: '1px solid #bfdbfe', borderRadius: '8px', background: '#eff6ff', color: '#111827', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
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
                    <span style={{ marginTop: '2px', padding: '5px 12px', borderRadius: '8px', background: '#ffffff', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 700, color: '#111827' }}>
                      Choisir des photos locales
                    </span>
                  </div>

                  {newPropPhotoFiles.length > 0 && (
                    <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700 }}>
                        ✓ {newPropPhotoFiles.length} photo(s) prête(s) — la 1ère sera utilisée comme couverture
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {newPropPhotoFiles.map((file, idx) => (
                          <div
                            key={`${file.name}-${idx}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 10px',
                              borderRadius: '8px',
                              background: idx === 0 ? '#ecfdf5' : '#f8fafc',
                              border: idx === 0 ? '1px solid #10b981' : '1px solid #cbd5e1',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: '#0f172a',
                            }}
                          >
                            <span>{idx === 0 ? `★ Couverture : ${file.name}` : file.name}</span>
                            <button
                              type="button"
                              onClick={() => setNewPropPhotoFiles((prev) => prev.filter((_, i) => i !== idx))}
                              style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 800, padding: '0 2px' }}
                              title="Retirer cette photo"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setShowPropUrlInput((prev) => !prev)}
                      style={{ alignSelf: 'flex-start', fontSize: '0.76rem', color: '#111827', fontWeight: 600, textDecoration: 'underline', padding: 0, background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      {showPropUrlInput ? 'Masquer le champ URL externe' : 'Ou ajouter par URL externe (optionnel)'}
                    </button>
                    {showPropUrlInput && (
                      <input
                        type="url"
                        placeholder="https://exemple.com/photo.jpg"
                        value={newPropPhotoUrl}
                        onChange={(e) => setNewPropPhotoUrl(e.target.value)}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '9px 12px', fontSize: '0.84rem' }}
                      />
                    )}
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
                  disabled={isSubmittingProperty}
                  className="btn-confirm-booking"
                  style={{
                    padding: '13px',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    marginTop: '4px',
                    background: isSubmittingProperty ? '#94a3b8' : '#2563eb',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    cursor: isSubmittingProperty ? 'not-allowed' : 'pointer',
                    opacity: isSubmittingProperty ? 0.85 : 1,
                  }}
                >
                  {isSubmittingProperty ? 'Enregistrement en cours...' : 'Soumettre pour validation Admin'}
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
                <div style={{ fontSize: '0.8rem', color: '#111827', fontWeight: 600, marginTop: '4px' }}>Nationalité : {selectedBookingDetails.country || 'Maroc'}</div>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', fontWeight: 800, color: '#111827' }}>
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
                style={{ padding: '8px 16px', fontWeight: 600, color: '#111827', borderColor: '#bfdbfe', background: '#eff6ff' }}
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

      {/* Modale : Modifier le RIB / Coordonnées Bancaires */}
      {isEditRibModalOpen && (
        <div
          className="modal-overlay active"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditRibModalOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '500px' }}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsEditRibModalOpen(false)}
              aria-label="Fermer"
            >
              ✕
            </button>

            <div style={{ padding: '20px 24px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill green" style={{ marginBottom: '6px', display: 'inline-block' }}>
                Séquestre Bancaire CMI
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Modifier le RIB / Coordonnées Bancaires
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0' }}>
                Vos virements automatiques Tiki seront versés sur ce compte bancaire marocain.
              </p>
            </div>

            <form onSubmit={handleSaveRibModal} style={{ padding: '20px 24px 24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Établissement Bancaire *
                  </label>
                  <select
                    value={editingRibBank}
                    onChange={(e) => setEditingRibBank(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem', background: '#fff' }}
                  >
                    <option value="Attijariwafa Bank">Attijariwafa Bank</option>
                    <option value="Banque Populaire (BCP)">Banque Populaire (BCP)</option>
                    <option value="Bank of Africa (BMCE)">Bank of Africa (BMCE)</option>
                    <option value="CIH Bank">CIH Bank</option>
                    <option value="Société Générale Maroc">Société Générale Maroc</option>
                    <option value="Crédit Agricole du Maroc">Crédit Agricole du Maroc</option>
                    <option value="CFG Bank">CFG Bank</option>
                    <option value="Al Barid Bank">Al Barid Bank</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Titulaire du compte (Bénéficiaire) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingRibHolder}
                    onChange={(e) => setEditingRibHolder(e.target.value)}
                    placeholder="Nom complet ou raison sociale"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Numéro de RIB (24 chiffres normalisés Maroc) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={editingRibNumber}
                    onChange={(e) => setEditingRibNumber(e.target.value)}
                    placeholder="Ex: 007 780 0001234567890123 45"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.95rem', fontFamily: 'monospace', fontWeight: 700 }}
                  />
                  <small style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                    Chiffres saisis : {editingRibNumber.replace(/\D/g, '').length} / 24 chiffres requis
                  </small>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn-table-cancel"
                    onClick={() => setIsEditRibModalOpen(false)}
                    style={{ flex: 1, padding: '10px', fontSize: '0.88rem' }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="btn-dash-add-primary"
                    disabled={isSavingRib}
                    style={{ flex: 2, padding: '10px', fontSize: '0.88rem', fontWeight: 700 }}
                  >
                    {isSavingRib ? 'Enregistrement...' : 'Enregistrer le RIB'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {isAddRuleModalOpen && (
        <div
          className="modal-overlay active"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddRuleModalOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '480px' }}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsAddRuleModalOpen(false)}
              aria-label="Fermer"
            >
              ✕
            </button>

            <div style={{ padding: '20px 24px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill green" style={{ marginBottom: '6px', display: 'inline-block' }}>
                Tarification Spéciale
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Ajouter une règle saisonnière
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0' }}>
                Définissez une majoration pour les vacances ou événements sur "{pricingProp}".
              </p>
            </div>

            <form onSubmit={handleAddSeasonalRuleSubmit} style={{ padding: '20px 24px 24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Nom de la période / événement *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Période Ramadan & Aïd, Moussem, Vacances d'Hiver"
                    value={newRuleName}
                    onChange={(e) => setNewRuleName(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Dates de la période (Libellé affiché) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 10 mars — 12 avr. ou 15 juil. — 25 août"
                    value={newRuleDateLabel}
                    onChange={(e) => setNewRuleDateLabel(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Majoration tarifaire (%)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="number"
                      min="0"
                      max="150"
                      value={newRuleMarkupPct}
                      onChange={(e) => setNewRuleMarkupPct(e.target.value)}
                      style={{ width: '100px', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.95rem', fontWeight: 700 }}
                    />
                    <span style={{ fontWeight: 700, color: '#334155' }}>% en plus</span>
                    <span style={{ fontSize: '0.85rem', color: '#64748b', marginLeft: 'auto' }}>
                      = <strong>{Math.round(pricingBasePrice * (1 + (Number(newRuleMarkupPct) || 0) / 100))} MAD</strong> / nuit
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn-table-cancel"
                    onClick={() => setIsAddRuleModalOpen(false)}
                    style={{ flex: 1, padding: '10px', fontSize: '0.88rem' }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="btn-dash-add-primary"
                    style={{ flex: 2, padding: '10px', fontSize: '0.88rem', fontWeight: 700 }}
                  >
                    + Enregistrer la règle
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAddInterventionModalOpen && (
        <div
          className="modal-overlay active"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddInterventionModalOpen(false);
          }}
        >
          <div className="modal-card" style={{ maxWidth: '520px' }}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsAddInterventionModalOpen(false)}
              aria-label="Fermer"
            >
              ✕
            </button>

            <div style={{ padding: '20px 24px 12px', borderBottom: '1px solid #e2e8f0' }}>
              <span className="badge-status-pill blue" style={{ marginBottom: '6px', display: 'inline-block' }}>
                Ménage & Services
              </span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Planifier une intervention
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0' }}>
                Attribuez une tâche de ménage, de blanchisserie ou de maintenance technique.
              </p>
            </div>

            <form onSubmit={handleCreateInterventionSubmit} style={{ padding: '20px 24px 24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Logement concerné *
                  </label>
                  <select
                    className="dash-status-select"
                    value={newInterventionPropId || (properties[0]?.id || '')}
                    onChange={(e) => setNewInterventionPropId(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem' }}
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title || p.name} ({p.city || 'Maroc'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Intitulé de l'intervention *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Contrôle qualité & Inventaire, Ménage de sortie, Révision clim"
                    value={newInterventionTitle}
                    onChange={(e) => setNewInterventionTitle(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Type d'intervention
                    </label>
                    <select
                      value={newInterventionType}
                      onChange={(e) => setNewInterventionType(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                    >
                      <option value="menage">Ménage & Blanchisserie</option>
                      <option value="maintenance">Maintenance & Dépannage</option>
                      <option value="inspection">Contrôle qualité / Inventaire</option>
                      <option value="autre">Autre service</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Coût estimé (MAD)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="50"
                      placeholder="0"
                      value={newInterventionCost}
                      onChange={(e) => setNewInterventionCost(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Date et heure
                    </label>
                    <input
                      type="datetime-local"
                      value={newInterventionScheduledAt}
                      onChange={(e) => setNewInterventionScheduledAt(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Prestataire assigné
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Fatima, Karim El Mansouri, TechniClim"
                      value={newInterventionAssignee}
                      onChange={(e) => setNewInterventionAssignee(e.target.value)}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Instructions / Notes pour l'équipe
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Précisions d'accès, linge propre, consommables..."
                    value={newInterventionNotes}
                    onChange={(e) => setNewInterventionNotes(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '9px 12px', fontSize: '0.88rem', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px', marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn-table-cancel"
                    onClick={() => setIsAddInterventionModalOpen(false)}
                    style={{ padding: '9px 18px', fontSize: '0.88rem', borderRadius: '10px', width: 'auto' }}
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="btn-dash-add-primary"
                    disabled={isSubmittingIntervention}
                    style={{ padding: '9px 18px', fontSize: '0.88rem', fontWeight: 700, borderRadius: '10px', width: 'auto' }}
                  >
                    {isSubmittingIntervention ? 'Planification...' : '+ Planifier l\'intervention'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>
    </div>
  );
};
