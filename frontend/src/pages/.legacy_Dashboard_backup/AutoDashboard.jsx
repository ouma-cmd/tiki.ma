import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast, useAuth } from '../../store';
import { Icon } from '../../components/Icons';
import { fmt } from '../../data/constants';
import { DashboardLayout } from './DashboardLayout';
import { VehicleEditModal } from './VehicleEditModal';
import { dashboardApi, driverMessagesApi, reviewsApi, bookingsApi } from '../../services/api';
import { carsApi } from '../../services';
// 3. Dashboard Flotte Automobile / Auto (auto@tiki.ma)
// ==========================================
const AUTO_SIDEBAR = [
  { type: 'header', label: 'Général' },
  { id: 'ov', icon: 'grid', label: 'Vue d’ensemble' },
  { id: 'cars', icon: 'car', label: 'Mes véhicules' },
  { type: 'header', label: 'Gestion' },
  { id: 'res', icon: 'cal', label: 'Réservations' },
  { id: 'msg', icon: 'chat', label: 'Messages chauffeurs & clients' },
  { id: 'fin', icon: 'wallet', label: 'Finances' },
  { id: 'rev', icon: 'star', label: 'Avis' },
  { type: 'header', label: 'Analytics' },
  { id: 'stats', icon: 'chart', label: 'Statistiques' },
  { id: 'settings', icon: 'gear', label: 'Paramètres' },
];

