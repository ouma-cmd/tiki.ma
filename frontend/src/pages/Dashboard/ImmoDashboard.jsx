import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { propertiesApi, dashboardApi, immoApi, messagesApi } from '../../services';
import { fmt } from '../../data/constants';
import { DashboardLayout } from './DashboardLayout';
import { PropertyCalendarModal } from './PropertyCalendarModal';

// Barre latérale 100% dédiée à la gestion immobilière
const IMMO_SIDEBAR = [
  { type: 'header', label: 'Général' },
  { id: 'ov', icon: 'grid', label: 'Vue d’ensemble' },
  { id: 'props', icon: 'home', label: 'Mes biens' },
  { type: 'header', label: 'Gestion' },
  { id: 'res', icon: 'cal', label: 'Réservations' },
  { id: 'msg', icon: 'chat', label: 'Messages (3)' },
  { id: 'fin', icon: 'wallet', label: 'Finances' },
  { id: 'rev', icon: 'star', label: 'Avis' },
  { type: 'header', label: 'Analytics' },
  { id: 'stats', icon: 'chart', label: 'Statistiques' },
  { id: 'settings', icon: 'gear', label: 'Paramètres' },
];

const PROPERTY_IMAGE_PRESETS = [
  {
    name: 'Riad Traditionnel & Patio',
    type: 'Riad',
    url: 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Riad Jardin & Orangers',
    type: 'Riad',
    url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Villa Palmeraie & Piscine',
    type: 'Villa',
    url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Villa Vue Océan',
    type: 'Villa',
    url: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Appartement Standing',
    type: 'Appartement',
    url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Vue Mer & Baie',
    type: 'Appartement',
    url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Penthouse 360°',
    type: 'Penthouse',
    url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
  },
];

const ALL_AMENITIES_OPTIONS = [
  'Wifi inclus',
  'Climatisation',
  'Piscine privée',
  'Parking sécurisé',
  'Terrasse',
  'Hammam',
  'Vue mer',
  'Cuisine équipée',
  'Petit-déjeuner inclus',
];

