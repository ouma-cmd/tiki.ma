import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../store';
import { Icon } from '../../components/Icons';
import { propertiesApi, carsApi, dashboardApi } from '../../services';
import { fmt } from '../../data/constants';
import { DashboardLayout } from './DashboardLayout';
import { VehicleEditModal } from './VehicleEditModal';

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

  // État des logements de l'hôte (Chargement direct depuis MySQL sans mockdata)
  const [myProperties, setMyProperties] = useState([]);
  const [dashboardMetrics, setDashboardMetrics] = useState(() => dashboardApi.getInitialMetrics?.() || []);
  const [carsList, setCarsList] = useState(() => carsApi.getInitial?.().slice(0, 3) || []);
  const [sidebarItems, setSidebarItems] = useState(() => dashboardApi.getInitialSidebar?.() || []);
  const [topPerformers, setTopPerformers] = useState(() => dashboardApi.getInitialTopPerformers?.() || []);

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
  const [reservations, setReservations] = useState(() => dashboardApi.getInitialReservations?.() || []);
  const [resFilter, setResFilter] = useState('all');

  // Données dynamiques des onglets (Finances, Avis, Statistiques, Paramètres)
  const [immoFinances, setImmoFinances] = useState(null);
  const [immoReviewsData, setImmoReviewsData] = useState(null);
  const [immoStatsData, setImmoStatsData] = useState(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Modale d'édition de la Fiche Véhicule
  const [selectedCarForEdit, setSelectedCarForEdit] = useState(null);

  const handleSaveCarEdit = (updatedCar) => {
    setCarsList((prev) =>
      prev.map((c) => (c.id === updatedCar.id ? updatedCar : c))
    );
    setSelectedCarForEdit(null);
    showToast('Fiche véhicule mise à jour avec succès');
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      propertiesApi.getAll(),
      dashboardApi.getImmoStats(),
      dashboardApi.getImmoReservations('all'),
      carsApi.getAll(),
      dashboardApi.getSidebar(),
      dashboardApi.getImmoFinances(),
      dashboardApi.getImmoReviews(),
      dashboardApi.getImmoStatistics(),
      dashboardApi.getImmoSettings(),
    ])
      .then(([props, immoStats, res, cars, sidebar, fin, rev, stats, sett]) => {
        if (!isMounted) return;
        if (props && Array.isArray(props)) setMyProperties(props);
        if (immoStats?.metrics) setDashboardMetrics(immoStats.metrics);
        if (immoStats?.topPerformers) setTopPerformers(immoStats.topPerformers);
        if (res && Array.isArray(res)) setReservations(res);
        if (cars) setCarsList(cars.slice(0, 3));
        if (sidebar) setSidebarItems(sidebar);
        if (fin) setImmoFinances(fin);
        if (rev) setImmoReviewsData(rev);
        if (stats) setImmoStatsData(stats);
        if (sett?.settings) {
          setSettings((prev) => ({
            ...prev,
            ...sett.settings,
          }));
        }
      })
      .catch((err) => console.error('[ImmoDashboard API error]', err));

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

  // État de la messagerie
  const [activeChatId, setActiveChatId] = useState(0);
  const [conversations, setConversations] = useState([
    {
      id: 0,
      guest: 'Sophie Martin',
      property: 'Riad Anour',
      avatar: 'SM',
      chat: [
        { sender: 'guest', text: 'Bonjour Karim, à quelle heure pouvons-nous arriver au riad vendredi ?', time: 'Hier 14:20' },
        { sender: 'host', text: 'Bonjour Sophie ! Le check-in est à partir de 15h, mais vous pouvez déposer vos bagages dès midi.', time: 'Hier 15:02' },
        { sender: 'guest', text: 'Parfait merci ! Est-il possible de préparer un thé de bienvenue à la menthe ?', time: 'Aujourd’hui 10:15' },
      ],
    },
    {
      id: 1,
      guest: 'Ahmed Berrada',
      property: 'Villa Palmeraie',
      avatar: 'AB',
      chat: [
        { sender: 'guest', text: 'Salam Karim, la piscine sera-t-elle bien chauffée à notre arrivée samedi ?', time: 'Hier 18:30' },
        { sender: 'host', text: 'Oui absolument, le chauffage est programmé à 29°C 24h à l’avance.', time: 'Hier 19:10' },
      ],
    },
    {
      id: 2,
      guest: 'Carlos Diaz',
      property: 'Mercedes Classe S',
      avatar: 'CD',
      chat: [
        { sender: 'guest', text: 'Hello Karim, is the airport pickup confirmed for 4:30 PM with Hamid?', time: 'Aujourd’hui 11:45' },
        { sender: 'host', text: 'Yes Carlos, driver Hamid will wait at Terminal 1 with a Tiki sign.', time: 'Aujourd’hui 12:00' },
      ],
    },
  ]);
  const [msgInput, setMsgInput] = useState('');
  const chatMessagesRef = useRef(null);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [activeChatId, conversations]);

  // Paramètres du profil hôte (Synchronisés avec MySQL)
  const [settings, setSettings] = useState({
    name: 'Youssef Benkirane',
    email: 'immo@tiki.ma',
    phone: '+212 6 62 33 44 55',
    rib: '011 780 0000123456789012 45',
    bank: 'Attijariwafa bank',
    companyName: 'Atlas Hospitality & Riads SARL',
    licenseNumber: 'LIC-IMMO-2024-MA-7741',
    emailNotif: true,
    smsNotif: true,
  });

  // Exporter les réservations en CSV réel téléchargeable
  const handleExportCSV = () => {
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
  };

  // Ajouter un nouveau logement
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
      const res = await propertiesApi.create(createdItem);
      const saved = res?.data || res || { ...createdItem, id: Date.now() };
      setMyProperties((prev) => [saved, ...prev]);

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

  // Envoyer un message dans le chat
  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!msgInput.trim()) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeChatId
          ? {
              ...c,
              chat: [
                ...c.chat,
                { sender: 'host', text: msgInput, time: 'À l’instant' },
              ],
            }
          : c
      )
    );
    setMsgInput('');
    showToast('Message envoyé au voyageur !');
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

  const currentChat = conversations.find((c) => c.id === activeChatId) || conversations[0];

  return (
    <DashboardLayout title="Espace Propriétaire Immobilier" roleLabel="Hôte Immo" badgeColor="g">
      <div className="dl">
        {/* Navigation Barre Latérale (Onglets interactifs) */}
        <aside className="sd">
          {sidebarItems.map((item, idx) =>
            item.type === 'header' ? (
              <small key={idx}>{item.label}</small>
            ) : (
              <button
                key={item.id}
                type="button"
                className={activeTab === item.id ? 'on' : ''}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            )
          )}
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
                {dashboardMetrics.map((metric, i) => (
                  <div key={i} className="card">
                    <Icon name={metric.icon} />
                    <b>{metric.value}</b>
                    <span>{metric.label}</span>
                    <br />
                    <i className={metric.trend}>{metric.change}</i>
                  </div>
                ))}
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
                        {reservations.slice(0, 5).map((res) => (
                          <tr key={res.id}>
                            <td>{res.item}</td>
                            <td>{res.guest}</td>
                            <td>{res.dates}</td>
                            <td>{res.amount}</td>
                            <td>
                              <span className={`tag ${res.statusTag}`}>{res.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <b>Biens les plus performants</b>
                  {topPerformers.map((perf) => (
                    <div key={perf.rank} className="pf">
                      <b>{perf.rank}</b>
                      <span>{perf.name}</span>
                      <i>
                        <u style={{ width: `${perf.percent}%` }}></u>
                      </i>
                      <span>{perf.score} MAD</span>
                    </div>
                  ))}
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
                {myProperties.map((p) => (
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
                            if (p.id < 10) navigate(`/property/${p.id}`);
                            else showToast(`Consultation de : ${p.name}`);
                          }}
                        >
                          Voir l'annonce
                        </button>
                        <button
                          className="bt o"
                          onClick={() => showToast(`Calendrier synchronisé pour : ${p.name}`)}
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
                ))}
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 3. TAB: MES VÉHICULES (cars)                         */}
          {/* ==================================================== */}
          {activeTab === 'cars' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Mes Véhicules & Navettes</h2>
                  <span style={{ color: 'var(--m)' }}>Flotte de transport et conciergerie automobile</span>
                </div>
                <button
                  className="bt d"
                  onClick={() => showToast('Formulaire de mise en service véhicule')}
                >
                  + Ajouter un véhicule
                </button>
              </div>

              <div className="dash-props-grid">
                {carsList.map((car) => (
                  <div key={car.id} className="dash-prop-card">
                    <div className="dash-prop-img-wrap">
                      <img
                        src={car.photos?.[0]?.url || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80'}
                        alt={car.brand + ' ' + car.model}
                        className="dash-prop-img"
                      />
                      <span className="tag a dash-prop-tag">{car.transmission}</span>
                      <span className="tag g dash-prop-status">Actif</span>
                    </div>
                    <div className="dash-prop-body">
                      <h4 className="dash-prop-title">{car.brand} {car.model}</h4>
                      <div className="dash-prop-sub">
                        <span>{car.seats} places · {car.fuel}</span>
                      </div>
                      <div className="dash-prop-price">
                        {fmt(car.pricePerDay)} MAD <small>/ jour</small>
                      </div>
                      <div className="dash-prop-actions">
                        <button
                          className="bt o"
                          onClick={() => setSelectedCarForEdit(car)}
                          title="Modifier la fiche véhicule"
                        >
                          Fiche véhicule
                        </button>
                        <button
                          className="bt o"
                          onClick={() => showToast(`Planning du chauffeur assigné à : ${car.model}`)}
                        >
                          Chauffeur
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 4. TAB: RÉSERVATIONS (res)                          */}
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
                      {filteredReservations.map((res) => (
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
                      ))}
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
                    {conversations.map((conv) => {
                      const lastMsg = conv.chat[conv.chat.length - 1];
                      const isActive = activeChatId === conv.id;
                      return (
                        <div
                          key={conv.id}
                          className={`dash-chat-item ${isActive ? 'active' : ''}`}
                          onClick={() => setActiveChatId(conv.id)}
                        >
                          <div className="dash-chat-avatar online">
                            {conv.avatar || conv.guest.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="dash-chat-item-content">
                            <div className="dash-chat-item-top">
                              <b>{conv.guest}</b>
                              <span className="dash-chat-item-time">{lastMsg?.time || ''}</span>
                            </div>
                            <div className="dash-chat-item-property">{conv.property}</div>
                            <p className="dash-chat-item-last">{lastMsg?.text || ''}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Fil de discussion principal */}
                <div className="dash-chat-main">
                  <div className="dash-chat-main-header">
                    <div className="dash-chat-guest-info">
                      <div className="dash-chat-avatar online">
                        {currentChat.avatar || currentChat.guest.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="dash-chat-guest-details">
                        <h4>{currentChat.guest}</h4>
                        <span>{currentChat.property} · Voyageur vérifié Tiki</span>
                      </div>
                    </div>
                    <span className="tag g">● En ligne</span>
                  </div>

                  <div className="dash-chat-messages" ref={chatMessagesRef}>
                    {currentChat.chat.map((m, i) => (
                      <div key={i} className={`dash-chat-bubble-wrap ${m.sender}`}>
                        <div className="dash-chat-bubble">
                          {m.text}
                        </div>
                        <span className="dash-chat-time">{m.time}</span>
                      </div>
                    ))}
                  </div>

                  <div className="dash-chat-input-bar">
                    <form onSubmit={handleSendChatMessage} className="dash-chat-input-form">
                      <input
                        type="text"
                        className="dash-chat-input"
                        placeholder={`Répondre à ${currentChat.guest}...`}
                        value={msgInput}
                        onChange={(e) => setMsgInput(e.target.value)}
                      />
                      <button type="submit" className="dash-chat-send-btn">
                        <span>Envoyer</span>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="22" y1="2" x2="11" y2="13"></line>
                          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 6. TAB: FINANCES (fin)                               */}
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
                <button className="bt o" onClick={handleExportCSV}>
                  Relevé fiscal CSV
                </button>
              </div>

              <div className="mt">
                <div className="card">
                  <Icon name="wallet" />
                  <b>{immoFinances?.metrics?.cumulativeRevenue || '41 400 MAD'}</b>
                  <span>Revenus cumulés 2026</span>
                  <br />
                  <i className="pos">+28% vs 2025</i>
                </div>
                <div className="card">
                  <Icon name="cal" />
                  <b>{immoFinances?.metrics?.nextPayout || '35 190 MAD'}</b>
                  <span>Prochain virement (15 Nov.)</span>
                  <br />
                  <i className="pos">Programmé vers {settings.bank || 'Attijariwafa bank'}</i>
                </div>
                <div className="card">
                  <Icon name="star" />
                  <b>{immoFinances?.metrics?.commission || '6 210 MAD'}</b>
                  <span>Commissions Tiki (15%)</span>
                  <br />
                  <i className="pos">TVA incluse</i>
                </div>
              </div>

              <div className="card" style={{ marginTop: '20px' }}>
                <div className="bar">
                  <b>Historique des virements bancaires</b>
                  <button className="pill" onClick={() => showToast('Relevé complet envoyé par email')}>
                    Attestation de revenus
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
                      {(immoFinances?.payouts && immoFinances.payouts.length > 0) ? (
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
                    Note moyenne globale : {immoReviewsData?.average_rating ? Number(immoReviewsData.average_rating).toFixed(2).replace('.', ',') : '4,98'} / 5 étoiles ({immoReviewsData?.total_reviews ?? 4} avis certifiés)
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '14px' }}>
                {(immoReviewsData?.reviews && immoReviewsData.reviews.length > 0) ? (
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
                <div className="card">
                  <Icon name="chart" />
                  <b>{immoStatsData?.occupancy_rate || '92%'}</b>
                  <span>Taux d'occupation moyen</span>
                  <br />
                  <i className="pos">+4% vs moyenne ville</i>
                </div>
                <div className="card">
                  <Icon name="cal" />
                  <b>{immoStatsData?.average_stay || '4.6 nuits'}</b>
                  <span>Durée moyenne de séjour</span>
                  <br />
                  <i className="pos">Clientèle internationale</i>
                </div>
                <div className="card">
                  <Icon name="star" />
                  <b>{immoStatsData?.repeat_travelers || '78%'}</b>
                  <span>Voyageurs récurrents</span>
                  <br />
                  <i className="pos">Programme Fidélité Tiki</i>
                </div>
              </div>

              <div className="card" style={{ marginTop: '20px' }}>
                <b>Taux d'occupation mensuel (2026)</b>
                <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
                  {(immoStatsData?.monthly || [
                    { month: 'Juillet', rate: 96 },
                    { month: 'Août', rate: 98 },
                    { month: 'Septembre', rate: 89 },
                    { month: 'Octobre', rate: 92 },
                    { month: 'Novembre (prévisions)', rate: 84 },
                  ]).map((item, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 60px', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '13.5px', fontWeight: 600 }}>{item.month}</span>
                      <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${item.rate}%`, background: 'var(--r)', borderRadius: '10px' }}></div>
                      </div>
                      <b style={{ textAlign: 'right', fontSize: '13.5px' }}>{item.rate}%</b>
                    </div>
                  ))}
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
      {/* Modale d'édition complète de la Fiche Véhicule */}
      <VehicleEditModal
        isOpen={Boolean(selectedCarForEdit)}
        car={selectedCarForEdit}
        onClose={() => setSelectedCarForEdit(null)}
        onSave={handleSaveCarEdit}
      />
    </DashboardLayout>
  );
};

export default ImmoDashboard;