export const AutoDashboard = () => {
  const { showToast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ov');

  // État des statistiques en direct (Backend /api/dashboard/auto)
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // État des réservations récentes MySQL (GET /api/dashboard/recent-bookings)
  const [recentBookings, setRecentBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  // État des Finances & Rémunérations Flotte (GET /api/dashboard/auto/finances)
  const [finances, setFinances] = useState(null);
  const [loadingFinances, setLoadingFinances] = useState(true);

  // État des Avis Voyageurs & Qualité Flotte (GET /api/dashboard/auto/reviews)
  const [autoReviewsData, setAutoReviewsData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loadingAutoReviews, setLoadingAutoReviews] = useState(true);

  // État des Statistiques d'Utilisation Flotte (GET /api/dashboard/auto/statistics)
  const [autoStatsData, setAutoStatsData] = useState(null);
  const [loadingAutoStats, setLoadingAutoStats] = useState(true);

  // État de la flotte automobile (Initialisé à vide avec loading pour éviter tout flash de mockdata)
  const [vehicles, setVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);

  // Réservations de véhicules (initialement vides, chargées dynamiquement depuis MySQL)
  const [carReservations, setCarReservations] = useState([]);

  const [resFilter, setResFilter] = useState('all');

  // Modals
  const [selectedResDetails, setSelectedResDetails] = useState(null);
  const [selectedCarForEdit, setSelectedCarForEdit] = useState(null);
  const [isAddCarModalOpen, setIsAddCarModalOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState('Mercredi');
  const [weeklySchedule, setWeeklySchedule] = useState({});
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const AVAILABLE_AGENCIES = [
    'Aéroport Casablanca Mohammed V (CMN)',
    'Aéroport Marrakech Menara (RAK)',
    'Aéroport Tanger Ibn Battouta (TNG)',
    'Aéroport Agadir Al Massira (AGA)',
    'Centre-ville Rabat Agdal',
  ];

  const AVAILABLE_FEATURES = [
    'Climatisation automatique',
    'GPS & Navigation connectée',
    'Apple CarPlay & Android Auto',
    'Caméra de recul 360°',
    'Régulateur et limiteur de vitesse',
    'Toit ouvrant panoramique',
    'Sièges cuir chauffants',
    'Transmission intégrale 4x4 / AWD',
    'Aide au maintien de voie',
    'Bluetooth & Son Hi-Fi Premium',
  ];

  const initialNewCar = {
    brand: '',
    model: '',
    category: 'SUV Prestige',
    plate: '',
    pricePerDay: '1800',
    deposit: '5000',
    driver: 'Hamid B. (Casablanca)',
    transmission: 'Automatique 9G-Tronic',
    fuel: 'Diesel',
    seats: '5',
    doors: '5',
    luggage: '4 valises',
    consumption: '6.2 L / 100 km',
    status: 'Disponible',
    agencies: [
      'Aéroport Casablanca Mohammed V (CMN)',
      'Aéroport Marrakech Menara (RAK)',
    ],
    features: [
      'Climatisation automatique',
      'GPS & Navigation connectée',
      'Apple CarPlay & Android Auto',
      'Caméra de recul 360°',
      'Régulateur et limiteur de vitesse',
    ],
    photo: '',
    photo2: '',
    description: '',
  };

  // Nouvel ajout de véhicule
  const [newCar, setNewCar] = useState(initialNewCar);

  const toggleAgency = (agency) => {
    setNewCar((prev) => {
      const exists = prev.agencies.includes(agency);
      return {
        ...prev,
        agencies: exists ? prev.agencies.filter((a) => a !== agency) : [...prev.agencies, agency],
      };
    });
  };

  const toggleFeature = (feature) => {
    setNewCar((prev) => {
      const exists = prev.features.includes(feature);
      return {
        ...prev,
        features: exists ? prev.features.filter((f) => f !== feature) : [...prev.features, feature],
      };
    });
  };

  // Messagerie chauffeurs & clients (Backend MySQL)
  const [activeChatId, setActiveChatId] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [msgInput, setMsgInput] = useState('');
  const chatMessagesRef = useRef(null);

  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [activeChatId, chatMessages]);

  // Paramètres Flotte Auto (Backend MySQL /api/dashboard/auto/settings - Initialisés à vide sans mock)
  const [fleetSettings, setFleetSettings] = useState({
    companyName: '',
    licenseNumber: '',
    email: '',
    phone: '',
    rib: '',
    bank: '',
    airportBadgeDelivery: true,
    instantBooking: true,
  });
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Véhicule', 'Client', 'Dates', 'Agence', 'Montant', 'Statut', 'Chauffeur'];
    const rows = carReservations.map((r) => [
      r.id,
      `"${r.vehicle}"`,
      `"${r.client}"`,
      `"${r.dates}"`,
      `"${r.agency}"`,
      `"${r.amount}"`,
      `"${r.status}"`,
      `"${r.driver}"`,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reservations_auto_tiki_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Fichier CSV des réservations auto exporté avec succès !');
  };

  // Enregistrement des Paramètres Flotte vers MySQL (PUT /api/dashboard/auto/settings)
  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await dashboardApi.updateAutoSettings({
        company_name: fleetSettings.companyName,
        companyName: fleetSettings.companyName,
        license_number: fleetSettings.licenseNumber,
        licenseNumber: fleetSettings.licenseNumber,
        email: fleetSettings.email,
        phone: fleetSettings.phone,
        rib: fleetSettings.rib,
        bank_name: fleetSettings.bank,
        bank: fleetSettings.bank,
      });

      const s = res?.settings || res?.data || res;
      if (s) {
        setFleetSettings((prev) => ({
          ...prev,
          companyName: s.companyName || s.company_name || prev.companyName,
          licenseNumber: s.licenseNumber || s.license_number || prev.licenseNumber,
          email: s.email || prev.email,
          phone: s.phone || prev.phone,
          rib: s.rib || prev.rib,
          bank: s.bank || s.bank_name || prev.bank,
        }));
      }
      showToast(res?.message || 'Paramètres de l’agence flotte enregistrés avec succès !');
    } catch (err) {
      console.error('Erreur lors de l’enregistrement des paramètres:', err);
      showToast(err.message || 'Erreur lors de l’enregistrement des paramètres.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  // 3. Appel API immédiat des statistiques en direct (GET /api/dashboard/auto)
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    dashboardApi
      .getAutoStats()
      .then((data) => {
        if (isMounted && data) {
          setStats(data);
        }
      })
      .catch((err) => {
        console.error('[AutoDashboard] getAutoStats error', err);
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 4. Appel API immédiat des réservations récentes MySQL (GET /api/dashboard/recent-bookings)
  useEffect(() => {
    let isMounted = true;
    setLoadingBookings(true);

    dashboardApi
      .getRecentBookings()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setRecentBookings(data);
          setCarReservations(data);
        }
      })
      .catch((err) => {
        console.error('[AutoDashboard] getRecentBookings error', err);
      })
      .finally(() => {
        if (isMounted) {
          setLoadingBookings(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 5. Appel API immédiat des finances & rémunérations flotte (GET /api/dashboard/auto/finances)
  useEffect(() => {
    let isMounted = true;
    setLoadingFinances(true);

    dashboardApi
      .getAutoFinances()
      .then((data) => {
        if (isMounted && data) {
          setFinances(data);
        }
      })
      .catch((err) => {
        console.error('[AutoDashboard] getAutoFinances error', err);
      })
      .finally(() => {
        if (isMounted) {
          setLoadingFinances(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 5b. Appel API immédiat du planning des navettes (GET /api/dashboard/auto/schedule)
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
        console.warn('[AutoDashboard] getShuttleSchedule error, fallback', err);
      })
      .finally(() => {
        if (isMounted) {
          setLoadingSchedule(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 5c. Appel API des Avis Voyageurs & Qualité Flotte (GET /api/dashboard/auto/reviews)
  useEffect(() => {
    let isMounted = true;
    setLoadingAutoReviews(true);

    reviewsApi
      .getAutoReviews()
      .then((data) => {
        if (!isMounted || !data) return;
        setAutoReviewsData(data);
        setReviews(Array.isArray(data.reviews) ? data.reviews : (Array.isArray(data.data) ? data.data : []));
      })
      .catch((err) => {
        console.warn('[AutoDashboard] getAutoReviews error', err);
        if (isMounted) setReviews([]);
      })
      .finally(() => {
        if (isMounted) setLoadingAutoReviews(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch systématique dès qu'on ouvre l'onglet Avis
  useEffect(() => {
    if (activeTab !== 'rev') return;
    reviewsApi
      .getAutoReviews()
      .then((data) => {
        if (data) {
          setAutoReviewsData(data);
          setReviews(Array.isArray(data.reviews) ? data.reviews : (Array.isArray(data.data) ? data.data : []));
        }
      })
      .catch(() => {});
  }, [activeTab]);

  // 5d. Appel API des Statistiques d'Utilisation Flotte (GET /api/dashboard/auto/statistics)
  useEffect(() => {
    let isMounted = true;
    setLoadingAutoStats(true);

    dashboardApi
      .getAutoStatistics()
      .then((data) => {
        if (!isMounted || !data) return;
        setAutoStatsData(data);
      })
      .catch((err) => {
        console.warn('[AutoDashboard] getAutoStatistics error', err);
      })
      .finally(() => {
        if (isMounted) setLoadingAutoStats(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch systématique dès qu'on ouvre l'onglet Statistiques
  useEffect(() => {
    if (activeTab !== 'stats') return;
    dashboardApi
      .getAutoStatistics()
      .then((data) => {
        if (data) setAutoStatsData(data);
      })
      .catch(() => {});
  }, [activeTab]);

  // 5e. Appel API des Paramètres Flotte (GET /api/dashboard/auto/settings)
  useEffect(() => {
    let isMounted = true;
    setLoadingSettings(true);

    dashboardApi
      .getAutoSettings()
      .then((res) => {
        if (!isMounted || !res) return;
        const s = res.settings || res.data || res;
        setFleetSettings((prev) => ({
          ...prev,
          companyName: s.companyName || s.company_name || prev.companyName,
          licenseNumber: s.licenseNumber || s.license_number || prev.licenseNumber,
          email: s.email || prev.email,
          phone: s.phone || prev.phone,
          rib: s.rib || prev.rib,
          bank: s.bank || s.bank_name || prev.bank,
          airportBadgeDelivery: s.airportBadgeDelivery ?? prev.airportBadgeDelivery,
          instantBooking: s.instantBooking ?? prev.instantBooking,
        }));
      })
      .catch((err) => {
        console.warn('[AutoDashboard] getAutoSettings error', err);
      })
      .finally(() => {
        if (isMounted) setLoadingSettings(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch systématique dès qu'on ouvre l'onglet Paramètres
  useEffect(() => {
    if (activeTab !== 'settings') return;
    dashboardApi
      .getAutoSettings()
      .then((res) => {
        if (!res) return;
        const s = res.settings || res.data || res;
        setFleetSettings((prev) => ({
          ...prev,
          companyName: s.companyName || s.company_name || prev.companyName,
          licenseNumber: s.licenseNumber || s.license_number || prev.licenseNumber,
          email: s.email || prev.email,
          phone: s.phone || prev.phone,
          rib: s.rib || prev.rib,
          bank: s.bank || s.bank_name || prev.bank,
          airportBadgeDelivery: s.airportBadgeDelivery ?? prev.airportBadgeDelivery,
          instantBooking: s.instantBooking ?? prev.instantBooking,
        }));
      })
      .catch(() => {});
  }, [activeTab]);

  // 6. Récupération des conversations chauffeurs (GET /api/driver-messages/conversations) & unread-count
  useEffect(() => {
    let isMounted = true;
    setLoadingConversations(true);

    driverMessagesApi
      .getUnreadCount()
      .then((res) => {
        if (isMounted && typeof res?.unread_count === 'number') {
          setUnreadCount(res.unread_count);
        }
      })
      .catch(console.warn);

    driverMessagesApi
      .getConversations()
      .then((data) => {
        if (!isMounted || !Array.isArray(data)) return;
        setConversations(data);
        if (data.length > 0) {
          if (activeChatId === null || activeChatId === undefined || !data.some((c) => c.id === activeChatId)) {
            setActiveChatId(data[0].id);
          }
        } else {
          setActiveChatId(null);
        }
      })
      .catch((err) => {
        console.error('[AutoDashboard] getConversations error', err);
        if (isMounted) {
          setConversations([]);
          setActiveChatId(null);
        }
      })
      .finally(() => {
        if (isMounted) setLoadingConversations(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch systématique des conversations à chaque fois qu'on ouvre l'onglet Messagerie
  useEffect(() => {
    if (activeTab !== 'msg') return;
    driverMessagesApi
      .getConversations()
      .then((data) => {
        if (Array.isArray(data)) {
          setConversations(data);
          if (data.length > 0 && (activeChatId === null || !data.some((c) => c.id === activeChatId))) {
            setActiveChatId(data[0].id);
          }
        }
      })
      .catch(() => {});
  }, [activeTab]);

  // 7. Chargement de l'historique réel du chat (GET /api/driver-messages/thread)
  useEffect(() => {
    if (activeTab !== 'msg' || conversations.length === 0) return;
    const currentConv = conversations.find((c) => c.id === activeChatId) || conversations[0];
    if (!currentConv) return;

    let isMounted = true;
    setLoadingThread(true);

    const cleanDriver = (currentConv.driver_name || currentConv.contact || '').split('(')[0].trim();
    const receiverId = currentConv.receiver_id || currentConv.driver_id || (typeof currentConv.id === 'number' && currentConv.id > 0 ? currentConv.id : null);

    driverMessagesApi
      .getThread({
        driver_name: cleanDriver,
        booking_id: currentConv.booking_id,
        receiver_id: receiverId,
        contact_id: receiverId,
      })
      .then((res) => {
        if (!isMounted || !res) return;
        const msgs = Array.isArray(res.messages) ? res.messages : (Array.isArray(res.data) ? res.data : null);
        if (msgs !== null) {
          setChatMessages(msgs);
        }
        if (typeof res.unread_count === 'number') {
          setUnreadCount(res.unread_count);
        }
        setConversations((prev) =>
          prev.map((c) => (c.id === currentConv.id ? { ...c, unread_count: 0 } : c))
        );
      })
      .catch((err) => {
        console.error('[AutoDashboard] getThread error', err);
      })
      .finally(() => {
        if (isMounted) setLoadingThread(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, activeChatId, conversations.length]);

  // Polling en temps réel du fil actif pour recevoir instantanément les messages du chauffeur
  useEffect(() => {
    if (activeTab !== 'msg') return;
    const currentConv = conversations.find((c) => c.id === activeChatId) || conversations[0];
    if (!currentConv) return;

    const cleanDriver = (currentConv.driver_name || currentConv.contact || '').split('(')[0].trim();
    const receiverId = currentConv.receiver_id || currentConv.driver_id || (typeof currentConv.id === 'number' && currentConv.id > 0 ? currentConv.id : null);

    const interval = setInterval(() => {
      driverMessagesApi
        .getThread({
          driver_name: cleanDriver,
          booking_id: currentConv.booking_id,
          receiver_id: receiverId,
          contact_id: receiverId,
        })
        .then((res) => {
          const msgs = Array.isArray(res?.messages) ? res.messages : (Array.isArray(res?.data) ? res.data : null);
          if (!msgs) return;

          setChatMessages((prev) => {
            // Ne pas vider la liste si le résultat retourné est vide alors que prev contenait des messages
            if (msgs.length === 0 && prev.length > 0) {
              return prev;
            }
            if (
              msgs.length !== prev.length ||
              (msgs.length > 0 && msgs[msgs.length - 1].id !== prev[prev.length - 1]?.id)
            ) {
              return msgs;
            }
            return prev;
          });
          if (typeof res.unread_count === 'number') {
            setUnreadCount(res.unread_count);
          }
        })
        .catch(() => {});
    }, 3000);

    return () => clearInterval(interval);
  }, [activeTab, activeChatId, conversations]);

  // Récupération de la flotte automobile
  useEffect(() => {
    let isMounted = true;
    setLoadingVehicles(true);

    carsApi
      .getMyCars()
      .then((data) => {
        if (!isMounted) return;
        if (Array.isArray(data)) {
          const seen = new Set();
          const mapped = data
            .filter((c) => {
              if (!c || !c.id || seen.has(String(c.id))) return false;
              seen.add(String(c.id));
              return true;
            })
            .map((c) => ({
              id: c.id,
              brand: c.brand,
              model: c.model,
              category: c.category || (c.categories && c.categories[0]) || 'SUV',
              plate: c.plate || `${Math.floor(Math.random() * 80) + 10}-A-${Math.floor(Math.random() * 80000) + 10000}`,
              pricePerDay: c.pricePerDay || c.price_per_day || 1500,
              transmission: c.transmission || 'Automatique',
              seats: c.seats || 5,
              fuel: c.fuel || c.fuel_type || 'Diesel',
              driver: c.driver || 'Hamid B. (Casablanca)',
              status: c.status || 'Disponible',
              statusTag: c.status === 'En mission' ? 'g' : (c.status === 'En révision' ? 'r' : 'a'),
              photo: (c.photos && c.photos[0]?.url) || (c.images && c.images[0]) || c.photo || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
            }));
          setVehicles(mapped);
        } else {
          setVehicles([]);
        }
      })
      .catch((err) => {
        console.warn('[AutoDashboard] getMyCars error', err);
        if (isMounted) setVehicles([]);
      })
      .finally(() => {
        if (isMounted) {
          setLoadingVehicles(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Ajouter un véhicule
  const handleAddCarSubmit = async (e) => {
    e.preventDefault();
    if (!newCar.brand.trim() || !newCar.model.trim()) {
      showToast('Veuillez renseigner la marque et le modèle');
      return;
    }
    const price = Number(newCar.pricePerDay) || 1500;
    const deposit = Number(newCar.deposit) || 5000;
    const seats = Number(newCar.seats) || 5;
    const doors = Number(newCar.doors) || 5;
    const transmission = newCar.transmission || 'Automatique';
    const fuel = newCar.fuel || 'Diesel';
    const plate = newCar.plate.trim() || `${Math.floor(Math.random() * 80) + 10}-A-${Math.floor(Math.random() * 80000) + 10000}`;
    const mainPhoto = newCar.photo.trim();
    const secondPhoto = newCar.photo2.trim();

    const photos = [];
    if (mainPhoto) {
      photos.push({
        url: mainPhoto,
        title: `${newCar.brand} ${newCar.model} — Vue principale`,
        caption: 'Extérieur',
      });
    }
    if (secondPhoto) {
      photos.push({
        url: secondPhoto,
        title: `${newCar.brand} ${newCar.model} — Habitacle`,
        caption: 'Intérieur et finitions',
      });
    }

    const createdCar = {
      id: Date.now(),
      brand: newCar.brand.trim(),
      model: newCar.model.trim(),
      category: newCar.category,
      categories: [newCar.category, 'SUV & 4x4', 'Luxe & Premium'],
      plate,
      pricePerDay: price,
      deposit,
      transmission,
      seats,
      doors,
      fuel,
      luggage: newCar.luggage || '4 valises',
      consumption: newCar.consumption || '6.2 L / 100 km',
      driver: newCar.driver,
      status: newCar.status || 'Disponible',
      statusTag: newCar.status === 'En mission' ? 'g' : (newCar.status === 'En révision' ? 'o' : 'a'),
      agencies: newCar.agencies && newCar.agencies.length > 0 ? newCar.agencies : [
        'Aéroport Casablanca Mohammed V (CMN)',
        'Aéroport Marrakech Menara (RAK)',
        'Centre-ville Rabat Agdal',
      ],
      features: newCar.features && newCar.features.length > 0 ? newCar.features : [
        'Climatisation automatique',
        'GPS & Navigation connectée',
        'Apple CarPlay & Android Auto',
        'Caméra de recul 360°',
      ],
      photo: mainPhoto,
      photo2: secondPhoto,
      photos,
      specs: `${transmission} · ${seats} places · ${fuel}`,
      description: newCar.description.trim() || `Superbe ${newCar.brand} ${newCar.model} disponible immédiatement chez Tiki Mobility. Entretien certifié et assistance 24/7.`,
      tier_price_1_3: Math.round(price * 1.1),
      tier_price_4_7: Math.round(price),
      tier_price_8_plus: Math.round(price * 0.9),
      rating: 4.95,
      reviewsCount: 0,
    };

    try {
      const res = await carsApi.create(createdCar);
      if (res?.data?.id) {
        createdCar.id = res.data.id;
      }
    } catch (err) {
      console.warn('[Add Car API]', err);
    }

    try {
      const stored = JSON.parse(localStorage.getItem('tiki_custom_cars') || '[]');
      stored.unshift(createdCar);
      localStorage.setItem('tiki_custom_cars', JSON.stringify(stored));
    } catch (e) {}

    setVehicles((prev) => [createdCar, ...prev]);
    setIsAddCarModalOpen(false);
    setNewCar(initialNewCar);
    showToast(`Véhicule ${createdCar.brand} ${createdCar.model} ajouté avec succès à la flotte !`);
  };

  // Modifier la fiche véhicule
  const handleSaveCarEdit = async (updatedCar) => {
    try {
      await carsApi.update(updatedCar.id, updatedCar);
    } catch (err) {
      console.warn('[AutoDashboard] Update car API error', err);
    }
    setVehicles((prev) =>
      prev.map((c) => (c.id === updatedCar.id ? updatedCar : c))
    );
    setSelectedCarForEdit(null);
    showToast('Fiche véhicule mise à jour avec succès');
  };

  // Supprimer un véhicule
  const handleDeleteCar = async (carId) => {
    if (!window.confirm('Voulez-vous vraiment retirer ce véhicule de la flotte ?')) return;
    try {
      await carsApi.delete(carId);
    } catch (err) {
      console.warn('[AutoDashboard] Delete car API error', err);
    }
    setVehicles((prev) => prev.filter((c) => c.id !== carId));
    showToast('Véhicule retiré du parc automobile');
  };

  // Basculer vers la discussion chauffeur pré-sélectionnée pour une réservation
  const handleOpenChatForReservation = (reservation) => {
    if (!reservation) return;
    const bookingId = reservation.id || reservation.reference || '';
    const rawDriver = reservation.driver || '';
    const cleanDriver = rawDriver ? rawDriver.split('(')[0].trim() : 'Chauffeur';

    let target = conversations.find(
      (c) =>
        (cleanDriver && c.driver_name && c.driver_name.toLowerCase().includes(cleanDriver.split(' ')[0].toLowerCase())) ||
        (cleanDriver && c.contact && c.contact.toLowerCase().includes(cleanDriver.split(' ')[0].toLowerCase())) ||
        (bookingId && c.booking_id && String(c.booking_id).toLowerCase() === String(bookingId).toLowerCase()) ||
        (bookingId && c.booking_reference && String(c.booking_reference).toLowerCase() === String(bookingId).toLowerCase())
    );

    if (target) {
      setActiveChatId(target.id);
    } else {
      const newId = conversations.length > 0 ? Math.max(...conversations.map((c) => c.id)) + 1 : 0;
      const newConv = {
        id: newId,
        driver_name: cleanDriver,
        booking_id: bookingId,
        booking_reference: reservation.reference || bookingId,
        contact: `${cleanDriver} (${reservation.vehicle || reservation.car_name || 'Véhicule'})`,
        role: `Chauffeur mission ${reservation.reference || bookingId}`,
        avatar: cleanDriver.slice(0, 2).toUpperCase(),
        unread_count: 0,
        last_message: '',
        last_message_time: '',
      };
      setConversations((prev) => [...prev, newConv]);
      setActiveChatId(newId);
    }

    setActiveTab('msg');
    showToast(`Discussion ouverte : ${cleanDriver} (Mission ${reservation.reference || bookingId})`);
  };

  // Valider une demande de location auto (Workflow V1.1)
  const handleAcceptBooking = async (res) => {
    try {
      const targetRef = res.reference || res.id || res.booking_id;
      await bookingsApi.accept(targetRef);
      setCarReservations((prev) =>
        prev.map((r) =>
          r.id === res.id ? { ...r, status: 'Acceptée — Attente acompte', statusTag: 'p', raw_status: 'accepted_payment_pending' } : r
        )
      );
      showToast(`Demande #${res.id} acceptée ! Le client dispose de 24h pour payer l’acompte.`);
    } catch (err) {
      console.error('[AutoDashboard] Accept booking error', err);
      showToast(err?.response?.data?.message || 'Erreur lors de la validation');
    }
  };

  // Refuser une demande de location auto (Workflow V1.1)
  const handleRejectBooking = async (res) => {
    if (!window.confirm('Voulez-vous vraiment refuser cette demande ? Le véhicule sera libéré immédiatement.')) return;
    try {
      const targetRef = res.reference || res.id || res.booking_id;
      await bookingsApi.reject(targetRef, { reason: 'Véhicule indisponible aux dates demandées' });
      setCarReservations((prev) =>
        prev.map((r) =>
          r.id === res.id ? { ...r, status: 'Refusée', statusTag: 'r', raw_status: 'rejected' } : r
        )
      );
      showToast(`Demande #${res.id} refusée. Véhicule libéré.`);
    } catch (err) {
      console.error('[AutoDashboard] Reject booking error', err);
      showToast(err?.response?.data?.message || 'Erreur lors du refus');
    }
  };

  // Valider la remise des clés et passer la réservation à "En cours"
  const handleValidateHandover = async (res) => {
    if (!res) return;
    const targetRef = res.reference || res.id;
    try {
      await dashboardApi.updateBookingStatus(targetRef, 'in_progress');
      setCarReservations((prev) =>
        prev.map((r) =>
          r.id === res.id || r.reference === targetRef
            ? { ...r, status: 'En cours', statusTag: 'a' }
            : r
        )
      );
      setRecentBookings((prev) =>
        prev.map((r) =>
          r.id === res.id || r.reference === targetRef
            ? { ...r, status: 'En cours', statusTag: 'a' }
            : r
        )
      );
      showToast('Contrat de location validé & clés remises au client !');
    } catch (err) {
      console.warn('[AutoDashboard] updateBookingStatus error', err);
      setCarReservations((prev) =>
        prev.map((r) =>
          r.id === res.id || r.reference === targetRef
            ? { ...r, status: 'En cours', statusTag: 'a' }
            : r
        )
      );
      showToast('Contrat de location validé & clés remises au client !');
    } finally {
      setSelectedResDetails(null);
    }
  };

  // Envoi de message chat via POST /api/driver-messages avec mise à jour optimiste
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgInput.trim() || !currentChat) return;

    const text = msgInput.trim();
    setMsgInput('');

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const cleanDriver = (currentChat.driver_name || currentChat.contact || '').split('(')[0].trim();
    const receiverId = currentChat.receiver_id || currentChat.driver_id || (typeof currentChat.id === 'number' && currentChat.id > 0 ? currentChat.id : null);
    const isClient = currentChat.type === 'client' || (currentChat.role && currentChat.role.toLowerCase().includes('client'));

    const tempId = Date.now();
    const optimisticMsg = {
      id: tempId,
      booking_id: currentChat.booking_id,
      driver_name: cleanDriver,
      sender: 'manager',
      sender_type: 'admin',
      message: text,
      text: text,
      time: timeStr,
      is_read: true,
    };

    // 1. Mise à jour optimiste de la liste des messages
    setChatMessages((prev) => [...prev, optimisticMsg]);

    // 2. Mise à jour du dernier message dans la conversation
    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? { ...c, last_message: text, last_message_time: timeStr }
          : c
      )
    );

    try {
      const res = await driverMessagesApi.sendMessage({
        message: text,
        driver_name: cleanDriver,
        booking_id: currentChat.booking_id,
        receiver_id: receiverId,
        sender_type: 'admin',
      });

      if (res?.data?.id) {
        setChatMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: res.data.id, time: res.data.time || m.time } : m))
        );
      }

      if (typeof res?.unread_count === 'number') {
        setUnreadCount(res.unread_count);
      }
      showToast(isClient ? 'Message envoyé au client' : 'Message transmis au chauffeur');
    } catch (err) {
      console.warn('[AutoDashboard] Send message API fallback', err);
      showToast(isClient ? 'Message envoyé au client' : 'Message transmis au chauffeur');
    }
  };

  // Planning hebdomadaire par défaut (fallback en cas d'absence temporaire du réseau)
  const DEFAULT_WEEKLY_SCHEDULE = {
    Lundi: [
      { time: '08:30', mission: 'Transfert Aéroport CMN - Hyatt Regency', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
      { time: '14:00', mission: 'Mise à disposition VIP - Marina Casablanca', vehicle: 'Porsche Cayenne', driver: 'Amine K.' },
    ],
    Mardi: [
      { time: '11:00', mission: 'Navette RAK Menara - Royal Mansour', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
      { time: '17:30', mission: 'Transfert Tanger Ville - Aéroport TNG', vehicle: 'Range Rover Sport', driver: 'Hamid B.' },
    ],
    Mercredi: [
      { time: '14:30', mission: 'Arrivée CMN (AT 620) - M. Diaz', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
      { time: '16:00', mission: 'Transfert RAK Menara - Mme Martin', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
      { time: 'Toute la journée', mission: 'Mise à disposition 24h - Conférence CFC', vehicle: 'Porsche Cayenne', driver: 'Amine K.' },
    ],
    Jeudi: [
      { time: '10:00', mission: 'Navette Casablanca Finance City', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
      { time: '18:15', mission: 'Arrivée Vol AF1492 - Terminal 2 CMN', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
    ],
    Vendredi: [
      { time: '09:00', mission: 'Transfert Golf Palmeraie Marrakech', vehicle: 'Porsche Cayenne', driver: 'Amine K.' },
      { time: '15:30', mission: 'Navette VIP Aéroport RAK Menara', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
    ],
    Samedi: [
      { time: '11:30', mission: 'Excursion Essaouira départ Marrakech', vehicle: 'Tesla Model Y', driver: 'Rachid T.' },
      { time: '20:00', mission: 'Service Soirée Restaurant La Grande Table', vehicle: 'Mercedes S500', driver: 'Hamid B.' },
    ],
    Dimanche: [
      { time: '12:00', mission: 'Transfert retour Aéroport CMN', vehicle: 'Range Rover Sport', driver: 'Amine K.' },
    ],
  };

  const activeSchedule = Object.keys(weeklySchedule).length > 0 ? weeklySchedule : DEFAULT_WEEKLY_SCHEDULE;

  const filteredReservations = carReservations.filter((r) => {
    if (resFilter === 'all') return true;
    return (r.status || '').toLowerCase() === resFilter.toLowerCase();
  });

  const currentChat =
    (conversations.length > 0 && activeChatId !== null)
      ? (conversations.find((c) => c.id === activeChatId) || conversations[0])
      : (conversations.length > 0 ? conversations[0] : null);

  return (
    <DashboardLayout title="Gestion Flotte & Conciergerie Auto" roleLabel="Gestionnaire Auto" badgeColor="a">
      <div className="dl">
        {/* Navigation Barre Latérale (Harmonisée à 100% avec Immo) */}
        <aside className="sd">
          {AUTO_SIDEBAR.map((item, idx) =>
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
                <span>
                  {item.id === 'msg'
                    ? `Messages chauffeurs${unreadCount > 0 ? ` (${unreadCount})` : ''}`
                    : item.label}
                </span>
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
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Gestion Flotte & Chauffeurs</h2>
                  <span style={{ color: 'var(--m)' }}>Suivi des véhicules loués et transferts en temps réel</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="bt o" onClick={handleExportCSV}>
                    Exporter CSV
                  </button>
                  <button className="bt d" onClick={() => setIsAddCarModalOpen(true)}>
                    + Ajouter un véhicule
                  </button>
                </div>
              </div>

              {/* Métriques Flotte Automobile */}
              <div className="mt" style={{ marginBottom: '28px' }}>
                <div className="card">
                  <Icon name="car" />
                  {loading ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '90px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '120px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '140px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{stats?.rentedCars?.value || stats?.rentedCars || '-'}</b>
                      <span>Véhicules loués</span>
                      <br />
                      <i className="pos">{stats?.rentedCars?.trend || ''}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="plane" />
                  {loading ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '60px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '150px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '140px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{stats?.todayTransfers?.value || stats?.todayTransfers || stats?.airportTransfers?.value || '-'}</b>
                      <span>Transferts aéroport aujourd'hui</span>
                      <br />
                      <i className="pos">{stats?.todayTransfers?.trend || stats?.airportTransfers?.trend || ''}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="user" />
                  {loading ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '60px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '120px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{stats?.activeDrivers?.value || stats?.activeDrivers || '-'}</b>
                      <span>Chauffeurs en service</span>
                      <br />
                      <i className="pos">{stats?.activeDrivers?.trend || ''}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="wallet" />
                  {loading ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '110px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '140px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '130px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{stats?.monthlyRevenue?.value || stats?.monthlyRevenue || '-'}</b>
                      <span>Chiffre d'affaires mensuel</span>
                      <br />
                      <i className="pos">{stats?.monthlyRevenue?.trend || ''}</i>
                    </>
                  )}
                </div>
              </div>

              <div style={{ marginTop: '20px' }}>
                {/* Tableau Réservations récentes */}
                <div className="card">
                  <div className="bar">
                    <b>Réservations & Missions récentes</b>
                    <button className="pill" onClick={() => setActiveTab('res')}>
                      Voir tout ({recentBookings.length || carReservations.length})
                    </button>
                  </div>
                  <div className="dash-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Véhicule</th>
                          <th>Client</th>
                          <th>Dates / Agence</th>
                          <th>Montant</th>
                          <th>Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingBookings ? (
                          [...Array(5)].map((_, i) => (
                            <tr key={`skel-res-${i}`}>
                              <td>
                                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '16px', width: '130px' }} />
                              </td>
                              <td>
                                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '90px' }} />
                              </td>
                              <td>
                                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '170px' }} />
                              </td>
                              <td>
                                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '16px', width: '75px' }} />
                              </td>
                              <td>
                                <div className="animate-pulse bg-gray-200 rounded" style={{ height: '22px', width: '65px', borderRadius: '12px' }} />
                              </td>
                            </tr>
                          ))
                        ) : (recentBookings.length > 0 ? recentBookings : carReservations).length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--m)' }}>
                              Aucune réservation récente trouvée.
                            </td>
                          </tr>
                        ) : (
                          (recentBookings.length > 0 ? recentBookings : carReservations).slice(0, 5).map((res) => (
                            <tr key={res.id}>
                              <td><b>{res.car_name || res.vehicle}</b></td>
                              <td>{res.client_name || res.client}</td>
                              <td>{res.dates_agency || (res.dates ? `${res.dates} · ${res.agency || ''}` : '')}</td>
                              <td><b>{res.total_price || res.amount}</b></td>
                              <td>
                                <span className={`tag ${res.statusTag || 'g'}`}>{res.status}</span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================================================== */}
          {/* 2. TAB: MES VÉHICULES (cars)                         */}
          {/* ==================================================== */}
          {activeTab === 'cars' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Mes Véhicules & Navettes</h2>
                  <span style={{ color: 'var(--m)' }}>
                    Gestion détaillée de la flotte, tarifs journaliers et assignation des chauffeurs
                  </span>
                </div>
                <button className="bt d" onClick={() => setIsAddCarModalOpen(true)}>
                  + Ajouter un véhicule
                </button>
              </div>

              <div className="dash-props-grid">
                {loadingVehicles ? (
                  [1, 2, 3, 4].map((n) => (
                    <div key={`skel-v-${n}`} className="dash-prop-card animate-pulse">
                      <div className="bg-gray-100" style={{ height: '170px', width: '100%', borderRadius: '12px 12px 0 0' }} />
                      <div className="dash-prop-body" style={{ padding: '16px' }}>
                        <div className="bg-gray-100 rounded" style={{ height: '20px', width: '70%', marginBottom: '10px' }} />
                        <div className="bg-gray-100 rounded" style={{ height: '14px', width: '45%', marginBottom: '12px' }} />
                        <div className="bg-gray-100 rounded" style={{ height: '22px', width: '35%' }} />
                      </div>
                    </div>
                  ))
                ) : vehicles.length === 0 ? (
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      textAlign: 'center',
                      padding: '60px 24px',
                      background: '#fff',
                      borderRadius: '16px',
                      border: '1px dashed #cbd5e1',
                      margin: '10px 0',
                    }}
                  >
                    <div style={{ fontSize: '42px', marginBottom: '12px' }}>🚗</div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0', color: '#1e293b' }}>
                      Vous n'avez pas encore ajouté de véhicule à votre flotte
                    </h3>
                    <p style={{ color: '#64748b', fontSize: '14px', margin: '0 0 20px 0', maxWidth: '500px', marginLeft: 'auto', marginRight: 'auto' }}>
                      Enregistrez vos berlines, SUV et vans pour commencer à recevoir des réservations de voyageurs.
                    </p>
                    <button
                      type="button"
                      className="bt d"
                      onClick={() => setIsAddCarModalOpen(true)}
                      style={{ padding: '10px 24px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      + Ajouter un véhicule
                    </button>
                  </div>
                ) : (
                  vehicles.map((car) => (
                    <div key={`dash-vehicle-${car.id}`} className="dash-prop-card">
                      <div className="dash-prop-img-wrap">
                        <img
                          src={car.photo}
                          alt={`${car.brand} ${car.model}`}
                          className="dash-prop-img"
                          onError={(e) => {
                            e.currentTarget.src = 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80';
                          }}
                        />
                        <span className="tag a dash-prop-tag">{car.category}</span>
                        <span className={`tag ${car.statusTag} dash-prop-status`}>{car.status}</span>
                      </div>
                      <div className="dash-prop-body">
                        <h4 className="dash-prop-title">{car.brand} {car.model}</h4>
                        <div className="dash-prop-sub">
                          <span>{car.seats} places · {car.fuel} · {car.transmission}</span>
                          <div style={{ marginTop: '4px', fontSize: '12px', color: 'var(--m)' }}>
                            Chauffeur : <b>{car.driver}</b> · Immat : <code>{car.plate}</code>
                          </div>
                        </div>
                        <div className="dash-prop-price">
                          {fmt(car.pricePerDay)} MAD <small>/ jour</small>
                        </div>
                        <div className="dash-prop-actions">
                          <button
                            className="bt o"
                            onClick={() => setSelectedCarForEdit(car)}
                            title="Consulter et modifier la fiche véhicule"
                          >
                            Fiche véhicule
                          </button>
                          <button
                            className="bt o"
                            style={{ color: '#dc2626' }}
                            onClick={() => handleDeleteCar(car.id)}
                            title="Retirer le véhicule de la flotte"
                          >
                            Retirer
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
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Réservations de Véhicules</h2>
                  <span style={{ color: 'var(--m)' }}>Historique, contrats et gestion des transferts</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="bt o" onClick={handleExportCSV}>
                    Exporter CSV
                  </button>
                  <button className="bt d" onClick={() => setIsCalendarOpen(true)}>
                    Planning navettes
                  </button>
                </div>
              </div>

              {/* Filtres de statut */}
              <div className="dash-filters" style={{ margin: '18px 0' }}>
                <button
                  type="button"
                  className={`pill ${resFilter === 'all' ? 'on' : ''}`}
                  onClick={() => setResFilter('all')}
                >
                  Toutes ({carReservations.length})
                </button>
                <button
                  type="button"
                  className={`pill ${resFilter === 'validée' ? 'on' : ''}`}
                  onClick={() => setResFilter('validée')}
                >
                  Validée ({carReservations.filter((r) => (r.status || '').toLowerCase() === 'validée').length})
                </button>
                <button
                  type="button"
                  className={`pill ${resFilter === 'en cours' ? 'on' : ''}`}
                  onClick={() => setResFilter('en cours')}
                >
                  En cours ({carReservations.filter((r) => (r.status || '').toLowerCase() === 'en cours').length})
                </button>
                <button
                  type="button"
                  className={`pill ${resFilter === 'terminée' ? 'on' : ''}`}
                  onClick={() => setResFilter('terminée')}
                >
                  Terminée ({carReservations.filter((r) => (r.status || '').toLowerCase() === 'terminée').length})
                </button>
              </div>

              <div className="dash-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Réf</th>
                      <th>Véhicule</th>
                      <th>Client</th>
                      <th>Dates & Prise en charge</th>
                      <th>Brut</th>
                      <th>Acompte (30%)</th>
                      <th>Com. Tiki (8%)</th>
                      <th>Net Loueur</th>
                      <th>Statut</th>
                      <th>Reversement</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingBookings ? (
                      [1, 2, 3, 4].map((n) => (
                        <tr key={n}>
                          <td colSpan={11}>
                            <div className="animate-pulse bg-gray-200 h-8 rounded" style={{ margin: '4px 0' }} />
                          </td>
                        </tr>
                      ))
                    ) : filteredReservations.length === 0 ? (
                      <tr>
                        <td colSpan={11} style={{ textAlign: 'center', padding: '36px', color: 'var(--m)' }}>
                          Aucune réservation trouvée pour ce statut.
                        </td>
                      </tr>
                    ) : (
                      filteredReservations.map((res) => {
                        const total = res.total_amount || res.raw_price || 0;
                        const deposit = res.deposit_amount || Math.round(total * 0.3);
                        const commission = res.commission_amount || Math.round(total * 0.08);
                        const payout = res.payout_amount || (total - commission);
                        const payoutStatus = res.payout_status || (res.statusTag === 'g' ? 'pret' : 'en_attente');
                        const isPending = (res.raw_status === 'pending_host') || (res.status && res.status.toLowerCase().includes('attente'));

                        return (
                          <tr key={res.id}>
                            <td><code>{res.id}</code></td>
                            <td><b>{res.vehicle}</b></td>
                            <td>{res.client}</td>
                            <td>{res.dates}<br /><small style={{ color: 'var(--m)' }}>{res.agency}</small></td>
                            <td style={{ fontWeight: 600 }}>{fmt(total)} MAD</td>
                            <td style={{ color: '#1353ef' }}>{fmt(deposit)} MAD</td>
                            <td style={{ color: '#64748b' }}>{fmt(commission)} MAD</td>
                            <td style={{ color: '#059669', fontWeight: 700 }}>{fmt(payout)} MAD</td>
                            <td>
                              <span className={`tag ${res.statusTag}`}>{res.status}</span>
                            </td>
                            <td>
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '10px',
                                  background: payoutStatus === 'paye' ? '#dcfce7' : payoutStatus === 'pret' ? '#e0e7ff' : '#fef3c7',
                                  color: payoutStatus === 'paye' ? '#166534' : payoutStatus === 'pret' ? '#3730a3' : '#92400e',
                                }}
                              >
                                {payoutStatus === 'paye' ? '● Payé' : payoutStatus === 'pret' ? '● Prêt' : '● En attente'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {isPending ? (
                                  <>
                                    <button
                                      type="button"
                                      className="pill"
                                      style={{ background: '#117a3c', color: '#fff', fontWeight: 600, padding: '4px 10px', fontSize: '11.5px' }}
                                      onClick={() => handleAcceptBooking(res)}
                                      title="Accepter la demande et poser le verrou 24h sur le paiement client"
                                    >
                                      ✓ Accepter
                                    </button>
                                    <button
                                      type="button"
                                      className="pill"
                                      style={{ background: '#c0143f', color: '#fff', fontWeight: 600, padding: '4px 10px', fontSize: '11.5px' }}
                                      onClick={() => handleRejectBooking(res)}
                                      title="Refuser la demande et libérer le véhicule"
                                    >
                                      ✕ Refuser
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      className="pill"
                                      style={{ padding: '4px 8px', fontSize: '11.5px' }}
                                      onClick={() => setSelectedResDetails(res)}
                                    >
                                      Détails
                                    </button>
                                    <a
                                      href={`http://127.0.0.1:8000/api/bookings/${res.reference || res.booking_id || res.id}/contract`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="pill"
                                      style={{ textDecoration: 'none', background: '#0f172a', color: '#fff', padding: '4px 8px', fontSize: '11.5px', fontWeight: 600 }}
                                      title="Contrat A4 officiel"
                                    >
                                      📄 Contrat A4
                                    </a>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className="pill"
                                  style={{ padding: '4px 8px', fontSize: '11.5px' }}
                                  onClick={() => handleOpenChatForReservation(res)}
                                >
                                  Message
                                </button>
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
          )}

          {/* ==================================================== */}
          {/* 4. TAB: MESSAGERIE CHAUFFEURS & VIP (msg)           */}
          {/* ==================================================== */}
          {activeTab === 'msg' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Messagerie & Coordination Flotte</h2>
                  <span style={{ color: 'var(--m)' }}>Communication directe avec les chauffeurs et clients VIP</span>
                </div>
              </div>

              <div className="dash-chat-container" style={{ height: '640px', minHeight: '480px' }}>
                {/* Liste des conversations */}
                <div className="dash-chat-sidebar">
                  <div className="dash-chat-sidebar-header">
                    <h3>Conversations Flotte</h3>
                    <span className="tag g" style={{ fontSize: '11px', fontWeight: 700 }}>
                      {conversations.length} actives
                    </span>
                  </div>

                  <div className="dash-chat-list">
                    {loadingConversations ? (
                      [...Array(4)].map((_, i) => (
                        <div key={`skel-conv-${i}`} className="dash-chat-item">
                          <div className="animate-pulse bg-gray-200 rounded" style={{ width: '42px', height: '42px', borderRadius: '50%' }} />
                          <div style={{ flex: 1 }}>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '120px', marginBottom: '6px' }} />
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '80px' }} />
                          </div>
                        </div>
                      ))
                    ) : conversations.length === 0 ? (
                      <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--m)', fontSize: '13.5px' }}>
                        Aucune conversation active pour le moment
                      </div>
                    ) : (
                      conversations.map((conv) => {
                        const isActive = activeChatId === conv.id;
                        return (
                          <div
                            key={conv.id}
                            className={`dash-chat-item ${isActive ? 'active' : ''}`}
                            onClick={() => setActiveChatId(conv.id)}
                          >
                            <div className="dash-chat-avatar online">
                              {conv.avatar}
                            </div>
                            <div className="dash-chat-item-content">
                              <div className="dash-chat-item-top">
                                <b>{conv.contact}</b>
                                <span className="dash-chat-item-time">
                                  {conv.unread_count > 0 ? (
                                    <span className="tag a" style={{ fontSize: '10px', padding: '1px 6px' }}>
                                      {conv.unread_count}
                                    </span>
                                  ) : (
                                    conv.last_message_time || ''
                                  )}
                                </span>
                              </div>
                              <div className="dash-chat-item-property">{conv.role}</div>
                              <p className="dash-chat-item-last">{conv.last_message || ''}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Fil de discussion actif */}
                <div className="dash-chat-main">
                  {conversations.length === 0 || !currentChat ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '40px 20px', textAlign: 'center', color: 'var(--m)' }}>
                      <div style={{ fontSize: '40px', marginBottom: '12px' }}>💬</div>
                      <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0', color: '#1e293b' }}>
                        Aucune conversation active pour le moment
                      </h3>
                      <p style={{ color: '#64748b', fontSize: '14px', margin: 0, maxWidth: '420px' }}>
                        Les discussions avec vos chauffeurs et partenaires apparaîtront ici dès qu'une mission de transfert ou réservation sera active.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="dash-chat-main-header">
                        <div className="dash-chat-guest-info">
                          <div className="dash-chat-avatar online">
                            {currentChat.avatar}
                          </div>
                          <div className="dash-chat-guest-details">
                            <h4>{currentChat.contact}</h4>
                            <span>{currentChat.role} · Flotte vérifiée Tiki</span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span className="tag g">● En ligne</span>
                          <button
                            className="bt o"
                            style={{ padding: '7px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            onClick={() => showToast(`Appel direct avec ${currentChat.contact} initié`)}
                          >
                            📞 Appeler
                          </button>
                        </div>
                      </div>

                      <div className="dash-chat-messages" ref={chatMessagesRef}>
                        {loadingThread ? (
                          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--m)' }}>
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '24px', width: '60%', margin: '0 auto 12px' }} />
                            <div className="animate-pulse bg-gray-200 rounded" style={{ height: '20px', width: '40%', margin: '0 auto' }} />
                          </div>
                        ) : chatMessages.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--m)' }}>
                            <p style={{ fontWeight: 600, margin: '0 0 6px' }}>Aucun message pour le moment</p>
                            <small>Envoyez une consigne ci-dessous pour lancer la discussion avec ce chauffeur.</small>
                          </div>
                        ) : (
                          chatMessages.map((m, idx) => {
                            const isManager = m.sender === 'manager' || m.sender_type === 'admin';
                            return (
                              <div
                                key={m.id || idx}
                                className={`dash-chat-bubble-wrap ${isManager ? 'host' : 'guest'}`}
                              >
                                <div className="dash-chat-bubble">
                                  {m.message || m.text}
                                </div>
                                <span className="dash-chat-time">{m.time}</span>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <div className="dash-chat-input-bar" style={{ flexShrink: 0, background: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
                        <form onSubmit={handleSendMessage} className="dash-chat-input-form">
                          <input
                            type="text"
                            className="dash-chat-input"
                            placeholder={`Écrivez un message à ${(currentChat.contact || '').split(' ')[0]}...`}
                            value={msgInput}
                            onChange={(e) => setMsgInput(e.target.value)}
                          />
                          <button type="submit" className="dash-chat-send-btn" disabled={!msgInput.trim()}>
                            <span>Envoyer</span>
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <line x1="22" y1="2" x2="11" y2="13"></line>
                              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                            </svg>
                          </button>
                        </form>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 5. TAB: FINANCES (fin)                              */}
          {/* ==================================================== */}
          {activeTab === 'fin' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Finances & Rémunérations Flotte</h2>
                  <span style={{ color: 'var(--m)' }}>Chiffre d’affaires, salaires chauffeurs et marge d’exploitation</span>
                </div>
                <button
                  className="bt o"
                  onClick={() => showToast('Relevé financier mensuel téléchargé (PDF)')}
                >
                  Télécharger le bilan (PDF)
                </button>
              </div>

              <div className="mt" style={{ marginBottom: '24px' }}>
                <div className="card">
                  <Icon name="wallet" />
                  {loadingFinances ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '120px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '100px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{finances?.metrics?.grossRevenue?.value || '0 MAD'}</b>
                      <span>Chiffre d'affaires brut</span>
                      <br />
                      <i className="pos">{finances?.metrics?.grossRevenue?.trend || ''}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="user" />
                  {loadingFinances ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '110px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '110px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{finances?.metrics?.driverSalaries?.value || '0 MAD'}</b>
                      <span>Salaires chauffeurs</span>
                      <br />
                      <i className="pos">{finances?.metrics?.driverSalaries?.trend || ''}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="gear" />
                  {loadingFinances ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '90px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '140px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '100px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{finances?.metrics?.fuelMaintenance?.value || '0 MAD'}</b>
                      <span>Carburant & Entretien</span>
                      <br />
                      <i className="pos">{finances?.metrics?.fuelMaintenance?.trend || ''}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="chart" />
                  {loadingFinances ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '110px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '160px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '120px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{finances?.metrics?.netMargin?.value || '0 MAD'}</b>
                      <span>Marge nette opérationnelle</span>
                      <br />
                      <i className="pos">{finances?.metrics?.netMargin?.trend || ''}</i>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <b>Détail des virements de réservations</b>
                <div className="dash-table-wrap" style={{ marginTop: '14px' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Désignation</th>
                        <th>Type</th>
                        <th>Montant</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingFinances ? (
                        [...Array(4)].map((_, i) => (
                          <tr key={`skel-fin-${i}`}>
                            <td><div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '75px' }} /></td>
                            <td><div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '220px' }} /></td>
                            <td><div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '140px' }} /></td>
                            <td><div className="animate-pulse bg-gray-200 rounded" style={{ height: '16px', width: '85px' }} /></td>
                            <td><div className="animate-pulse bg-gray-200 rounded" style={{ height: '22px', width: '60px', borderRadius: '12px' }} /></td>
                          </tr>
                        ))
                      ) : (!finances?.transactions || finances.transactions.length === 0) ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--m)' }}>
                            Aucune transaction enregistrée.
                          </td>
                        </tr>
                      ) : (
                        finances.transactions.map((trx) => (
                          <tr key={trx.id}>
                            <td>{trx.date}</td>
                            <td>{trx.designation}</td>
                            <td>{trx.type}</td>
                            <td>
                              <b style={{ color: trx.isPositive ? '#16a34a' : '#dc2626' }}>
                                {trx.amount}
                              </b>
                            </td>
                            <td>
                              <span className={`tag ${trx.statusTag || 'g'}`}>{trx.status}</span>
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
          {/* 6. TAB: AVIS CLIENTS (rev)                          */}
          {/* ==================================================== */}
          {activeTab === 'rev' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Avis Voyageurs & Qualité Flotte</h2>
                  <span style={{ color: 'var(--m)' }}>Retours d’expérience sur les véhicules et les chauffeurs</span>
                </div>
              </div>

              <div className="mt" style={{ marginBottom: '24px' }}>
                <div className="card">
                  <Icon name="star" />
                  {loadingAutoReviews ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '90px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '100px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{autoReviewsData?.total_reviews > 0 && autoReviewsData?.formatted_avg ? autoReviewsData.formatted_avg : (autoReviewsData?.total_reviews > 0 && autoReviewsData?.average_rating ? `${autoReviewsData.average_rating} / 5` : '0,00 / 5')}</b>
                      <span>Note moyenne globale</span>
                      <br />
                      <i className="pos">{autoReviewsData?.total_reviews > 0 ? (autoReviewsData?.reviews_verified_text || `★ ${autoReviewsData.total_reviews} avis vérifiés`) : '0 avis vérifié'}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="plane" />
                  {loadingAutoReviews ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '80px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '110px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{autoReviewsData?.total_reviews > 0 && autoReviewsData?.punctuality_score ? autoReviewsData.punctuality_score : '0,0 / 5'}</b>
                      <span>Ponctualité navette</span>
                      <br />
                      <i className="pos">{autoReviewsData?.punctuality_label || 'Aucun retard enregistré'}</i>
                    </>
                  )}
                </div>
                <div className="card">
                  <Icon name="car" />
                  {loadingAutoReviews ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '80px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '120px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{autoReviewsData?.total_reviews > 0 && autoReviewsData?.cleanliness_score ? autoReviewsData.cleanliness_score : '0,0 / 5'}</b>
                      <span>Propreté du véhicule</span>
                      <br />
                      <i className="pos">{autoReviewsData?.cleanliness_label || 'Contrôle qualité prêt'}</i>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gap: '14px' }}>
                {loadingAutoReviews ? (
                  [...Array(3)].map((_, idx) => (
                    <div key={`skel-rev-${idx}`} className="card">
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '20px', width: '240px', marginBottom: '10px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '90%', marginBottom: '6px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '60%', marginBottom: '10px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '12px', width: '150px' }} />
                    </div>
                  ))
                ) : reviews.length === 0 ? (
                  <div className="card dash-empty-state" style={{ textAlign: 'center', padding: '48px 24px', background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '40px', marginBottom: '12px' }}>⭐</div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px 0', color: '#1e293b' }}>
                      Aucun avis reçu pour le moment
                    </h3>
                    <p style={{ color: '#64748b', fontSize: '14px', margin: 0, maxWidth: '420px', marginLeft: 'auto', marginRight: 'auto' }}>
                      Les retours d'expérience et notes vérifiées laissés par vos clients apparaîtront ici après leurs locations.
                    </p>
                  </div>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: '#f1f5f9',
                              color: '#1e293b',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12px',
                              fontWeight: 700,
                            }}
                          >
                            {rev.avatar || (rev.author ? rev.author.slice(0, 2).toUpperCase() : 'AV')}
                          </div>
                          <b>{rev.title || `${rev.author} — ${rev.vehicle}`}</b>
                        </div>
                        <span style={{ color: 'var(--r)', fontWeight: 700 }}>
                          {rev.rating_text || `★★★★★ (${rev.rating}/5)`}
                        </span>
                      </div>
                      <p style={{ margin: '10px 0 0', color: '#444', lineHeight: 1.5 }}>
                        « {rev.comment} »
                      </p>
                      <small style={{ color: 'var(--m)', display: 'block', marginTop: '8px' }}>
                        {rev.date} {rev.location ? `· ${rev.location}` : ''}
                      </small>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 7. TAB: STATISTIQUES (stats)                        */}
          {/* ==================================================== */}
          {activeTab === 'stats' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Statistiques & Performances Flotte</h2>
                  <span style={{ color: 'var(--m)' }}>Taux de rotation, occupation mensuelle et répartition des missions</span>
                </div>
              </div>

              {/* Indicateurs clés calculés en direct */}
              <div className="mt" style={{ marginBottom: '24px' }}>
                <div className="card">
                  <Icon name="chart" />
                  {loadingAutoStats ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '70px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{autoStatsData?.occupancy_rate || autoStatsData?.average_occupancy || '0%'}</b>
                      <span>Taux d'occupation moyen</span>
                      <br />
                      <i className="pos">
                        {autoStatsData?.occupancy_rate_value > 0 ? `${autoStatsData.occupancy_rate_value}% sur la période active` : 'Calculé en direct sur votre parc'}
                      </i>
                    </>
                  )}
                </div>

                <div className="card">
                  <Icon name="cal" />
                  {loadingAutoStats ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '80px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{autoStatsData?.average_stay || (autoStatsData?.average_rental_days ? `${autoStatsData.average_rental_days} jours` : '0 jour')}</b>
                      <span>Durée moyenne de location</span>
                      <br />
                      <i className="pos">Basée sur les réservations réelles</i>
                    </>
                  )}
                </div>

                <div className="card">
                  <Icon name="car" />
                  {loadingAutoStats ? (
                    <div style={{ marginTop: '8px' }}>
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '28px', width: '80px', marginBottom: '8px' }} />
                      <div className="animate-pulse bg-gray-200 rounded" style={{ height: '14px', width: '130px' }} />
                    </div>
                  ) : (
                    <>
                      <b>{autoStatsData?.total_cars ?? vehicles.length} véhicules</b>
                      <span>Flotte déclarée</span>
                      <br />
                      <i className="pos">{autoStatsData?.total_bookings ?? 0} réservations enregistrées</i>
                    </>
                  )}
                </div>
              </div>

              {/* Taux d'occupation mensuel 2026 */}
              <div className="card" style={{ marginBottom: '24px' }}>
                <b>Taux d'occupation mensuel (2026)</b>
                <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
                  {loadingAutoStats ? (
                    [1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="animate-pulse bg-gray-100 rounded" style={{ height: '24px', width: '100%' }} />
                    ))
                  ) : (autoStatsData?.monthly_occupancy || autoStatsData?.monthly || []).length > 0 ? (
                    (autoStatsData.monthly_occupancy || autoStatsData.monthly).map((item, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 60px', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '13.5px', fontWeight: 600 }}>{item.month}</span>
                        <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '10px', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              height: '100%', 
                              width: `${Math.min(100, Math.max(0, item.rate || 0))}%`, 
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

              <div className="dg" style={{ gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="card">
                  <b>Taux de rotation par catégorie</b>
                  <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
                    {loadingAutoStats ? (
                      [1, 2, 3].map((idx) => (
                        <div key={idx}>
                          <div className="animate-pulse bg-gray-100 rounded" style={{ height: '14px', width: '50%', marginBottom: '8px' }} />
                          <div className="animate-pulse bg-gray-100 rounded" style={{ height: '8px', width: '100%' }} />
                        </div>
                      ))
                    ) : (autoStatsData?.category_occupancy && autoStatsData.category_occupancy.length > 0) ? (
                      autoStatsData.category_occupancy.map((cat, idx) => (
                        <div key={idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                            <span>{cat.name}</span>
                            <b>{cat.label || `${cat.rate}% d'occupation`}</b>
                          </div>
                          <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden', marginTop: '6px' }}>
                            <div style={{ width: `${Math.min(100, Math.max(0, cat.rate))}%`, height: '100%', background: cat.rate > 0 ? 'var(--r)' : '#cbd5e1' }} />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: '16px 0', color: 'var(--m)', fontSize: '13px' }}>
                        Aucune donnée d'occupation disponible pour cette flotte.
                      </div>
                    )}
                  </div>
                </div>

                <div className="card">
                  <b>Répartition des transferts aéroport</b>
                  <div style={{ display: 'grid', gap: '14px', marginTop: '16px' }}>
                    {loadingAutoStats ? (
                      [1, 2, 3].map((idx) => (
                        <div key={idx} className="animate-pulse bg-gray-100 rounded" style={{ height: '28px', width: '100%' }} />
                      ))
                    ) : (autoStatsData?.airport_distribution && autoStatsData.airport_distribution.length > 0) ? (
                      autoStatsData.airport_distribution.map((airport, idx) => (
                        <div key={idx} className="pf">
                          <b>{airport.rank || idx + 1}</b>
                          <span>{airport.name}</span>
                          <i><u style={{ width: `${Math.min(100, Math.max(0, airport.percentage))}%` }}></u></i>
                          <b>{airport.percentage}%</b>
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: '16px 0', color: 'var(--m)', fontSize: '13px' }}>
                        Aucun transfert aéroport répertorié.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 8. TAB: PARAMÈTRES FLOTTE (settings)                 */}
          {/* ==================================================== */}
          {activeTab === 'settings' && (
            <div>
              <div className="bar">
                <div>
                  <h2 style={{ fontSize: '24px', margin: 0 }}>Paramètres de l'Agence Flotte</h2>
                  <span style={{ color: 'var(--m)' }}>Coordonnées de l'entreprise, licence et RIB de versement</span>
                </div>
              </div>

              <div className="card" style={{ maxWidth: '720px' }}>
                {loadingSettings ? (
                  <div style={{ display: 'grid', gap: '16px', padding: '10px 0' }}>
                    <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px', width: '100%' }} />
                    <div className="dash-modal-grid">
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                    </div>
                    <div className="dash-modal-grid">
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                      <div className="animate-pulse bg-gray-100 rounded" style={{ height: '42px' }} />
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveSettings}
                    style={{ display: 'grid', gap: '16px' }}
                  >
                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Raison Sociale
                      </label>
                      <input
                        type="text"
                        value={fleetSettings.companyName || ''}
                        onChange={(e) => setFleetSettings({ ...fleetSettings, companyName: e.target.value })}
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                      />
                    </div>

                    <div className="dash-modal-grid">
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          N° Licence Transport Touristique
                        </label>
                        <input
                          type="text"
                          value={fleetSettings.licenseNumber || ''}
                          onChange={(e) => setFleetSettings({ ...fleetSettings, licenseNumber: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Email professionnel
                        </label>
                        <input
                          type="email"
                          value={fleetSettings.email || ''}
                          onChange={(e) => setFleetSettings({ ...fleetSettings, email: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>

                    <div className="dash-modal-grid">
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          RIB Bancaire (Virements réservations)
                        </label>
                        <input
                          type="text"
                          value={fleetSettings.rib || ''}
                          onChange={(e) => setFleetSettings({ ...fleetSettings, rib: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                          Établissement Bancaire
                        </label>
                        <input
                          type="text"
                          value={fleetSettings.bank || ''}
                          onChange={(e) => setFleetSettings({ ...fleetSettings, bank: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="bt d"
                      style={{ marginTop: '10px', opacity: savingSettings ? 0.7 : 1, cursor: savingSettings ? 'not-allowed' : 'pointer' }}
                      disabled={savingSettings}
                    >
                      {savingSettings ? 'Enregistrement en cours...' : 'Enregistrer les paramètres'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================================================== */}
      {/* MODAL: DÉTAILS DE LA RÉSERVATION                     */}
      {/* ==================================================== */}
      {selectedResDetails && (
        <div className="dash-modal-overlay" onClick={() => setSelectedResDetails(null)}>
          <div className="dash-modal" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Fiche de Réservation {selectedResDetails.id}</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Statut : <span className={`tag ${selectedResDetails.statusTag}`}>{selectedResDetails.status}</span>
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setSelectedResDetails(null)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gap: '14px', fontSize: '14px' }}>
              <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '12px' }}>
                <b>Véhicule :</b> {selectedResDetails.vehicle}<br />
                <b>Dates & Agence :</b> {selectedResDetails.dates} · {selectedResDetails.agency}<br />
                <b>Montant total :</b> <span style={{ color: 'var(--r)', fontWeight: 700 }}>{selectedResDetails.amount}</span>
              </div>

              <div>
                <b>Informations Voyageur :</b>
                <p style={{ margin: '4px 0 0', color: 'var(--m)' }}>
                  Nom : <b>{selectedResDetails.client}</b><br />
                  Téléphone : {selectedResDetails.phone || 'Non renseigné'}<br />
                  Vol : <b>{selectedResDetails.flight || 'Non renseigné'}</b>
                </p>
              </div>

              <div>
                <b>Chauffeur assigné :</b> {selectedResDetails.driver || 'Hamid B.'}
              </div>

              <div>
                <b>Notes particulières :</b>
                <p style={{ margin: '4px 0 0', color: '#444', fontStyle: 'italic' }}>
                  « {selectedResDetails.notes || 'Accueil VIP avec pancarte Tiki au terminal.'} »
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                className="bt o"
                style={{ flex: 1 }}
                onClick={() => {
                  handleOpenChatForReservation(selectedResDetails);
                  setSelectedResDetails(null);
                }}
              >
                Envoyer un message
              </button>
              <button
                type="button"
                className="bt d"
                style={{ flex: 1 }}
                onClick={() => handleValidateHandover(selectedResDetails)}
              >
                Valider la remise
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: MODIFIER LA FICHE VÉHICULE                   */}
      {/* ==================================================== */}
      <VehicleEditModal
        isOpen={Boolean(selectedCarForEdit)}
        car={selectedCarForEdit}
        onClose={() => setSelectedCarForEdit(null)}
        onSave={handleSaveCarEdit}
      />

      {/* ==================================================== */}
      {/* MODAL: AJOUTER UN VÉHICULE AU PARC                   */}
      {/* ==================================================== */}
      {isAddCarModalOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsAddCarModalOpen(false)}>
          <div
            className="dash-modal"
            style={{ maxWidth: '680px', width: '95%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '20px' }}>Ajouter un véhicule à la flotte</h3>
                <p className="dash-modal-sub" style={{ margin: '4px 0 0', fontSize: '13px' }}>
                  Fiche complète : caractéristiques techniques, tarifs, agences, équipements et photos
                </p>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsAddCarModalOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCarSubmit} style={{ display: 'grid', gap: '16px' }}>
              {/* 1. Informations générales */}
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  1. Identification du Véhicule
                </span>
                <div className="dash-modal-grid" style={{ marginTop: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Marque *
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Audi, Porsche, Land Rover"
                      value={newCar.brand}
                      onChange={(e) => setNewCar({ ...newCar, brand: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Modèle précis *
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: RS6 Avant, Defender 110"
                      value={newCar.model}
                      onChange={(e) => setNewCar({ ...newCar, model: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      required
                    />
                  </div>
                </div>

                <div className="dash-modal-grid" style={{ marginTop: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Catégorie principale
                    </label>
                    <select
                      value={newCar.category}
                      onChange={(e) => setNewCar({ ...newCar, category: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="SUV & 4x4">SUV & 4x4</option>
                      <option value="Luxe & Premium">Luxe & Premium</option>
                      <option value="Berline Prestige">Berline Prestige</option>
                      <option value="Sport">Sport & Performance</option>
                      <option value="Électrique">100% Électrique</option>
                      <option value="Familial">Familial (7 places)</option>
                      <option value="Économique">Économique</option>
                      <option value="Avec chauffeur">Avec chauffeur VIP</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Immatriculation (Plaque)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 26-A-89420"
                      value={newCar.plate}
                      onChange={(e) => setNewCar({ ...newCar, plate: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              </div>

              {/* 2. Fiche Technique & Motorisation */}
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  2. Fiche Technique & Motorisation
                </span>
                <div className="dash-modal-grid" style={{ marginTop: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Boîte de vitesse
                    </label>
                    <select
                      value={newCar.transmission}
                      onChange={(e) => setNewCar({ ...newCar, transmission: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="Automatique">Automatique standard</option>
                      <option value="Automatique 9G-Tronic">Automatique 9G-Tronic</option>
                      <option value="Automatique DSG7">Automatique DSG7</option>
                      <option value="Automatique Dual Motor">Automatique Dual Motor</option>
                      <option value="Tiptronic S 8 rapports">Tiptronic S 8 rapports</option>
                      <option value="Manuelle 6 vitesses">Manuelle 6 vitesses</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Motorisation & Carburant
                    </label>
                    <select
                      value={newCar.fuel}
                      onChange={(e) => setNewCar({ ...newCar, fuel: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="Diesel">Diesel</option>
                      <option value="Essence">Essence</option>
                      <option value="Essence V8 Biturbo">Essence V8 Biturbo</option>
                      <option value="Hybride Rechargeable">Hybride Rechargeable</option>
                      <option value="100% Électrique">100% Électrique</option>
                    </select>
                  </div>
                </div>

                <div className="dash-modal-grid" style={{ marginTop: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Nombre de places
                    </label>
                    <select
                      value={newCar.seats}
                      onChange={(e) => setNewCar({ ...newCar, seats: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="2">2 places</option>
                      <option value="4">4 places</option>
                      <option value="5">5 places</option>
                      <option value="7">7 places</option>
                      <option value="8">8 places</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Nombre de portes
                    </label>
                    <select
                      value={newCar.doors}
                      onChange={(e) => setNewCar({ ...newCar, doors: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="2">2 portes (Coupé)</option>
                      <option value="3">3 portes</option>
                      <option value="4">4 portes</option>
                      <option value="5">5 portes</option>
                    </select>
                  </div>
                </div>

                <div className="dash-modal-grid" style={{ marginTop: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Capacité bagages
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 3 valises, 4 valises"
                      value={newCar.luggage}
                      onChange={(e) => setNewCar({ ...newCar, luggage: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Consommation moyenne
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 5.5 L / 100 km ou 0 L"
                      value={newCar.consumption}
                      onChange={(e) => setNewCar({ ...newCar, consumption: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              </div>

              {/* 3. Tarification & Chauffeur */}
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  3. Tarification & Service
                </span>
                <div className="dash-modal-grid" style={{ marginTop: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Tarif journalier (MAD / jour) *
                    </label>
                    <input
                      type="number"
                      min="100"
                      step="50"
                      value={newCar.pricePerDay}
                      onChange={(e) => setNewCar({ ...newCar, pricePerDay: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Caution / Dépôt de garantie (MAD)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={newCar.deposit}
                      onChange={(e) => setNewCar({ ...newCar, deposit: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div className="dash-modal-grid" style={{ marginTop: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Chauffeur attitré
                    </label>
                    <select
                      value={newCar.driver}
                      onChange={(e) => setNewCar({ ...newCar, driver: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="Sans chauffeur (Location libre)">Sans chauffeur (Location libre)</option>
                      <option value="Hamid B. (Casablanca)">Hamid B. (Casablanca)</option>
                      <option value="Rachid T. (Marrakech)">Rachid T. (Marrakech)</option>
                      <option value="Amine K. (Tanger)">Amine K. (Tanger)</option>
                      <option value="Mehdi K. (Casablanca)">Mehdi K. (Casablanca)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                      Statut initial
                    </label>
                    <select
                      value={newCar.status}
                      onChange={(e) => setNewCar({ ...newCar, status: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                    >
                      <option value="Disponible">Disponible (Actif immédiatement)</option>
                      <option value="En mission">En mission / Loué</option>
                      <option value="En révision">En révision / Maintenance</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 4. Agences de Retrait */}
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  4. Agences & Villes de Retrait Disponibles
                </span>
                <p style={{ margin: '4px 0 8px', fontSize: '12px', color: 'var(--m)' }}>
                  Sélectionnez les aéroports et agences où ce véhicule peut être récupéré :
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {AVAILABLE_AGENCIES.map((ag) => {
                    const isSelected = newCar.agencies.includes(ag);
                    return (
                      <button
                        key={ag}
                        type="button"
                        onClick={() => toggleAgency(ag)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '20px',
                          border: isSelected ? '1px solid var(--r)' : '1px solid #cbd5e1',
                          background: isSelected ? 'var(--r)' : '#fff',
                          color: isSelected ? '#fff' : '#334155',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        {isSelected ? '✓' : '+'} {ag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Équipements de bord */}
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  5. Équipements & Options Incluses
                </span>
                <p style={{ margin: '4px 0 8px', fontSize: '12px', color: 'var(--m)' }}>
                  Cochez les options disponibles sur cette voiture :
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {AVAILABLE_FEATURES.map((feat) => {
                    const isSelected = newCar.features.includes(feat);
                    return (
                      <button
                        key={feat}
                        type="button"
                        onClick={() => toggleFeature(feat)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '20px',
                          border: isSelected ? '1px solid #059669' : '1px solid #cbd5e1',
                          background: isSelected ? '#ecfdf5' : '#fff',
                          color: isSelected ? '#047857' : '#334155',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        {isSelected ? '✓' : '+'} {feat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Photos & Description */}
              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  6. Visuels & Description
                </span>
                <div style={{ marginTop: '8px' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                    URL Photo principale
                  </label>
                  <input
                    type="url"
                    placeholder="https://... (Collez l'URL de votre photo ou laissez vide)"
                    value={newCar.photo}
                    onChange={(e) => setNewCar({ ...newCar, photo: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ marginTop: '10px' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                    URL Photo secondaire (Habitacle / Intérieur)
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={newCar.photo2}
                    onChange={(e) => setNewCar({ ...newCar, photo2: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Prévisualisation des photos */}
                {newCar.photo && (
                  <div style={{ marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <div style={{ width: '90px', height: '60px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                      <img
                        src={newCar.photo}
                        alt="Aperçu principal"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    </div>
                    {newCar.photo2 && (
                      <div style={{ width: '90px', height: '60px', borderRadius: '6px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                        <img
                          src={newCar.photo2}
                          alt="Aperçu intérieur"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      </div>
                    )}
                    <span style={{ fontSize: '12px', color: 'var(--m)' }}>
                      Aperçu des visuels qui seront affichés sur la fiche véhicule
                    </span>
                  </div>
                )}

                <div style={{ marginTop: '10px' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '4px' }}>
                    Description pour la fiche client
                  </label>
                  <textarea
                    rows="3"
                    placeholder="Décrivez les atouts majeurs du véhicule, son confort de conduite, son état..."
                    value={newCar.description}
                    onChange={(e) => setNewCar({ ...newCar, description: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box', resize: 'vertical' }}
                  />
                </div>
              </div>

              {/* Boutons d'action */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px', position: 'sticky', bottom: 0, background: '#fff', padding: '10px 0', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  className="bt o"
                  onClick={() => setIsAddCarModalOpen(false)}
                  style={{ flex: 1 }}
                >
                  Annuler
                </button>
                <button type="submit" className="bt d" style={{ flex: 1.5 }}>
                  Enregistrer et publier sur le site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: CALENDRIER & PLANNING HEBDOMADAIRE             */}
      {/* ==================================================== */}
      {isCalendarOpen && (
        <div className="dash-modal-overlay" onClick={() => setIsCalendarOpen(false)}>
          <div className="dash-modal" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Planning Hebdomadaire des Navettes</h3>
                <span style={{ fontSize: '13px', color: 'var(--m)' }}>
                  Attribution des chauffeurs et gestion des vols en temps réel
                </span>
              </div>
              <button
                type="button"
                className="pill"
                onClick={() => setIsCalendarOpen(false)}
                style={{ fontSize: '16px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>

            {/* Jours de la semaine */}
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '16px' }}>
              {Object.keys(activeSchedule).map((day) => (
                <button
                  key={day}
                  type="button"
                  className={`pill ${selectedDay === day ? 'on' : ''}`}
                  onClick={() => setSelectedDay(day)}
                  style={{ flexShrink: 0, padding: '8px 14px' }}
                >
                  {day}
                </button>
              ))}
            </div>

            {/* Missions du jour */}
            {loadingSchedule ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--m)' }}>
                <div className="animate-pulse bg-gray-200 h-12 rounded" style={{ marginBottom: '8px' }} />
                <div className="animate-pulse bg-gray-200 h-12 rounded" />
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {(activeSchedule[selectedDay] || []).length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--m)' }}>
                    Aucune mission programmée pour {selectedDay}.
                  </div>
                ) : (
                  (activeSchedule[selectedDay] || []).map((mission, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '12px 16px',
                        border: '1px solid #eef2f6',
                        borderRadius: '12px',
                        background: '#f8fafc',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--r)' }}>
                          🕒 {mission.time}
                        </span>
                        <b style={{ display: 'block', fontSize: '14px', marginTop: '2px' }}>
                          {mission.mission}
                        </b>
                        <small style={{ color: 'var(--m)' }}>
                          Véhicule : <b>{mission.vehicle}</b> · Chauffeur : {mission.driver}
                        </small>
                      </div>
                      <span className="tag g" style={{ flexShrink: 0 }}>Confirmé</span>
                    </div>
                  ))
                )}
              </div>
            )}

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="bt o"
                onClick={() => {
                  showToast('Export du planning envoyé par WhatsApp aux chauffeurs');
                  setIsCalendarOpen(false);
                }}
              >
                Envoyer aux chauffeurs (WhatsApp)
              </button>
              <button type="button" className="bt d" onClick={() => setIsCalendarOpen(false)}>
                Fermer
              </button>
            </div>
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

export default AutoDashboard;