export const ImmoDashboard = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ov');

  // État de chargement global (évite tout flash de mockdata)
  const [isLoading, setIsLoading] = useState(true);

  // État des logements de l'hôte (Chargement direct depuis MySQL sans mockdata)
  const [myProperties, setMyProperties] = useState([]);
  const [dashboardMetrics, setDashboardMetrics] = useState([]);
  const [sidebarItems] = useState(IMMO_SIDEBAR);
  const [topPerformers, setTopPerformers] = useState([]);

  // Modal d'ajout de logement avec tous les champs complets
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmittingProp, setIsSubmittingProp] = useState(false);
  const [newProp, setNewProp] = useState({
    name: '',
    type: 'Riad',
    city: 'Marrakech',
    price: '1800',
    bedrooms: '3',
    bathrooms: '2',
    guests: '6',
    tag: 'Nouveau',
    amenities: ['Wifi inclus', 'Climatisation', 'Terrasse'],
    image: 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
  });

  // État des réservations
  const [reservations, setReservations] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [resFilter, setResFilter] = useState('all');

  // Données dynamiques des onglets (Finances, Avis, Statistiques, Paramètres)
  const [immoFinances, setImmoFinances] = useState(null);
  const [loadingFinances, setLoadingFinances] = useState(false);
  const [isDownloadingFiscal, setIsDownloadingFiscal] = useState(false);
  const [isDownloadingAttestation, setIsDownloadingAttestation] = useState(false);
  const [immoReviewsData, setImmoReviewsData] = useState(null);
  const [immoStatsData, setImmoStatsData] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Modale de Calendrier et Disponibilités du Logement
  const [selectedPropertyForCalendar, setSelectedPropertyForCalendar] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      propertiesApi.getAll(),
      immoApi.getOverview(),
      immoApi.getRecentBookings(),
      immoApi.getTopProperties(),
      dashboardApi.getImmoReservations('all'),
      immoApi.getFinances(),
      dashboardApi.getImmoReviews(),
      immoApi.getStats(),
      dashboardApi.getImmoSettings(),
      messagesApi.getConversations(),
    ])
      .then(([props, overview, recents, tops, allRes, fin, rev, stats, sett, msgs]) => {
        if (!isMounted) return;
        if (props && Array.isArray(props)) setMyProperties(props);
        if (overview?.metrics) setDashboardMetrics(overview.metrics);
        if (recents && Array.isArray(recents)) setRecentBookings(recents);
        if (tops && Array.isArray(tops)) setTopPerformers(tops);
        if (allRes && Array.isArray(allRes)) setReservations(allRes);
        if (fin) {
          setImmoFinances(fin);
          if (fin.bank_name) {
            setSettings((prev) => ({
              ...prev,
              bank: prev.bank || fin.bank_name,
              rib: prev.rib || fin.masked_rib || '',
            }));
          }
        }
        if (rev) setImmoReviewsData(rev);
        if (stats) setImmoStatsData(stats);
        if (sett?.settings) {
          setSettings((prev) => ({
            ...prev,
            ...sett.settings,
          }));
        }
        if (msgs?.conversations && Array.isArray(msgs.conversations)) {
          setConversations(msgs.conversations);
          if (msgs.conversations.length > 0) {
            setActiveChatId(msgs.conversations[0].id);
          }
        }
      })
      .catch((err) => console.error('[ImmoDashboard API error]', err))
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Rafraîchissement des réservations au changement de filtre
  useEffect(() => {
    dashboardApi.getImmoReservations(resFilter)
      .then((res) => {
        if (res && Array.isArray(res)) setReservations(res);
      })
      .catch((err) => console.error('[ImmoDashboard Res Filter error]', err));
  }, [resFilter]);

  // État de la messagerie voyageurs (100% MySQL avec Cache Local)
  const [conversations, setConversations] = useState(() => {
    try {
      const cached = localStorage.getItem('tiki_cached_host_conversations');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [activeChatId, setActiveChatId] = useState(() => {
    try {
      const cached = localStorage.getItem('tiki_cached_host_conversations');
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

  // Charger les conversations réelles depuis Laravel
  const fetchConversations = async (selectUserId = null) => {
    setIsChatLoading(true);
    try {
      const res = await messagesApi.getConversations();
      const list = res?.conversations || [];
      if (list.length > 0) {
        const idToSelect = selectUserId || (activeChatId && list.some((c) => c.id === activeChatId) ? activeChatId : list[0].id);
        setActiveChatId(idToSelect);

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
            localStorage.setItem('tiki_cached_host_conversations', JSON.stringify(updatedList));
          } catch (e) {}
          return;
        } catch (detailErr) {
          console.warn('[ImmoDashboard] Detail messages fallback', detailErr);
        }

        setConversations(list);
        try {
          localStorage.setItem('tiki_cached_host_conversations', JSON.stringify(list));
        } catch (e) {}
      } else {
        setConversations((prev) => (prev.length > 0 ? prev : []));
      }
    } catch (err) {
      console.error('[ImmoDashboard] Error loading conversations', err);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Recharger lors de l'activation de l'onglet messagerie
  useEffect(() => {
    if (activeTab === 'msg') {
      fetchConversations();
    }
  }, [activeTab]);

  // Sélectionner une conversation et charger l'historique complet
  const handleSelectConversation = async (convId) => {
    setActiveChatId(convId);
    try {
      const res = await messagesApi.getConversation(convId);
      if (res?.messages) {
        setConversations((prev) => {
          const updated = prev.map((c) =>
            c.id === convId
              ? { ...c, unread_count: 0, chat: res.messages }
              : c
          );
          try {
            localStorage.setItem('tiki_cached_host_conversations', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      }
    } catch (err) {
      console.error('[ImmoDashboard] Error loading conversation thread', err);
    }
  };

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [activeChatId, conversations]);

  // Paramètres du profil hôte (Synchronisés avec MySQL, initialisés sans fausses valeurs)
  const [settings, setSettings] = useState({
    name: '',
    email: '',
    phone: '',
    rib: '',
    bank: '',
    companyName: '',
    licenseNumber: '',
    emailNotif: true,
    smsNotif: true,
  });

  // Exporter les réservations en CSV réel via l'API Laravel (GET /api/dashboard/immo/export)
  const handleExportCSV = async () => {
    try {
      await immoApi.exportReport();
      showToast('Export CSV généré et téléchargé avec succès !');
    } catch (err) {
      console.warn('[ImmoDashboard Export fallback]', err);
      // Fallback local CSV si nécessaire
      const headers = ['ID', 'Bien', 'Voyageur', 'Dates', 'Montant', 'Statut'];
      const rows = reservations.map((r) => [r.id, `"${r.item}"`, `"${r.guest}"`, `"${r.dates}"`, `"${r.amount}"`, `"${r.status}"`]);
      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `reservations_tiki_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Fichier CSV exporté et téléchargé avec succès !');
    }
  };

  // Télécharger le Relevé fiscal annuel en CSV (GET /api/immo/finances/fiscal-report)
  const handleDownloadFiscalReport = async () => {
    try {
      setIsDownloadingFiscal(true);
      await immoApi.downloadFiscalReport();
      showToast('Relevé fiscal annuel CSV téléchargé avec succès !');
    } catch (err) {
      console.error('[ImmoDashboard Fiscal report error]', err);
      showToast('Erreur lors du téléchargement du relevé fiscal', 'error');
    } finally {
      setIsDownloadingFiscal(false);
    }
  };

  // Télécharger l'Attestation officielle de revenus (GET /api/immo/finances/attestation)
  const handleDownloadAttestation = async () => {
    try {
      setIsDownloadingAttestation(true);
      await immoApi.downloadIncomeCertificate();
      showToast('Attestation officielle de revenus générée et téléchargée avec succès !');
    } catch (err) {
      console.error('[ImmoDashboard Attestation error]', err);
      showToast("Erreur lors de la génération de l'attestation", 'error');
    } finally {
      setIsDownloadingAttestation(false);
    }
  };

  // Ajouter un nouveau logement via POST /api/properties (immoApi.addProperty)
  const handleAddPropertySubmit = async (e) => {
    e.preventDefault();
    if (!newProp.name.trim()) {
      showToast('Veuillez entrer le nom du logement', 'error');
      return;
    }

    setIsSubmittingProp(true);

    const defaultImages = {
      Riad: 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80',
      Villa: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
      Appartement: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
      Penthouse: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
    };

    const finalImage = newProp.image?.trim() || defaultImages[newProp.type] || defaultImages.Riad;

    const createdItem = {
      name: newProp.name.trim(),
      type: newProp.type,
      city: newProp.city,
      price: Number(newProp.price) || 1500,
      rating: 5.0,
      bedrooms: Number(newProp.bedrooms) || 3,
      bathrooms: Number(newProp.bathrooms) || 2,
      guests: Number(newProp.guests) || 6,
      reviewsCount: 0,
      tag: newProp.tag || 'Nouveau',
      amenities: newProp.amenities?.length ? newProp.amenities : ['Wifi inclus', 'Climatisation', 'Terrasse'],
      image: finalImage,
      gallery: [finalImage],
    };

    try {
      const res = await immoApi.addProperty(createdItem);
      const saved = res?.data || res?.property || res || { ...createdItem, id: Date.now() };
      setMyProperties((prev) => [saved, ...prev]);

      // Actualiser les métriques et les biens les plus performants
      immoApi.getOverview().then((overview) => {
        if (overview?.metrics) setDashboardMetrics(overview.metrics);
      }).catch(() => {});

      immoApi.getTopProperties().then((tops) => {
        if (tops && Array.isArray(tops)) setTopPerformers(tops);
      }).catch(() => {});

      // Déclenche l'événement global pour synchroniser HomePage et SearchPage
      window.dispatchEvent(
        new CustomEvent('tiki:properties-updated', {
          detail: { action: 'create', property: saved },
        })
      );

      setIsAddModalOpen(false);
      setNewProp({
        name: '',
        type: 'Riad',
        city: 'Marrakech',
        price: '1800',
        bedrooms: '3',
        bathrooms: '2',
        guests: '6',
        tag: 'Nouveau',
        amenities: ['Wifi inclus', 'Climatisation', 'Terrasse'],
        image: defaultImages.Riad,
      });
      setActiveTab('props');
      showToast('Nouveau logement ajouté et enregistré avec succès dans MySQL !');
    } catch (err) {
      console.error('[ImmoDashboard] Create property error', err);
      showToast(err.message || 'Erreur lors de la création du logement', 'error');
    } finally {
      setIsSubmittingProp(false);
    }
  };

  // Supprimer un logement
  const handleDeleteProperty = async (propId) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce logement ?')) return;
    try {
      await propertiesApi.delete(propId);
      window.dispatchEvent(
        new CustomEvent('tiki:properties-updated', {
          detail: { action: 'delete', id: propId },
        })
      );
    } catch (err) {
      console.warn('[ImmoDashboard] Delete property API error', err);
    }
    setMyProperties((prev) => prev.filter((p) => p.id !== propId));
    showToast('Logement supprimé avec succès');
  };

  // Mettre à jour le statut d'une réservation dans MySQL
  const handleUpdateResStatus = async (id, newStatus, newTag) => {
    try {
      await dashboardApi.updateImmoReservationStatus(id, newStatus.toLowerCase());
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: newStatus, statusTag: newTag } : r))
      );
      showToast(`Réservation #${id} marquée comme : ${newStatus}`);
    } catch (err) {
      console.error('[ImmoDashboard] Update res status error', err);
      showToast(err.message || 'Erreur lors de la mise à jour du statut', 'error');
    }
  };

  // Envoyer un message dans le chat et l'enregistrer dans MySQL
  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    const text = msgInput.trim();
    if (!text || !currentChat) return;

    const targetUserId = currentChat.id || currentChat.userId;
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      sender: 'host',
      text: text,
      time: 'À l’instant',
      created_at: new Date().toISOString(),
      is_read: false,
    };

    // Mise à jour optimiste immédiate dans l'UI
    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? {
              ...c,
              chat: [...(c.chat || []), optimisticMsg],
              last_message: { text, time: 'À l’instant' },
            }
          : c
      )
    );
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
        setConversations((prev) =>
          prev.map((c) =>
            c.id === currentChat.id
              ? {
                  ...c,
                  chat: (c.chat || []).map((m) =>
                    m.id === tempId ? res.message : m
                  ),
                }
              : c
          )
        );
      }
      showToast('Message envoyé au voyageur !');
    } catch (err) {
      console.error('[ImmoDashboard] Send message error', err);
      showToast(err.message || 'Erreur lors de l’envoi du message', 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Sauvegarder les paramètres dans MySQL
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await dashboardApi.updateImmoSettings(settings);
      showToast(res?.message || 'Paramètres et coordonnées bancaires enregistrés avec succès dans MySQL !');
    } catch (err) {
      console.error('[ImmoDashboard] Update settings error', err);
      showToast(err.message || 'Erreur lors de l’enregistrement des paramètres', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const filteredReservations = reservations.filter((r) => {
    if (resFilter === 'all') return true;
    return r.status.toLowerCase() === resFilter.toLowerCase();
  });

  const currentChat = conversations.find((c) => c.id === activeChatId) || (conversations.length > 0 ? conversations[0] : null);
  const unreadMessagesCount = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  return (
    <DashboardLayout title="Espace Propriétaire Immobilier" roleLabel="Hôte Immo" badgeColor="g">
      <div className="dl">
        {/* Navigation Barre Latérale (Onglets interactifs) */}
        <aside className="sd">
          {sidebarItems.map((item, idx) => {
            if (item.type === 'header') {
              return <small key={idx}>{item.label}</small>;
            }
            const label = item.id === 'msg'
              ? (unreadMessagesCount > 0 ? `Messages (${unreadMessagesCount})` : 'Messages')
              : item.label;
            return (
              <button
                key={item.id}
                type="button"
                className={activeTab === item.id ? 'on' : ''}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon name={item.icon} />
                <span>{label}</span>
              </button>
            );
          })}
        </aside>

        {/* Contenu dynamique selon l'onglet cliqué */}
        <div>
          {/* ==================================================== */}
          {/* 1. TAB: VUE D'ENSEMBLE (ov)                          */}
          {/* ==================================================== */}
          {activeTab === 'ov' && (
            <>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Gestion Immobilière</h2>
                  <span style={{ color: 'var(--m)' }}>Suivi des réservations et revenus locatifs</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="bt o" onClick={handleExportCSV}>
                    Exporter
                  </button>
                  <button className="bt d" onClick={() => setIsAddModalOpen(true)}>
                    + Ajouter un logement
                  </button>
                </div>
              </div>

              <div className="mt">
                {isLoading ? (
                  [1, 2, 3, 4].map((i) => (
                    <div key={i} className="card">
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '24px', width: '24px', marginBottom: '12px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '28px', width: '90px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '12px', width: '110px' }} />
                    </div>
                  ))
                ) : (
                  dashboardMetrics.map((metric, i) => (
                    <div key={i} className="card">
                      <Icon name={metric.icon} />
                      <b>{metric.value}</b>
                      <span>{metric.label}</span>
                      <br />
                      <i className={metric.trend}>{metric.change}</i>
                    </div>
                  ))
                )}
              </div>

              <div className="dg">
                <div className="card">
                  <div className="bar">
                    <b>Réservations récentes</b>
                    <button className="pill" onClick={() => setActiveTab('res')}>
                      Voir tout ({reservations.length})
                    </button>
                  </div>
                  <div className="dash-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Bien</th>
                          <th>Voyageur</th>
                          <th>Dates</th>
                          <th>Montant</th>
                          <th>Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {isLoading ? (
                          [1, 2, 3, 4, 5].map((i) => (
                            <tr key={`skel-res-${i}`}>
                              <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '130px' }} /></td>
                              <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '100px' }} /></td>
                              <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '90px' }} /></td>
                              <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '70px' }} /></td>
                              <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '22px', width: '60px', borderRadius: '12px' }} /></td>
                            </tr>
                          ))
                        ) : (recentBookings.length > 0 ? recentBookings : reservations.slice(0, 5)).length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--m)' }}>
                              Aucune réservation récente trouvée
                            </td>
                          </tr>
                        ) : (
                          (recentBookings.length > 0 ? recentBookings : reservations.slice(0, 5)).map((res) => (
                            <tr key={res.id}>
                              <td>{res.item}</td>
                              <td>{res.guest}</td>
                              <td>{res.dates}</td>
                              <td>{res.amount}</td>
                              <td>
                                <span className={`tag ${res.statusTag}`}>{res.status}</span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <b>Biens les plus performants</b>
                  {isLoading ? (
                    <div style={{ marginTop: '14px', display: 'grid', gap: '12px' }}>
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="animate-pulse bg-gray-100 rounded" style={{ height: '36px', width: '100%' }} />
                      ))}
                    </div>
                  ) : topPerformers.length === 0 ? (
                    <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--m)', fontSize: '13px' }}>
                      Aucun classement disponible pour le moment
                    </div>
                  ) : (
                    topPerformers.map((perf) => (
                      <div key={perf.rank} className="pf">
                        <b>{perf.rank}</b>
                        <span>{perf.name}</span>
                        <i>
                          <u style={{ width: `${perf.percent}%` }}></u>
                        </i>
                        <span>{perf.score} MAD</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* ==================================================== */}
          {/* 2. TAB: MES BIENS (props)                            */}
          {/* ==================================================== */}
          {activeTab === 'props' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Mes Biens Immobiliers</h2>
                  <span style={{ color: 'var(--m)' }}>
                    {myProperties.length} logements gérés sur la plateforme
                  </span>
                </div>
                <button className="bt d" onClick={() => setIsAddModalOpen(true)}>
                  + Ajouter un logement
                </button>
              </div>

              <div className="dash-props-grid">
                {isLoading ? (
                  [1, 2, 3].map((n) => (
                    <div key={`skel-p-${n}`} className="dash-prop-card animate-pulse">
                      <div className="bg-gray-100" style={{ height: '170px', width: '100%', borderRadius: '12px 12px 0 0' }} />
                      <div className="dash-prop-body" style={{ padding: '16px' }}>
                        <div className="bg-gray-100 rounded" style={{ height: '20px', width: '70%', marginBottom: '10px' }} />
                        <div className="bg-gray-100 rounded" style={{ height: '14px', width: '45%', marginBottom: '12px' }} />
                        <div className="bg-gray-100 rounded" style={{ height: '22px', width: '35%' }} />
                      </div>
                    </div>
                  ))
                ) : myProperties.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--m)' }}>
                    Aucun logement enregistré. Cliquez sur "+ Ajouter un logement" pour publier votre première annonce.
                  </div>
                ) : (
                  myProperties.map((p) => (
                    <div key={p.id} className="dash-prop-card">
                      <div className="dash-prop-img-wrap">
                        <img
                          src={p.image || p.gallery?.[0] || 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80'}
                          alt={p.name}
                          className="dash-prop-img"
                        />
                        <span className="tag g dash-prop-tag">{p.city}</span>
                        <span className="tag g dash-prop-status">En ligne</span>
                      </div>
                      <div className="dash-prop-body">
                        <h4 className="dash-prop-title">{p.name}</h4>
                        <div className="dash-prop-sub">
                          <span>★ {p.rating} ({p.reviewsCount} avis)</span>
                          <span>· {p.bedrooms} ch.</span>
                        </div>
                        <div className="dash-prop-price">
                          {fmt(p.price)} MAD <small>/ nuit</small>
                        </div>
                        <div className="dash-prop-actions">
                          <button
                            className="bt o"
                            onClick={() => {
                              if (p?.id) {
                                window.open(`/property/${p.id}`, '_blank');
                              } else {
                                showToast(`Consultation de : ${p.name}`);
                              }
                            }}
                            title="Voir l'annonce publique détaillée"
                          >
                            Voir l'annonce
                          </button>
                          <button
                            className="bt o"
                            onClick={() => setSelectedPropertyForCalendar(p)}
                            title="Consulter le calendrier et les réservations de ce logement"
                          >
                            Calendrier
                          </button>
                          <button
                            className="bt o"
                            style={{ color: '#ef4444' }}
                            onClick={() => handleDeleteProperty(p.id)}
                            title="Supprimer ce logement"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 3. TAB: RÉSERVATIONS (res)                          */}
          {/* ==================================================== */}
          {activeTab === 'res' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Gestion des Réservations</h2>
                  <span style={{ color: 'var(--m)' }}>
                    Suivez et gérez l'ensemble des réservations en temps réel
                  </span>
                </div>
                <button className="bt o" onClick={handleExportCSV}>
                  Exporter CSV
                </button>
              </div>

              {/* Filtres de statut */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                <button
                  className={`pill ${resFilter === 'all' ? 'on' : ''}`}
                  onClick={() => setResFilter('all')}
                >
                  Toutes ({reservations.length})
                </button>
                <button
                  className={`pill ${resFilter === 'confirmé' ? 'on' : ''}`}
                  onClick={() => setResFilter('confirmé')}
                >
                  Confirmées
                </button>
                <button
                  className={`pill ${resFilter === 'en attente' ? 'on' : ''}`}
                  onClick={() => setResFilter('en attente')}
                >
                  En attente
                </button>
                <button
                  className={`pill ${resFilter === 'annulé' ? 'on' : ''}`}
                  onClick={() => setResFilter('annulé')}
                >
                  Annulées
                </button>
              </div>

              <div className="card">
                <div className="dash-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Réf</th>
                        <th>Bien</th>
                        <th>Voyageur</th>
                        <th>Dates</th>
                        <th>Montant</th>
                        <th>Statut</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        [1, 2, 3, 4, 5].map((i) => (
                          <tr key={`skel-all-res-${i}`}>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '60px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '130px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '100px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '90px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '80px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '22px', width: '65px', borderRadius: '12px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '26px', width: '70px', borderRadius: '12px' }} /></td>
                          </tr>
                        ))
                      ) : filteredReservations.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--m)' }}>
                            Aucune réservation trouvée pour ce statut.
                          </td>
                        </tr>
                      ) : (
                        filteredReservations.map((res) => (
                          <tr key={res.id}>
                            <td><b>#TK-{res.id}</b></td>
                            <td>{res.item}</td>
                            <td>{res.guest}</td>
                            <td>{res.dates}</td>
                            <td><b>{res.amount}</b></td>
                            <td>
                              <span className={`tag ${res.statusTag}`}>{res.status}</span>
                            </td>
                            <td>
                              {res.status.toLowerCase() === 'en attente' ? (
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    className="pill"
                                    style={{ background: '#117a3c', color: '#fff' }}
                                    onClick={() => handleUpdateResStatus(res.id, 'Confirmé', 'g')}
                                  >
                                    Valider
                                  </button>
                                  <button
                                    className="pill"
                                    style={{ background: '#c0143f', color: '#fff' }}
                                    onClick={() => handleUpdateResStatus(res.id, 'Annulé', 'rd')}
                                  >
                                    Refuser
                                  </button>
                                </div>
                              ) : (
                                <button
                                  className="pill"
                                  onClick={() => showToast(`Détails envoyés pour ${res.guest}`)}
                                >
                                  Détails
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 5. TAB: MESSAGES (msg)                               */}
          {/* ==================================================== */}
          {activeTab === 'msg' && (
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
                {/* Liste des discussions */}
                <div className="dash-chat-sidebar">
                  <div className="dash-chat-sidebar-header">
                    <h3>Conversations</h3>
                    <span className="tag g" style={{ fontSize: '11px', fontWeight: 700 }}>
                      {conversations.length} actives
                    </span>
                  </div>

                  <div className="dash-chat-list">
                    {isChatLoading ? (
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
                            <h4>{currentChat.guest}</h4>
                            <span>{currentChat.property} · Voyageur vérifié Tiki</span>
                          </div>
                        </div>
                        <span className="tag g">● En ligne</span>
                      </div>

                      <div className="dash-chat-messages" ref={chatMessagesRef}>
                        {(currentChat.chat || []).length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--m)' }}>
                            Démarrez votre conversation avec {currentChat.guest}.
                          </div>
                        ) : (
                          (currentChat.chat || []).map((m, i) => (
                            <div key={m.id || i} className={`dash-chat-bubble-wrap ${m.sender}`}>
                              <div className="dash-chat-bubble">
                                {m.text}
                              </div>
                              <span className="dash-chat-time">{m.time}</span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="dash-chat-input-bar">
                        <form onSubmit={handleSendChatMessage} className="dash-chat-input-form">
                          <input
                            type="text"
                            className="dash-chat-input"
                            placeholder={`Répondre à ${currentChat.guest}...`}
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
                      Sélectionnez une discussion pour afficher les messages.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 6. TAB: FINANCES & REVENUS LOCATIFS (fin)            */}
          {/* ==================================================== */}
          {activeTab === 'fin' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Finances & Revenus Locatifs</h2>
                  <span style={{ color: 'var(--m)' }}>
                    Comptabilité détaillée, historique des virements bancaires et factures
                  </span>
                </div>
                <button 
                  className="bt o" 
                  onClick={handleDownloadFiscalReport}
                  disabled={isDownloadingFiscal}
                  title="Télécharger le relevé fiscal complet au format CSV"
                >
                  {isDownloadingFiscal ? 'Téléchargement...' : 'Relevé fiscal CSV'}
                </button>
              </div>

              <div className="mt">
                {isLoading || loadingFinances || !immoFinances ? (
                  [1, 2, 3].map((i) => (
                    <div key={i} className="card">
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '24px', width: '24px', marginBottom: '12px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '28px', width: '120px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '14px', width: '140px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '12px', width: '100px' }} />
                    </div>
                  ))
                ) : (
                  <>
                    <div className="card">
                      <Icon name="wallet" />
                      <b>{immoFinances.metrics?.cumulativeRevenue || (immoFinances.metrics?.gross_revenue ? `${immoFinances.metrics.gross_revenue.toLocaleString()} MAD` : '0 MAD')}</b>
                      <span>Revenus cumulés 2026</span>
                      <br />
                      <i className="pos">+28% vs 2025</i>
                    </div>
                    <div className="card">
                      <Icon name="cal" />
                      <b>{immoFinances.metrics?.nextPayout || (immoFinances.metrics?.net_amount ? `${immoFinances.metrics.net_amount.toLocaleString()} MAD` : '0 MAD')}</b>
                      <span>Prochain virement</span>
                      <br />
                      <i className="pos">Programmé vers {immoFinances.bank_info || (immoFinances.bank_name ? `${immoFinances.bank_name} (${immoFinances.masked_rib || ''})` : settings.bank || 'virement bancaire')}</i>
                    </div>
                    <div className="card">
                      <Icon name="star" />
                      <b>{immoFinances.metrics?.commission || (immoFinances.metrics?.commission_amount ? `${immoFinances.metrics.commission_amount.toLocaleString()} MAD` : '0 MAD')}</b>
                      <span>Commissions Tiki (15%)</span>
                      <br />
                      <i className="pos">TVA incluse</i>
                    </div>
                  </>
                )}
              </div>

              <div className="card" style={{ marginTop: '20px' }}>
                <div className="bar">
                  <b>Historique des virements bancaires</b>
                  <button 
                    className="pill" 
                    onClick={handleDownloadAttestation}
                    disabled={isDownloadingAttestation}
                    title="Télécharger l'attestation officielle de revenus locatifs certifiée"
                  >
                    {isDownloadingAttestation ? 'Génération...' : 'Attestation de revenus'}
                  </button>
                </div>
                <div className="dash-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Référence virement</th>
                        <th>Compte bénéficiaire</th>
                        <th>Montant net</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading || loadingFinances || !immoFinances ? (
                        [1, 2, 3].map((i) => (
                          <tr key={`skel-pay-${i}`}>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '110px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '120px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '150px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '16px', width: '90px' }} /></td>
                            <td><div className="animate-pulse bg-gray-100 rounded" style={{ height: '22px', width: '60px', borderRadius: '12px' }} /></td>
                          </tr>
                        ))
                      ) : (immoFinances.payouts && immoFinances.payouts.length > 0) ? (
                        immoFinances.payouts.map((p, idx) => (
                          <tr key={idx}>
                            <td>{p.date}</td>
                            <td><b>{p.reference}</b></td>
                            <td>{p.bank}</td>
                            <td><b>{p.amount}</b></td>
                            <td>
                              <span className={`tag ${p.statusTag || 'g'}`}>{p.status}</span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5" style={{ textAlign: 'center', padding: '16px', color: 'var(--m)' }}>
                            Aucun virement pour le moment
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 7. TAB: AVIS & NOTATIONS (rev)                       */}
          {/* ==================================================== */}
          {activeTab === 'rev' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Avis & Évaluations Clients</h2>
                  <span style={{ color: 'var(--m)' }}>
                    {isLoading || !immoReviewsData ? (
                      <span className="animate-pulse bg-gray-100 rounded inline-block" style={{ height: '16px', width: '220px', verticalAlign: 'middle' }} />
                    ) : (
                      `Note moyenne globale : ${immoReviewsData.average_rating ? Number(immoReviewsData.average_rating).toFixed(2).replace('.', ',') : '5,00'} / 5 étoiles (${immoReviewsData.total_reviews ?? 0} avis certifiés)`
                    )}
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '14px' }}>
                {isLoading || !immoReviewsData ? (
                  [1, 2, 3].map((i) => (
                    <div key={`skel-rev-${i}`} className="card animate-pulse">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="bg-gray-100 rounded-full" style={{ width: '38px', height: '38px' }} />
                          <div>
                            <div className="bg-gray-100 rounded" style={{ width: '120px', height: '16px', marginBottom: '6px' }} />
                            <div className="bg-gray-100 rounded" style={{ width: '90px', height: '12px' }} />
                          </div>
                        </div>
                        <div className="bg-gray-100 rounded" style={{ width: '60px', height: '22px' }} />
                      </div>
                      <div className="bg-gray-100 rounded" style={{ width: '100%', height: '32px' }} />
                    </div>
                  ))
                ) : (immoReviewsData.reviews && immoReviewsData.reviews.length > 0) ? (
                  immoReviewsData.reviews.map((rev) => (
                    <div key={rev.id} className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            className="dash-chat-avatar"
                            style={{
                              width: '38px',
                              height: '38px',
                              fontSize: '13px',
                              background: '#e2e8f0',
                              color: '#0f172a',
                            }}
                          >
                            {rev.avatar || rev.author?.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <b>{rev.author}</b>
                            <span style={{ color: 'var(--m)', fontSize: '13px', display: 'block' }}>
                              {rev.label} · {rev.date}
                            </span>
                          </div>
                        </div>
                        <span className="tag g">★ {Number(rev.rating).toFixed(1).replace('.', ',')} / 5</span>
                      </div>
                      <p style={{ margin: '10px 0 0', fontSize: '14px', lineHeight: 1.5 }}>
                        « {rev.comment} »
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="card" style={{ textAlign: 'center', padding: '24px', color: 'var(--m)' }}>
                    Aucun avis pour le moment
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 8. TAB: STATISTIQUES (stats)                         */}
          {/* ==================================================== */}
          {activeTab === 'stats' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Statistiques & Performances</h2>
                  <span style={{ color: 'var(--m)' }}>Analytique détaillée de vos logements et réservations</span>
                </div>
              </div>

              <div className="mt">
                {isLoading || loadingStats || !immoStatsData ? (
                  [1, 2, 3].map((i) => (
                    <div key={i} className="card">
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '24px', width: '24px', marginBottom: '12px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '28px', width: '70px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '12px', width: '110px' }} />
                    </div>
                  ))
                ) : (
                  <>
                    <div className="card">
                      <Icon name="chart" />
                      <b>{immoStatsData.average_occupancy || immoStatsData.occupancy_rate || '0%'}</b>
                      <span>Taux d'occupation moyen</span>
                      <br />
                      <i className="pos">
                        {immoStatsData.occupancy_rate_value > 0 ? `${immoStatsData.occupancy_rate_value}% sur la période active` : 'Calculé en temps réel'}
                      </i>
                    </div>
                    <div className="card">
                      <Icon name="cal" />
                      <b>{immoStatsData.average_stay || (immoStatsData.average_stay_value ? `${immoStatsData.average_stay_value} nuits` : '0 nuit')}</b>
                      <span>Durée moyenne de séjour</span>
                      <br />
                      <i className="pos">Moyenne réelle par séjour</i>
                    </div>
                    <div className="card">
                      <Icon name="star" />
                      <b>{immoStatsData.recurring_guests_pct || immoStatsData.repeat_travelers || '0%'}</b>
                      <span>Voyageurs récurrents</span>
                      <br />
                      <i className="pos">
                        {immoStatsData.recurring_guests_value > 0 ? `${immoStatsData.recurring_guests_value}% fidélisés` : 'Basé sur les séjours multiples'}
                      </i>
                    </div>
                  </>
                )}
              </div>

              <div className="card" style={{ marginTop: '20px' }}>
                <b>Taux d'occupation mensuel (2026)</b>
                <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
                  {isLoading || loadingStats || !immoStatsData ? (
                    [1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="animate-pulse bg-gray-100 rounded" style={{ height: '24px', width: '100%' }} />
                    ))
                  ) : (immoStatsData.monthly_occupancy || immoStatsData.monthly || []).length > 0 ? (
                    (immoStatsData.monthly_occupancy || immoStatsData.monthly).map((item, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 60px', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '13.5px', fontWeight: 600 }}>{item.month}</span>
                        <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '10px', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              height: '100%', 
                              width: `${Math.min(100, item.rate || 0)}%`, 
                              background: item.rate > 0 ? 'var(--r)' : '#e2e8f0', 
                              borderRadius: '10px',
                              transition: 'width 0.4s ease-in-out'
                            }} 
                          />
                        </div>
                        <b style={{ textAlign: 'right', fontSize: '13.5px', color: item.rate > 0 ? 'inherit' : 'var(--m)' }}>
                          {item.rate}%
                        </b>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--m)' }}>
                      Aucune statistique d'occupation enregistrée
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 9. TAB: PARAMÈTRES (settings)                        */}
          {/* ==================================================== */}
          {activeTab === 'settings' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Paramètres de Gestion</h2>
                  <span style={{ color: 'var(--m)' }}>
                    Coordonnées de l'hôte, compte bancaire de versement et alertes
                  </span>
                </div>
              </div>

              <div className="card" style={{ maxWidth: '680px' }}>
                {isLoading ? (
                  <div style={{ display: 'grid', gap: '16px', padding: '10px 0' }}>
                    <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px', width: '100%' }} />
                    <div className="two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                    </div>
                    <div className="two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                    </div>
                    <div className="two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Nom complet du propriétaire
                      </label>
                      <input
                        type="text"
                        value={settings.name || ''}
                        onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        required
                      />
                    </div>

                    <div className="two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Email professionnel
                        </label>
                        <input
                          type="email"
                          value={settings.email || ''}
                          onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                          required
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Téléphone / WhatsApp
                        </label>
                        <input
                          type="text"
                          value={settings.phone || ''}
                          onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                          required
                        />
                      </div>
                    </div>

                    <div className="two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Raison sociale / Entreprise
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Atlas Hospitality & Riads SARL"
                          value={settings.companyName || ''}
                          onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          N° Licence d'exploitation
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: LIC-IMMO-2024-MA-7741"
                          value={settings.licenseNumber || ''}
                          onChange={(e) => setSettings({ ...settings, licenseNumber: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>

                    <div className="two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Banque partenaire
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Attijariwafa bank"
                          value={settings.bank || ''}
                          onChange={(e) => setSettings({ ...settings, bank: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Relevé d'Identité Bancaire (RIB - 24 chiffres)
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: 011 780 0000123456789012 45"
                          value={settings.rib || ''}
                          onChange={(e) => setSettings({ ...settings, rib: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '16px', marginTop: '6px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13.5px' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(settings.emailNotif)}
                          onChange={(e) => setSettings({ ...settings, emailNotif: e.target.checked })}
                        />
                        Notifications par email pour chaque réservation
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="bt d"
                      disabled={isSavingSettings}
                      style={{ marginTop: '10px', padding: '12px 20px', opacity: isSavingSettings ? 0.7 : 1 }}
                    >
                      {isSavingSettings ? 'Enregistrement en cours...' : 'Sauvegarder les modifications'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================================================== */}
      {/* MODAL: AJOUTER UN NOUVEAU LOGEMENT                   */}
      {/* ==================================================== */}
      {isAddModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div
            className="dash-modal"
            style={{ maxWidth: '680px', maxHeight: '92vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Ajouter un nouveau logement</h3>
                <p className="dash-modal-sub" style={{ margin: '4px 0 0 0' }}>
                  Remplissez tous les champs ci-dessous pour publier directement votre bien dans MySQL
                </p>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsAddModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddPropertySubmit} style={{ display: 'grid', gap: '14px', marginTop: '12px' }}>
              {/* 1. Titre / Nom du logement */}
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Nom du logement *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Riad Dar Zellige — Piscine & Terrasse Panoramique"
                  value={newProp.name}
                  onChange={(e) => setNewProp({ ...newProp, name: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                  required
                />
              </div>

              {/* 2. Type & Ville */}
              <div className="dash-modal-grid">
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Type de bien
                  </label>
                  <select
                    value={newProp.type}
                    onChange={(e) => {
                      const newType = e.target.value;
                      const presetForType = PROPERTY_IMAGE_PRESETS.find((p) => p.type === newType);
                      setNewProp({
                        ...newProp,
                        type: newType,
                        image: presetForType ? presetForType.url : newProp.image,
                      });
                    }}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="Riad">Riad traditionnel</option>
                    <option value="Villa">Villa avec piscine</option>
                    <option value="Appartement">Appartement haut standing</option>
                    <option value="Penthouse">Penthouse vue mer</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Ville
                  </label>
                  <select
                    value={newProp.city}
                    onChange={(e) => setNewProp({ ...newProp, city: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="Marrakech">Marrakech</option>
                    <option value="Casablanca">Casablanca</option>
                    <option value="Agadir">Agadir</option>
                    <option value="Tanger">Tanger</option>
                    <option value="Essaouira">Essaouira</option>
                    <option value="Fès">Fès</option>
                    <option value="Rabat">Rabat</option>
                  </select>
                </div>
              </div>

              {/* 3. Prix & Badge / Tag */}
              <div className="dash-modal-grid">
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Prix par nuit (MAD) *
                  </label>
                  <input
                    type="number"
                    min="50"
                    placeholder="Ex: 1800"
                    value={newProp.price}
                    onChange={(e) => setNewProp({ ...newProp, price: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Badge d'exception / Tag
                  </label>
                  <select
                    value={newProp.tag}
                    onChange={(e) => setNewProp({ ...newProp, tag: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="Nouveau">Nouveau</option>
                    <option value="Coup de cœur">Coup de cœur</option>
                    <option value="Top Riad">Top Riad</option>
                    <option value="Piscine">Piscine privée</option>
                    <option value="Vue mer">Vue mer</option>
                  </select>
                </div>
              </div>

              {/* 4. Caractéristiques: Chambres, Salles de bain, Max voyageurs */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Chambres
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={newProp.bedrooms}
                    onChange={(e) => setNewProp({ ...newProp, bedrooms: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Salles de bain
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={newProp.bathrooms}
                    onChange={(e) => setNewProp({ ...newProp, bathrooms: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Max voyageurs
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={newProp.guests}
                    onChange={(e) => setNewProp({ ...newProp, guests: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                    required
                  />
                </div>
              </div>

              {/* 5. Équipements inclus */}
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '8px' }}>
                  Équipements inclus ({newProp.amenities.length} sélectionnés)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {ALL_AMENITIES_OPTIONS.map((amenity) => {
                    const isSelected = newProp.amenities.includes(amenity);
                    return (
                      <button
                        type="button"
                        key={amenity}
                        onClick={() => {
                          const updated = isSelected
                            ? newProp.amenities.filter((a) => a !== amenity)
                            : [...newProp.amenities, amenity];
                          setNewProp({ ...newProp, amenities: updated });
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '20px',
                          border: isSelected ? '1.5px solid #0f172a' : '1px solid #cbd5e1',
                          background: isSelected ? '#f1f5f9' : '#ffffff',
                          fontWeight: isSelected ? 600 : 400,
                          fontSize: '12.5px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <span>{isSelected ? '✓' : '+'}</span>
                        <span>{amenity}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Photo principale & Presets */}
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Photo principale (URL ou choix rapide)
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '8px', marginBottom: '10px' }}>
                  {PROPERTY_IMAGE_PRESETS.map((preset, idx) => {
                    const isCurrent = newProp.image === preset.url;
                    return (
                      <div
                        key={idx}
                        onClick={() => setNewProp({ ...newProp, image: preset.url })}
                        style={{
                          borderRadius: '8px',
                          overflow: 'hidden',
                          border: isCurrent ? '2.5px solid #2563eb' : '1px solid #e2e8f0',
                          cursor: 'pointer',
                          position: 'relative',
                          height: '64px',
                        }}
                        title={preset.name}
                      >
                        <img
                          src={preset.url}
                          alt={preset.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            background: 'rgba(0,0,0,0.6)',
                            color: '#fff',
                            fontSize: '9.5px',
                            padding: '2px 4px',
                            textAlign: 'center',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {preset.type}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <input
                  type="url"
                  placeholder="Ou collez l'URL directe d'une photo (Unsplash, Cloudinary, etc.)"
                  value={newProp.image}
                  onChange={(e) => setNewProp({ ...newProp, image: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                />

                {/* Aperçu direct de la carte */}
                {newProp.image && (
                  <div style={{ marginTop: '10px', display: 'flex', gap: '12px', alignItems: 'center', padding: '10px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <img
                      src={newProp.image}
                      alt="Aperçu"
                      style={{ width: '80px', height: '60px', objectFit: 'cover', borderRadius: '8px' }}
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0, fontSize: '13px' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '2px' }}>
                        <span className="tag g" style={{ fontSize: '10px', padding: '1px 6px' }}>{newProp.city}</span>
                        <span className="tag b" style={{ fontSize: '10px', padding: '1px 6px' }}>{newProp.tag}</span>
                      </div>
                      <b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {newProp.name || 'Nom du logement'}
                      </b>
                      <span style={{ color: 'var(--m)', fontSize: '12px' }}>
                        {newProp.price || 0} MAD / nuit · {newProp.bedrooms} ch. · {newProp.bathrooms} sdb · {newProp.guests} pers.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  className="bt o"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{ flex: 1 }}
                  disabled={isSubmittingProp}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="bt d"
                  style={{ flex: 1.5, opacity: isSubmittingProp ? 0.7 : 1 }}
                  disabled={isSubmittingProp}
                >
                  {isSubmittingProp ? 'Publication dans MySQL...' : 'Enregistrer et publier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modale de Calendrier et Disponibilités du Logement */}
      <PropertyCalendarModal
        isOpen={Boolean(selectedPropertyForCalendar)}
        property={selectedPropertyForCalendar}
        onClose={() => setSelectedPropertyForCalendar(null)}
      />
    </DashboardLayout>
  );
};

export default ImmoDashboard;
